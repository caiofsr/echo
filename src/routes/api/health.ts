import { createFileRoute } from "@tanstack/react-router";
import { db } from "../../db";
import { checkDatabase } from "../../server/health";

export const Route = createFileRoute("/api/health")({
  server: {
    handlers: {
      GET: async () => {
        const databaseUp = await checkDatabase(db);
        return Response.json(
          {
            status: databaseUp ? "ok" : "unavailable",
            database: databaseUp ? "up" : "down",
          },
          { status: databaseUp ? 200 : 503 },
        );
      },
    },
  },
});
