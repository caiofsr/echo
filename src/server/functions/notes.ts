import { createServerFn } from "@tanstack/react-start";
import { validate } from "../../lib/validate";
import { requireSessionMiddleware } from "../middleware/auth";
import { db } from "../../db";
import { createNotesStore } from "../notes";
import {
  noteCreateSchema,
  noteRemoveSchema,
  noteUpdateSchema,
} from "../../lib/notes-input";

const notes = () => createNotesStore(db, () => Math.floor(Date.now() / 1000));

export const createTimeRecordNote = createServerFn({ method: "POST" })
  .middleware([requireSessionMiddleware])
  .validator(validate(noteCreateSchema))
  .handler(({ data }) => notes().create(data));

export const updateTimeRecordNote = createServerFn({ method: "POST" })
  .middleware([requireSessionMiddleware])
  .validator(validate(noteUpdateSchema))
  .handler(({ data }) => notes().update(data));

export const deleteTimeRecordNote = createServerFn({ method: "POST" })
  .middleware([requireSessionMiddleware])
  .validator(validate(noteRemoveSchema))
  .handler(({ data }) => notes().remove(data));
