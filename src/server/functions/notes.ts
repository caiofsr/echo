import { createServerFn } from "@tanstack/react-start";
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
  .validator(noteCreateSchema)
  .handler(({ data }) => notes().create(data));

export const updateTimeRecordNote = createServerFn({ method: "POST" })
  .middleware([requireSessionMiddleware])
  .validator(noteUpdateSchema)
  .handler(({ data }) => notes().update(data));

export const deleteTimeRecordNote = createServerFn({ method: "POST" })
  .middleware([requireSessionMiddleware])
  .validator(noteRemoveSchema)
  .handler(({ data }) => notes().remove(data));
