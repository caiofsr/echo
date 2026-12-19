import { sql } from "drizzle-orm";
import type { Database } from "../db/connection";

const DEFAULT_TIMEOUT_MS = 2000;

/**
 * Verifica se o banco responde a uma consulta trivial dentro do prazo.
 * Falhas viram `false` e vão para o log do servidor; a rota pública nunca
 * recebe a mensagem do erro.
 */
export async function checkDatabase(
  db: Database,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error("Banco não respondeu a tempo.")),
      timeoutMs,
    );
  });
  try {
    await Promise.race([db.run(sql`select 1`), timeout]);
    return true;
  } catch (error) {
    console.error("health: banco indisponível", error);
    return false;
  } finally {
    clearTimeout(timer);
  }
}
