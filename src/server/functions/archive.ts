import { createServerFn } from "@tanstack/react-start";
import { db } from "../../db";
import { archiveInputSchema } from "../../lib/archive-input";
import { createArchiveStore } from "../archive";
import { validate } from "../../lib/validate";
import { requireSessionMiddleware } from "../middleware/auth";

export const changeArchive = createServerFn({ method: "POST" })
  .middleware([requireSessionMiddleware])
  .validator(validate(archiveInputSchema))
  .handler(({ data }) => createArchiveStore(db).change(data));
