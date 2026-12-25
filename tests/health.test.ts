import { afterEach, beforeEach, expect, spyOn, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkDatabase } from "../src/server/health";
import { migrateDatabase, openDatabase } from "../src/db/connection";
import type { Database } from "../src/db/connection";

// The failures below are expected; keep their log out of the test output.
let log: ReturnType<typeof spyOn>;
beforeEach(() => {
  log = spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => log.mockRestore());

test("health aprova banco migrado e acessível", async () => {
  const dir = await mkdtemp(join(tmpdir(), "echo-health-"));
  const database = await openDatabase(`file:${join(dir, "health.db")}`);
  try {
    await migrateDatabase(database.db);
    expect(await checkDatabase(database.db)).toBe(true);
  } finally {
    database.close();
    await rm(dir, { recursive: true, force: true });
  }
});

test("health reprova banco com cliente fechado", async () => {
  const dir = await mkdtemp(join(tmpdir(), "echo-health-"));
  const database = await openDatabase(`file:${join(dir, "closed.db")}`);
  database.close();
  try {
    expect(await checkDatabase(database.db)).toBe(false);
    expect(log).toHaveBeenCalledTimes(1);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("health reprova consulta que não termina no prazo", async () => {
  const hanging = {
    run: () => new Promise(() => {}),
  } as unknown as Database;
  const started = Date.now();
  expect(await checkDatabase(hanging, 50)).toBe(false);
  expect(Date.now() - started).toBeLessThan(1000);
});
