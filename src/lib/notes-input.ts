import * as v from "valibot";

export const NOTE_MAX_LENGTH = 500;

const id = v.pipe(v.number(), v.safeInteger(), v.minValue(1));
// Counts code points, which is what SQLite's length() counts for UTF-8 text.
export const noteTextSchema = v.pipe(
  v.string(),
  v.trim(),
  v.check(
    (text) => Array.from(text).length <= NOTE_MAX_LENGTH,
    `A anotação pode ter até ${NOTE_MAX_LENGTH} caracteres.`,
  ),
);

export const noteCreateSchema = v.object({
  recordId: id,
  text: noteTextSchema,
});
export const noteUpdateSchema = v.object({ id, text: noteTextSchema });
export const noteRemoveSchema = v.object({ id });

// What the interface receives for each note of a record.
export type TimeRecordNoteView = {
  id: number;
  text: string;
  createdAt: number;
};
