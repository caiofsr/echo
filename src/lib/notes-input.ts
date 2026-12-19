import * as v from "valibot";

export const NOTE_MAX_LENGTH = 500;
// Safety ceiling in code points for the database check. A visible character can
// span several code points (family emoji, flags), so this is far above 500.
export const NOTE_MAX_CODE_POINTS = 5000;

const id = v.pipe(v.number(), v.safeInteger(), v.minValue(1));

// A character is a user-perceived grapheme: "😀" is one, "👨‍👩‍👧" is one.
const segmenter = new Intl.Segmenter("pt-BR", { granularity: "grapheme" });
export function countCharacters(text: string) {
  return Array.from(segmenter.segment(text)).length;
}

export const noteTextSchema = v.pipe(
  v.string(),
  v.trim(),
  v.check(
    (text) =>
      Array.from(text).length <= NOTE_MAX_CODE_POINTS &&
      countCharacters(text) <= NOTE_MAX_LENGTH,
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
