import { asc, eq, sql, type SQL } from "drizzle-orm";
import * as v from "valibot";
import type { Database } from "../db/connection";
import { timeRecordNote } from "../db/schema";

export const NOTE_MAX_LENGTH = 500;

const id = v.pipe(v.number(), v.safeInteger(), v.minValue(1));
// Counts code points, which is what SQLite's length() counts for UTF-8 text.
const noteText = v.pipe(
  v.string(),
  v.trim(),
  v.check(
    (text) => Array.from(text).length <= NOTE_MAX_LENGTH,
    `A anotação pode ter até ${NOTE_MAX_LENGTH} caracteres.`,
  ),
);

export const noteCreateSchema = v.object({ recordId: id, text: noteText });
export const noteUpdateSchema = v.object({ id, text: noteText });
export const noteRemoveSchema = v.object({ id });

// Invalid input is a refusal the interface can show, not an exception.
function readInput<S extends v.GenericSchema>(schema: S, input: unknown) {
  const result = v.safeParse(schema, input);
  if (result.success) return { ok: true as const, value: result.output };
  return {
    ok: false as const,
    message: result.issues[0].message as string,
  };
}

export type TimeRecordNote = {
  id: number;
  recordId: number;
  text: string;
  createdAt: number;
};

// A note belongs to its record, so the invoice guard follows the record's billing state.
const billed = (recordIdColumn: SQL) => sql`EXISTS (
  SELECT 1 FROM invoice_record ir
  JOIN invoice i ON i.id = ir.invoice_id
  WHERE ir.record_id = ${recordIdColumn} AND i.cancelled_at IS NULL
)`;

export function createNotesStore(db: Database, clock: () => number) {
  const fail = (message: string) => ({ ok: false as const, message });

  return {
    async listForRecord(recordId: number): Promise<TimeRecordNote[]> {
      return db
        .select({
          id: timeRecordNote.id,
          recordId: timeRecordNote.recordId,
          text: timeRecordNote.text,
          createdAt: timeRecordNote.createdAt,
        })
        .from(timeRecordNote)
        .where(eq(timeRecordNote.recordId, recordId))
        .orderBy(asc(timeRecordNote.createdAt), asc(timeRecordNote.id));
    },

    async create(input: unknown) {
      const parsed = readInput(noteCreateSchema, input);
      if (!parsed.ok) return parsed;
      const { recordId, text } = parsed.value;
      const [note] =
        await db.all<TimeRecordNote>(sql`INSERT INTO time_record_note
        (record_id, text, created_at)
      SELECT time_record.id, ${text}, ${clock()}
      FROM time_record
      WHERE time_record.id = ${recordId}
        AND NOT ${billed(sql`time_record.id`)}
      RETURNING id, record_id AS recordId, text, created_at AS createdAt`);
      if (note) return { ok: true as const, note };
      return fail(
        await explainRefusal(
          sql`EXISTS (SELECT 1 FROM time_record WHERE id = ${recordId})`,
          "O registro de horas não existe mais.",
        ),
      );
    },

    async update(input: unknown) {
      const parsed = readInput(noteUpdateSchema, input);
      if (!parsed.ok) return parsed;
      const { id, text } = parsed.value;
      const [note] = await db.all<TimeRecordNote>(sql`UPDATE time_record_note
      SET text = ${text}
      WHERE id = ${id}
        AND NOT ${billed(sql`time_record_note.record_id`)}
      RETURNING id, record_id AS recordId, text, created_at AS createdAt`);
      if (note) return { ok: true as const, note };
      return fail(
        await explainRefusal(
          sql`EXISTS (SELECT 1 FROM time_record_note WHERE id = ${id})`,
          "A anotação não existe mais.",
        ),
      );
    },

    async remove(input: unknown) {
      const parsed = readInput(noteRemoveSchema, input);
      if (!parsed.ok) return parsed;
      const { id } = parsed.value;
      const [note] = await db.all<{
        id: number;
      }>(sql`DELETE FROM time_record_note
      WHERE id = ${id}
        AND NOT ${billed(sql`time_record_note.record_id`)}
      RETURNING id`);
      if (note) return { ok: true as const };
      return fail(
        await explainRefusal(
          sql`EXISTS (SELECT 1 FROM time_record_note WHERE id = ${id})`,
          "A anotação não existe mais.",
        ),
      );
    },
  };

  // A refused write either targets a missing row or a record already on a valid invoice.
  async function explainRefusal(exists: SQL, missing: string) {
    const [row] = await db.all<{ found: number }>(
      sql`SELECT 1 AS found WHERE ${exists}`,
    );
    return row ? BILLED_MESSAGE : missing;
  }
}

const BILLED_MESSAGE =
  "Este registro está vinculado a uma fatura válida e não pode receber alterações de anotações.";
