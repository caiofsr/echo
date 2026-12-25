import { afterEach, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import * as v from "valibot";
import {
  columnInputSchema,
  columnOrderInputSchema,
  taskInputSchema,
} from "../src/lib/board-input";
import { migrateDatabase, openDatabase } from "../src/db/connection";
import { createBoardStore } from "../src/server/board";
import { createDirectoryStore } from "../src/server/directory";
import { createTimerStore } from "../src/server/timer";
import { createArchiveStore } from "../src/server/archive";
import { invoice, invoiceRecord, timeRecord } from "../src/db/schema";
type DirectoryStore = ReturnType<typeof createDirectoryStore>;

const databases: Array<{ close: () => void; dir: string }> = [];
afterEach(async () => {
  for (const database of databases.splice(0)) {
    database.close();
    await rm(database.dir, { recursive: true, force: true });
  }
});
async function createStore(clock = Date.now) {
  const dir = await mkdtemp(join(tmpdir(), "echo-board-"));
  const url = `file:${join(dir, "board.db")}`;
  const database = await openDatabase(url);
  await migrateDatabase(database.db);
  databases.push({ ...database, dir });
  return {
    board: createBoardStore(database.db, clock),
    directory: createDirectoryStore(database.db),
    db: database.db,
    url,
  };
}

async function newProject(directory: DirectoryStore, name: string) {
  const cliente = await directory.saveClient({
    name: `Cliente de ${name}`,
    legalName: "",
    taxId: "",
    address: "",
  });
  return directory.saveProject({
    name,
    clientId: cliente.id,
    hourlyRate: "10,00",
    currency: "BRL",
  });
}

test("cria Colunas na ordem recebida e consulta em outra conexão", async () => {
  const { board, url } = await createStore();
  expect(await board.getBoard()).toEqual({
    columns: [],
    tasks: [],
    projects: [],
  });
  const primeira = await board.saveColumn({ name: "  A fazer  " });
  const segunda = await board.saveColumn({ name: "Fazendo" });
  expect(primeira).toEqual({
    version: 1,
    id: primeira.id,
    name: "A fazer",
    position: 0,
  });
  expect(segunda.position).toBe(1);

  const other = await openDatabase(url);
  try {
    await expect(createBoardStore(other.db).getBoard()).resolves.toEqual({
      columns: [
        { version: 1, id: primeira.id, name: "A fazer", position: 0 },
        { version: 1, id: segunda.id, name: "Fazendo", position: 1 },
      ],
      tasks: [],
      projects: [],
    });
  } finally {
    other.close();
  }
});

test("renomeia Coluna com controle de versão e rejeita conflito ou inexistente", async () => {
  const { board } = await createStore();
  const coluna = await board.saveColumn({ name: "A fazer" });
  await expect(
    board.saveColumn({ id: coluna.id, version: coluna.version, name: "  " }),
  ).rejects.toThrow("nome da coluna");
  const renamed = await board.saveColumn({
    id: coluna.id,
    version: coluna.version,
    name: " Para fazer ",
  });
  expect(renamed).toEqual({
    version: 2,
    id: coluna.id,
    name: "Para fazer",
    position: 0,
  });
  await expect(
    board.saveColumn({ id: 999, version: 1, name: "Fantasma" }),
  ).rejects.toThrow("Coluna alterada");
});

test("remove Coluna vazia e exige mover as Tarefas da Coluna ocupada", async () => {
  const { board, directory, url } = await createStore();
  await newProject(directory, "Site");
  const destino = await board.saveColumn({ name: "A fazer" });
  const coluna = await board.saveColumn({ name: "Fazendo" });
  const tarefa = await board.saveTask({
    title: "Revisar texto",
    description: "",
    columnId: coluna.id,
  });
  await expect(board.removeColumn(coluna.id)).rejects.toThrow(
    "Mova as tarefas para outra coluna antes de removê-la.",
  );
  const vazia = await board.saveColumn({ name: "Descartada" });
  await board.removeColumn(vazia.id);
  await board.moveTask({
    taskId: tarefa.id,
    columnId: destino.id,
    position: 0,
  });
  await board.removeColumn(coluna.id);
  const boardAfter = await board.getBoard();
  expect(boardAfter.columns).toHaveLength(1);
  expect(boardAfter.tasks).toEqual([
    {
      archiveBatch: null,
      version: 1,
      id: tarefa.id,
      title: "Revisar texto",
      description: null,
      projectId: null,
      columnId: destino.id,
      position: 0,
    },
  ]);
  const other = await openDatabase(url);
  try {
    expect((await createBoardStore(other.db).getBoard()).columns).toHaveLength(
      1,
    );
  } finally {
    other.close();
  }
});

test("reordena Colunas por lista completa e rejeita listas inválidas", async () => {
  const { board } = await createStore();
  const a = await board.saveColumn({ name: "A" });
  const b = await board.saveColumn({ name: "B" });
  const c = await board.saveColumn({ name: "C" });
  await expect(board.reorderColumns([a.id, b.id])).rejects.toThrow(
    "Sequência de colunas inválida. Atualize o quadro e tente novamente.",
  );
  await expect(board.reorderColumns([b.id, b.id, a.id, c.id])).rejects.toThrow(
    "Sequência de colunas inválida",
  );
  await expect(board.reorderColumns([a.id, b.id, 999])).rejects.toThrow(
    "Sequência de colunas inválida",
  );
  await board.reorderColumns([c.id, b.id, a.id]);
  expect(
    (await board.getBoard()).columns.map((column) => ({
      name: column.name,
      position: column.position,
    })),
  ).toEqual([
    { name: "C", position: 0 },
    { name: "B", position: 1 },
    { name: "A", position: 2 },
  ]);
});

test("cria Tarefa posicionada, edita texto e vínculo de Projeto", async () => {
  const { board, directory } = await createStore();
  const projeto = await newProject(directory, "Site");
  const coluna = await board.saveColumn({ name: "A fazer" });
  const primeira = await board.saveTask({
    title: "  Escrever proposta  ",
    description: "  Sobre a reunião de alinhamento  ",
    columnId: coluna.id,
  });
  expect(primeira).toEqual({
    archiveBatch: null,
    version: 1,
    id: primeira.id,
    title: "Escrever proposta",
    description: "Sobre a reunião de alinhamento",
    projectId: null,
    columnId: coluna.id,
    position: 0,
  });
  const segunda = await board.saveTask({
    title: "Segunda tarefa",
    description: "",
    columnId: coluna.id,
  });
  expect(segunda.position).toBe(1);
  const edited = await board.saveTask({
    id: primeira.id,
    version: primeira.version,
    title: "Escrever proposta final",
    description: "",
    projectId: projeto.id,
    columnId: coluna.id,
  });
  expect(edited).toEqual({
    archiveBatch: null,
    version: 2,
    id: primeira.id,
    title: "Escrever proposta final",
    description: null,
    projectId: projeto.id,
    columnId: coluna.id,
    position: 0,
  });
  const detached = await board.saveTask({
    id: primeira.id,
    version: edited.version,
    title: "Escrever proposta final",
    description: "",
    projectId: null,
    columnId: coluna.id,
  });
  expect(detached.projectId).toBeNull();
  expect(
    (await board.getBoard()).tasks.map((task) => [task.title, task.position]),
  ).toEqual([
    ["Escrever proposta final", 0],
    ["Segunda tarefa", 1],
  ]);
});

test("rejeita Tarefa inválida ou referências inexistentes", async () => {
  const { board, directory } = await createStore();
  await newProject(directory, "Aplicativo");
  const coluna = await board.saveColumn({ name: "A fazer" });
  const input = { title: "Tarefa", description: "", columnId: coluna.id };
  const saved = await board.saveTask(input);
  await expect(board.saveTask({ ...input, title: "  " })).rejects.toThrow(
    "título da tarefa",
  );
  await expect(board.saveTask({ ...input, columnId: 999 })).rejects.toThrow(
    "Escolha uma coluna cadastrada.",
  );
  await expect(board.saveTask({ ...input, projectId: 999 })).rejects.toThrow(
    "Escolha um projeto cadastrado.",
  );
  await expect(
    board.saveTask({ ...input, id: saved.id, version: 999 }),
  ).rejects.toThrow("Tarefa alterada");
  const boardAfter = await board.getBoard();
  expect(boardAfter.tasks).toEqual([
    {
      archiveBatch: null,
      version: 1,
      id: saved.id,
      title: "Tarefa",
      description: null,
      projectId: null,
      columnId: coluna.id,
      position: 0,
    },
  ]);
});

test("move Tarefa dentro da Coluna e entre Colunas compactando posições", async () => {
  const { board, directory } = await createStore();
  const projeto = await newProject(directory, "Site");
  const origem = await board.saveColumn({ name: "Origem" });
  const destino = await board.saveColumn({ name: "Destino" });
  const criar = (title: string) =>
    board.saveTask({
      title,
      description: "",
      projectId: projeto.id,
      columnId: origem.id,
    });
  const t1 = await criar("Uma");
  const t2 = await criar("Dois");
  await criar("Três");

  await board.moveTask({ taskId: t1.id, columnId: origem.id, position: 2 });
  expect(
    (await board.getBoard()).tasks.map((task) => [
      task.title,
      task.columnId,
      task.position,
    ]),
  ).toEqual([
    ["Dois", origem.id, 0],
    ["Três", origem.id, 1],
    ["Uma", origem.id, 2],
  ]);

  await board.moveTask({ taskId: t2.id, columnId: destino.id, position: 0 });
  expect(
    (await board.getBoard()).tasks.map((task) => [
      task.title,
      task.columnId,
      task.position,
    ]),
  ).toEqual([
    ["Três", origem.id, 0],
    ["Uma", origem.id, 1],
    ["Dois", destino.id, 0],
  ]);

  await board.moveTask({ taskId: t2.id, columnId: origem.id, position: 999 });
  expect(
    (await board.getBoard()).tasks
      .filter((task) => task.columnId === origem.id)
      .map((task) => [task.title, task.position]),
  ).toEqual([
    ["Três", 0],
    ["Uma", 1],
    ["Dois", 2],
  ]);

  await expect(
    board.moveTask({ taskId: 999, columnId: origem.id, position: 0 }),
  ).rejects.toThrow(
    "Tarefa não encontrada. Atualize o quadro e tente novamente.",
  );
});

test("valida tipos e identificadores na fronteira de entrada", () => {
  for (const input of [
    null,
    [],
    { name: "Coluna", id: 1 },
    { name: "Coluna", id: 1.5, version: 1 },
    { name: 42 },
  ]) {
    expect(() => v.parse(columnInputSchema, input)).toThrow();
  }
  for (const input of [
    null,
    [],
    { title: "Tarefa", columnId: "um" },
    { title: "Tarefa", columnId: 1, projectId: 2.5 },
  ]) {
    expect(() => v.parse(taskInputSchema, input)).toThrow();
  }
  for (const input of [null, [], { columns: "" }, { columns: [0] }]) {
    expect(() => v.parse(columnOrderInputSchema, input)).toThrow();
  }
});

test("exclui a Tarefa e preserva os Registros de horas desvinculados", async () => {
  const { board, db } = await createStore();
  const column = await board.saveColumn({ name: "Fazendo" });
  const task = await board.saveTask({ columnId: column.id, title: "Revisar" });
  await db.run(`INSERT INTO time_record
    (manual, task_id, description, started_at, ended_at, hourly_rate_cents, currency)
    VALUES (1, ${task.id}, 'revisão final', 10, 70, 12500, 'USD')`);
  const preview = await board.prepareTaskDeletion({
    id: task.id,
    version: task.version,
  });
  expect(preview).toMatchObject({ status: "ready", recordCount: 1 });
  if (preview.status !== "ready") throw new Error("Prévia inesperada.");

  await expect(
    board.deleteTask({
      id: task.id,
      version: task.version,
      timerVersion: preview.timerVersion,
      records: preview.records,
      deleteHours: false,
    }),
  ).resolves.toEqual({ status: "deleted" });

  const state = await createTimerStore(db).getState();
  expect(state.records).toMatchObject([
    {
      taskId: null,
      description: "revisão final",
      startedAt: 10,
      endedAt: 70,
      hourlyRateCents: 12500,
      currency: "USD",
    },
  ]);
  expect((await board.getBoard()).tasks).toEqual([]);
});

test("apaga os Registros de horas não faturados quando essa opção é confirmada", async () => {
  const { board, db } = await createStore();
  const column = await board.saveColumn({ name: "Fazendo" });
  const task = await board.saveTask({ columnId: column.id, title: "Revisar" });
  await db.run(`INSERT INTO time_record
    (manual, task_id, started_at, ended_at, hourly_rate_cents, currency)
    VALUES (1, ${task.id}, 10, 70, 12500, 'USD')`);
  const preview = await board.prepareTaskDeletion({
    id: task.id,
    version: task.version,
  });
  if (preview.status !== "ready") throw new Error("Prévia inesperada.");

  await expect(
    board.deleteTask({
      id: task.id,
      version: task.version,
      timerVersion: preview.timerVersion,
      records: preview.records,
      deleteHours: true,
    }),
  ).resolves.toEqual({ status: "deleted" });
  expect(await createTimerStore(db).getState()).toMatchObject({
    records: [],
  });
  expect((await board.getBoard()).tasks).toEqual([]);
});

test("ao apagar horas, preserva e desvincula registros de faturas válidas", async () => {
  const { board, db, directory } = await createStore();
  const column = await board.saveColumn({ name: "Fazendo" });
  const task = await board.saveTask({ columnId: column.id, title: "Revisar" });
  const owner = await directory.saveClient({
    name: "Cliente faturado",
    legalName: "",
    taxId: "",
    address: "",
  });
  await db.run(`INSERT INTO time_record
    (manual, task_id, description, started_at, ended_at, hourly_rate_cents, currency)
    VALUES (1, ${task.id}, 'trabalho faturado', 10, 70, 12500, 'USD')`);
  const [record] = await db
    .select()
    .from(timeRecord)
    .where(eq(timeRecord.taskId, task.id));
  const [issued] = await db
    .insert(invoice)
    .values({
      id: 77,
      clientId: owner.id,
      number: 23,
      language: "pt",
      currency: "USD",
      totalCents: 20000,
      periodFrom: "2026-07-01",
      periodTo: "2026-07-31",
      timezone: "UTC",
      clientSnapshot: JSON.stringify({ name: "Cliente faturado" }),
      companySnapshot: JSON.stringify(null),
      paymentSnapshot: JSON.stringify({ label: "PIX", instructions: "chave" }),
      linesSnapshot: JSON.stringify([{ projectName: "Projeto" }]),
      issuedAt: 100,
    })
    .returning();
  await db
    .insert(invoiceRecord)
    .values({ invoiceId: issued.id, recordId: record.id });

  const preview = await board.prepareTaskDeletion({
    id: task.id,
    version: task.version,
  });
  expect(preview).toMatchObject({
    status: "ready",
    recordCount: 1,
    invoicedRecordCount: 1,
    deletableRecordCount: 0,
  });
  if (preview.status !== "ready") throw new Error("Prévia inesperada.");
  expect(preview.records).toEqual([
    { id: record.id, version: record.version, isInvoiced: true },
  ]);

  await expect(
    board.deleteTask({
      id: task.id,
      version: task.version,
      timerVersion: preview.timerVersion,
      records: preview.records,
      deleteHours: true,
    }),
  ).resolves.toEqual({ status: "deleted" });
  expect(await db.select().from(timeRecord)).toMatchObject([
    { id: record.id, taskId: null, description: "trabalho faturado" },
  ]);
  expect(await db.select().from(invoiceRecord)).toEqual([
    { invoiceId: issued.id, recordId: record.id },
  ]);
  expect(await db.select().from(invoice)).toMatchObject([
    { id: issued.id, number: 23, totalCents: 20000 },
  ]);
  expect((await board.getBoard()).tasks).toEqual([]);
});

test("mudança para fatura válida após a prévia bloqueia a exclusão até atualizar", async () => {
  const { board, db, directory } = await createStore();
  const column = await board.saveColumn({ name: "Fazendo" });
  const task = await board.saveTask({ columnId: column.id, title: "Revisar" });
  const owner = await directory.saveClient({
    name: "Cliente faturado",
    legalName: "",
    taxId: "",
    address: "",
  });
  await db.run(`INSERT INTO time_record
    (manual, task_id, started_at, ended_at, hourly_rate_cents, currency)
    VALUES (1, ${task.id}, 10, 70, 12500, 'USD')`);
  const [record] = await db
    .select()
    .from(timeRecord)
    .where(eq(timeRecord.taskId, task.id));
  const preview = await board.prepareTaskDeletion({
    id: task.id,
    version: task.version,
  });
  if (preview.status !== "ready") throw new Error("Prévia inesperada.");
  const [issued] = await db
    .insert(invoice)
    .values({
      id: 77,
      clientId: owner.id,
      number: 1,
      language: "pt",
      currency: "BRL",
      totalCents: 100,
      periodFrom: "2026-07-01",
      periodTo: "2026-07-31",
      timezone: "UTC",
      clientSnapshot: JSON.stringify({ name: owner.name }),
      companySnapshot: JSON.stringify(null),
      paymentSnapshot: JSON.stringify({ label: "PIX", instructions: "chave" }),
      linesSnapshot: JSON.stringify([]),
      issuedAt: 100,
    })
    .returning();
  await db
    .insert(invoiceRecord)
    .values({ invoiceId: issued.id, recordId: record.id });

  await expect(
    board.deleteTask({
      id: task.id,
      version: task.version,
      timerVersion: preview.timerVersion,
      records: preview.records,
      deleteHours: true,
    }),
  ).resolves.toEqual({ status: "conflict" });
  expect(
    (await db.select().from(timeRecord)).map(({ taskId }) => taskId),
  ).toEqual([task.id]);
  expect((await board.getBoard()).tasks).toHaveLength(1);
});

test("fatura cancelada libera as horas para exclusão sem apagar o snapshot", async () => {
  const { board, db, directory } = await createStore();
  const column = await board.saveColumn({ name: "Fazendo" });
  const task = await board.saveTask({ columnId: column.id, title: "Revisar" });
  const owner = await directory.saveClient({
    name: "Cliente faturado",
    legalName: "",
    taxId: "",
    address: "",
  });
  await db.run(`INSERT INTO time_record
    (manual, task_id, started_at, ended_at, hourly_rate_cents, currency)
    VALUES (1, ${task.id}, 10, 70, 12500, 'USD')`);
  const [record] = await db
    .select()
    .from(timeRecord)
    .where(eq(timeRecord.taskId, task.id));
  const [cancelled] = await db
    .insert(invoice)
    .values({
      id: 77,
      clientId: owner.id,
      number: 1,
      language: "pt",
      currency: "USD",
      totalCents: 20000,
      periodFrom: "2026-07-01",
      periodTo: "2026-07-31",
      timezone: "UTC",
      clientSnapshot: JSON.stringify({ name: owner.name }),
      companySnapshot: JSON.stringify(null),
      paymentSnapshot: JSON.stringify({ label: "PIX", instructions: "chave" }),
      linesSnapshot: JSON.stringify([{ projectName: "Projeto" }]),
      issuedAt: 100,
      cancelledAt: 200,
    })
    .returning();
  await db
    .insert(invoiceRecord)
    .values({ invoiceId: cancelled.id, recordId: record.id });

  const preview = await board.prepareTaskDeletion({
    id: task.id,
    version: task.version,
  });
  expect(preview).toMatchObject({
    status: "ready",
    invoicedRecordCount: 0,
    deletableRecordCount: 1,
  });
  if (preview.status !== "ready") throw new Error("Prévia inesperada.");
  await expect(
    board.deleteTask({
      id: task.id,
      version: task.version,
      timerVersion: preview.timerVersion,
      records: preview.records,
      deleteHours: true,
    }),
  ).resolves.toEqual({ status: "deleted" });
  expect(await db.select().from(timeRecord)).toEqual([]);
  expect(await db.select().from(invoiceRecord)).toEqual([]);
  expect(await db.select().from(invoice)).toMatchObject([
    { id: cancelled.id, number: 1, cancelledAt: 200 },
  ]);
});

test("não exclui Tarefa arquivada e detecta alterações após a prévia", async () => {
  const { board, db } = await createStore();
  const column = await board.saveColumn({ name: "Fazendo" });
  const task = await board.saveTask({ columnId: column.id, title: "Revisar" });
  await createArchiveStore(db).change({
    kind: "task",
    action: "archive",
    id: task.id,
    version: task.version,
  });
  await expect(
    board.prepareTaskDeletion({ id: task.id, version: task.version + 1 }),
  ).resolves.toEqual({ status: "blocked" });

  const active = await board.saveTask({
    columnId: column.id,
    title: "Escrever",
  });
  const preview = await board.prepareTaskDeletion({
    id: active.id,
    version: active.version,
  });
  if (preview.status !== "ready") throw new Error("Prévia inesperada.");
  await board.saveTask({
    id: active.id,
    version: active.version,
    title: "Editar",
    columnId: column.id,
  });
  await expect(
    board.deleteTask({
      id: active.id,
      version: active.version,
      timerVersion: preview.timerVersion,
      records: preview.records,
      deleteHours: false,
    }),
  ).resolves.toEqual({ status: "conflict" });
  expect((await board.getBoard()).tasks.map((item) => item.title)).toContain(
    "Editar",
  );
});

test("para o cronômetro atomicamente com a exclusão da Tarefa", async () => {
  let now = 100_000;
  const { board, db } = await createStore(() => now);
  const timer = createTimerStore(db, () => now);
  const column = await board.saveColumn({ name: "Fazendo" });
  const task = await board.saveTask({ columnId: column.id, title: "Revisar" });
  await timer.command({ action: "start", taskId: task.id, version: 0 });
  const preview = await board.prepareTaskDeletion({
    id: task.id,
    version: task.version,
  });
  if (preview.status !== "ready") throw new Error("Prévia inesperada.");
  expect(preview).toMatchObject({ recordCount: 1, activeRecordCount: 1 });
  now = 145_000;

  await expect(
    board.deleteTask({
      id: task.id,
      version: task.version,
      timerVersion: preview.timerVersion,
      records: preview.records,
      deleteHours: false,
    }),
  ).resolves.toEqual({ status: "deleted" });
  expect(await timer.getState()).toMatchObject({
    active: null,
    records: [{ taskId: null, startedAt: 100, endedAt: 145 }],
  });
});

test("apaga o período do cronômetro na mesma operação quando essa escolha é feita", async () => {
  let now = 100_000;
  const { board, db } = await createStore(() => now);
  const timer = createTimerStore(db, () => now);
  const column = await board.saveColumn({ name: "Fazendo" });
  const task = await board.saveTask({ columnId: column.id, title: "Revisar" });
  await timer.command({ action: "start", taskId: task.id, version: 0 });
  const preview = await board.prepareTaskDeletion({
    id: task.id,
    version: task.version,
  });
  if (preview.status !== "ready") throw new Error("Prévia inesperada.");
  now = 145_000;

  await expect(
    board.deleteTask({
      id: task.id,
      version: task.version,
      timerVersion: preview.timerVersion,
      records: preview.records,
      deleteHours: true,
    }),
  ).resolves.toEqual({ status: "deleted" });
  expect(await timer.getState()).toMatchObject({
    active: null,
    records: [],
  });
  expect((await board.getBoard()).tasks).toEqual([]);
});

test("rejeita exclusão quando um Registro de horas mudou após a prévia", async () => {
  const { board, db } = await createStore();
  const column = await board.saveColumn({ name: "Fazendo" });
  const task = await board.saveTask({ columnId: column.id, title: "Revisar" });
  await db.run(`INSERT INTO time_record
    (manual, task_id, description, started_at, ended_at, hourly_rate_cents, currency)
    VALUES (1, ${task.id}, 'descrição original', 10, 70, 12500, 'USD')`);
  const preview = await board.prepareTaskDeletion({
    id: task.id,
    version: task.version,
  });
  if (preview.status !== "ready") throw new Error("Prévia inesperada.");
  await db.run(`UPDATE time_record
    SET description = 'descrição corrigida', version = version + 1
    WHERE task_id = ${task.id}`);

  await expect(
    board.deleteTask({
      id: task.id,
      version: task.version,
      timerVersion: preview.timerVersion,
      records: preview.records,
      deleteHours: true,
    }),
  ).resolves.toEqual({ status: "conflict" });
  expect((await createTimerStore(db).getState()).records).toMatchObject([
    { taskId: task.id, description: "descrição corrigida" },
  ]);
  expect((await board.getBoard()).tasks).toHaveLength(1);
});

test("uma falha ao excluir reverte a parada e mantém o cronômetro ativo", async () => {
  let now = 100_000;
  const { board, db } = await createStore(() => now);
  const timer = createTimerStore(db, () => now);
  const column = await board.saveColumn({ name: "Fazendo" });
  const task = await board.saveTask({ columnId: column.id, title: "Revisar" });
  await timer.command({ action: "start", taskId: task.id, version: 0 });
  const preview = await board.prepareTaskDeletion({
    id: task.id,
    version: task.version,
  });
  if (preview.status !== "ready") throw new Error("Prévia inesperada.");
  await db.run(`CREATE TRIGGER reject_task_delete BEFORE DELETE ON board_task
    BEGIN SELECT RAISE(ABORT, 'falha'); END`);
  now = 145_000;

  await expect(
    board.deleteTask({
      id: task.id,
      version: task.version,
      timerVersion: preview.timerVersion,
      records: preview.records,
      deleteHours: false,
    }),
  ).rejects.toThrow();
  expect(await timer.getState()).toMatchObject({
    active: { taskId: task.id, endedAt: null },
    records: [{ taskId: task.id, endedAt: null }],
  });
  expect((await board.getBoard()).tasks).toHaveLength(1);
  await db.run("DROP TRIGGER reject_task_delete");
});

test("alteração em outra conexão invalida a prévia e só uma de duas confirmações exclui", async () => {
  const { board, url } = await createStore();
  const second = await openDatabase(url);
  try {
    const other = createBoardStore(second.db);
    const column = await board.saveColumn({ name: "Fazendo" });
    const task = await board.saveTask({
      columnId: column.id,
      title: "Revisar",
    });
    const timer = createTimerStore(second.db);
    await timer.command({ action: "start", taskId: task.id, version: 0 });
    const selection = { id: task.id, version: task.version };
    const confirmation = async () => {
      const preview = await board.prepareTaskDeletion(selection);
      if (preview.status !== "ready") throw new Error("Prévia inesperada.");
      return {
        ...selection,
        timerVersion: preview.timerVersion,
        records: preview.records,
        deleteHours: true,
      };
    };

    const stale = await confirmation();
    await timer.command({
      action: "stop",
      version: (await timer.getState()).version,
    });
    expect(await board.deleteTask(stale)).toEqual({ status: "conflict" });
    expect((await board.getBoard()).tasks).toHaveLength(1);

    const current = await confirmation();
    const results = await Promise.all([
      board.deleteTask(current),
      other.deleteTask(current),
    ]);
    expect(results.map(({ status }) => status).sort()).toEqual([
      "conflict",
      "deleted",
    ]);
    expect((await timer.getState()).records).toEqual([]);
  } finally {
    second.close();
  }
});

test("excluir a Tarefa parada avança a revisão do cronômetro", async () => {
  const { board, db } = await createStore();
  const column = await board.saveColumn({ name: "Fazendo" });
  const task = await board.saveTask({ columnId: column.id, title: "Revisar" });
  await db.run(`INSERT INTO time_record
    (task_id, started_at, ended_at, hourly_rate_cents, currency)
    VALUES (${task.id}, 10, 70, 12500, 'USD')`);
  const timer = createTimerStore(db);
  const { version } = await timer.getState();
  const preview = await board.prepareTaskDeletion({
    id: task.id,
    version: task.version,
  });
  if (preview.status !== "ready") throw new Error("Prévia inesperada.");
  await board.deleteTask({
    id: task.id,
    version: task.version,
    timerVersion: preview.timerVersion,
    records: preview.records,
    deleteHours: false,
  });

  // Uma retomada preparada antes da exclusão não pode reusar a associação.
  expect(await timer.command({ action: "resume", version })).toMatchObject({
    ok: false,
  });
});
