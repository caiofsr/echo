import { and, asc, eq, isNull, sql } from "drizzle-orm";
import * as v from "valibot";
import type { Database } from "../db/connection";
import { client, project } from "../db/schema";
import {
  clientInputSchema,
  projectInputSchema,
  hourlyRateToCents,
  type ProjectInput,
  type ClientInput,
} from "../lib/directory-input";

export function createDirectoryStore(db: Database) {
  return {
    listProjects: () =>
      db.select().from(project).orderBy(asc(project.name), asc(project.id)),
    async saveProject(input: ProjectInput) {
      const { id, version, hourlyRate, ...parsed } = v.parse(
        projectInputSchema,
        input,
      );
      const values = {
        ...parsed,
        hourlyRateCents: hourlyRateToCents(hourlyRate),
      };
      const [owner] = await db
        .select({ id: client.id })
        .from(client)
        .where(and(eq(client.id, values.clientId), isNull(client.archiveBatch)))
        .limit(1);
      if (!owner) throw new Error("Escolha um cliente cadastrado.");
      if (id === undefined) {
        const [created] = await db.insert(project).values(values).returning();
        return created;
      }
      const [updated] = await db
        .update(project)
        .set({ ...values, version: sql`${project.version} + 1` })
        .where(
          and(
            eq(project.id, id),
            eq(project.version, version ?? 0),
            isNull(project.archiveBatch),
          ),
        )
        .returning();
      if (!updated)
        throw new Error(
          "Projeto alterado em outra sessão ou não encontrado. Atualize os dados, confira suas alterações e salve novamente.",
        );
      return updated;
    },
    listClients: () =>
      db.select().from(client).orderBy(asc(client.name), asc(client.id)),
    async saveClient(input: ClientInput) {
      const { id, version, ...parsed } = v.parse(clientInputSchema, input);
      const values = {
        ...parsed,
        legalName: parsed.legalName || null,
        taxId: parsed.taxId || null,
        address: parsed.address || null,
      };
      if (id === undefined) {
        const [created] = await db.insert(client).values(values).returning();
        return created;
      }
      const [updated] = await db
        .update(client)
        .set({ ...values, version: sql`${client.version} + 1` })
        .where(
          and(
            eq(client.id, id),
            eq(client.version, version ?? 0),
            isNull(client.archiveBatch),
          ),
        )
        .returning();
      if (!updated)
        throw new Error(
          "Cliente alterado em outra sessão ou não encontrado. Atualize os dados, confira suas alterações e salve novamente.",
        );
      return updated;
    },
  };
}
