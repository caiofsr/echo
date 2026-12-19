import { afterEach, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { migrateDatabase, openDatabase } from "../src/db/connection";
import { eq } from "drizzle-orm";
import { client, invoice, invoiceRecord, timeRecord } from "../src/db/schema";
import { createBoardStore } from "../src/server/board";
import { createNotesStore } from "../src/server/notes";
import { createTaskDeletionStore } from "../src/server/task-deletion";
import { createTimerStore } from "../src/server/timer";

const cleanup: Array<() => Promise<void>> = [];
afterEach(async () => {
  for (const close of cleanup.splice(0)) await close();
});

async function setup() {
  const dir = await mkdtemp(join(tmpdir(), "echo-notes-"));
  const { db, close } = await openDatabase(`file:${join(dir, "notes.db")}`);
  await migrateDatabase(db);
  cleanup.push(async () => {
    close();
    await rm(dir, { recursive: true });
  });
  let now = 1_000_000;
  const notes = createNotesStore(db, () => now);
  const manualRecord = async (startedAt: number, endedAt: number) => {
    const [row] = await db
      .insert(timeRecord)
      .values({
        manual: true,
        startedAt,
        endedAt,
        hourlyRateCents: 0,
        currency: "BRL",
      })
      .returning({ id: timeRecord.id });
    return row.id;
  };
  return {
    db,
    notes,
    manualRecord,
    clock: (value: number) => {
      now = value;
    },
  };
}

test("cria anotações vazias ou com texto em qualquer registro, na ordem de criação", async () => {
  const { notes, manualRecord, clock } = await setup();
  const recordId = await manualRecord(100, 200);

  clock(1_000);
  const first = await notes.create({ recordId, text: "  Ajustei o layout  " });
  clock(1_500);
  const second = await notes.create({ recordId, text: "" });

  expect(first.ok).toBe(true);
  expect(second.ok).toBe(true);
  const listed = await notes.listForRecord(recordId);
  expect(listed.map((note) => [note.text, note.createdAt])).toEqual([
    ["Ajustei o layout", 1_000],
    ["", 1_500],
  ]);
});

test("aceita até 500 caracteres e recusa o 501º, contando caracteres e não bytes", async () => {
  const { notes, manualRecord } = await setup();
  const recordId = await manualRecord(100, 200);

  expect((await notes.create({ recordId, text: "ã".repeat(500) })).ok).toBe(
    true,
  );
  const tooLong = await notes.create({ recordId, text: "ã".repeat(501) });

  expect(tooLong.ok).toBe(false);
  expect(await notes.listForRecord(recordId)).toHaveLength(1);

  // A character is a user-perceived grapheme: a single emoji is one character.
  expect((await notes.create({ recordId, text: "😀".repeat(500) })).ok).toBe(
    true,
  );
  expect((await notes.create({ recordId, text: "😀".repeat(501) })).ok).toBe(
    false,
  );
});

test("conta família com ZWJ e bandeira como um caractere cada", async () => {
  const { notes, manualRecord } = await setup();
  const recordId = await manualRecord(100, 200);
  const family = "👨‍👩‍👧";
  const flag = "🇧🇷";

  expect((await notes.create({ recordId, text: family.repeat(500) })).ok).toBe(
    true,
  );
  expect((await notes.create({ recordId, text: flag.repeat(500) })).ok).toBe(
    true,
  );
  expect((await notes.create({ recordId, text: family.repeat(501) })).ok).toBe(
    false,
  );
});

test("edita e exclui uma anotação, e recusa operações em anotação inexistente", async () => {
  const { notes, manualRecord } = await setup();
  const recordId = await manualRecord(100, 200);
  const created = await notes.create({ recordId, text: "primeiro rascunho" });
  if (!created.ok) throw new Error(created.message);
  const noteId = created.note.id;

  expect(
    await notes.update({ id: noteId, text: "versão final" }),
  ).toMatchObject({ ok: true });
  expect((await notes.listForRecord(recordId))[0].text).toBe("versão final");

  expect((await notes.remove({ id: noteId })).ok).toBe(true);
  expect(await notes.listForRecord(recordId)).toHaveLength(0);
  expect((await notes.remove({ id: noteId })).ok).toBe(false);
  expect((await notes.update({ id: noteId, text: "x" })).ok).toBe(false);
});

test("recusa anotação para registro inexistente", async () => {
  const { notes } = await setup();

  const result = await notes.create({ recordId: 999, text: "sem registro" });

  expect(result.ok).toBe(false);
});

test("registro em fatura válida bloqueia anotações, e cancelar a fatura libera", async () => {
  const { db, notes, manualRecord } = await setup();
  const recordId = await manualRecord(100, 200);
  const created = await notes.create({ recordId, text: "antes da fatura" });
  if (!created.ok) throw new Error(created.message);
  const [{ id: clientId }] = await db
    .insert(client)
    .values({ name: "Estúdio Árvore" })
    .returning({ id: client.id });
  const [{ id: invoiceId }] = await db
    .insert(invoice)
    .values({
      clientId,
      number: 1,
      language: "pt",
      currency: "BRL",
      issuedAt: 300,
    })
    .returning({ id: invoice.id });
  await db.insert(invoiceRecord).values({ invoiceId, recordId });

  expect((await notes.create({ recordId, text: "depois" })).ok).toBe(false);
  expect((await notes.update({ id: created.note.id, text: "x" })).ok).toBe(
    false,
  );
  expect((await notes.remove({ id: created.note.id })).ok).toBe(false);
  expect(await notes.listForRecord(recordId)).toHaveLength(1);

  await db
    .update(invoice)
    .set({ cancelledAt: 400 })
    .where(eq(invoice.id, invoiceId));

  expect((await notes.create({ recordId, text: "depois" })).ok).toBe(true);
  expect((await notes.remove({ id: created.note.id })).ok).toBe(true);
});

async function taskWithNote(hours: "keep" | "remove") {
  const fixture = await setup();
  const board = createBoardStore(fixture.db);
  const column = await board.saveColumn({ name: "Em andamento" });
  const task = await board.saveTask({ columnId: column.id, title: "Teste" });
  const [{ id: recordId }] = await fixture.db
    .insert(timeRecord)
    .values({
      taskId: task.id,
      startedAt: 100,
      endedAt: 200,
      hourlyRateCents: 0,
      currency: "BRL",
    })
    .returning({ id: timeRecord.id });
  const note = await fixture.notes.create({
    recordId,
    text: "ontem: três itens",
  });
  if (!note.ok) throw new Error(note.message);
  const deletion = createTaskDeletionStore(fixture.db, () => 1_000);
  const selection = { id: task.id, version: task.version, hours } as const;
  const preview = await deletion.preview(selection);
  if (preview.status !== "ready") throw new Error("Prévia indisponível.");
  await deletion.confirm({ ...selection, revision: preview.revision });
  return { ...fixture, recordId, noteId: note.note.id };
}

test("excluir a Tarefa mantendo as horas preserva as anotações do registro", async () => {
  const { notes, recordId } = await taskWithNote("keep");

  expect(await notes.listForRecord(recordId)).toMatchObject([
    { text: "ontem: três itens" },
  ]);
});

test("excluir a Tarefa removendo as horas também remove as anotações do registro", async () => {
  const { notes, recordId } = await taskWithNote("remove");

  expect(await notes.listForRecord(recordId)).toEqual([]);
});

test("o estado do cronômetro entrega cada registro com suas anotações na ordem de criação", async () => {
  const { db, notes, manualRecord, clock } = await setup();
  const recordId = await manualRecord(100, 200);
  const other = await manualRecord(300, 400);
  clock(2_000);
  await notes.create({ recordId, text: "segunda criada primeiro" });
  clock(1_000);
  await notes.create({ recordId, text: "primeira criada depois" });
  await notes.create({ recordId: other, text: "outro registro" });

  const state = await createTimerStore(db, () => 3_000).getState();

  const byId = Object.fromEntries(state.records.map((r) => [r.id, r.notes]));
  // Ordem de criação é o id: um relógio que voltou não reordena as anotações.
  expect(byId[recordId]?.map((note) => note.text)).toEqual([
    "segunda criada primeiro",
    "primeira criada depois",
  ]);
  expect(byId[other]?.map((note) => note.text)).toEqual(["outro registro"]);
});
