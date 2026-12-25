import { expect, test } from "bun:test";
import { safeDestination } from "../src/lib/safe-destination";

test("keeps the known pages, with their search and hash", () => {
  expect(safeDestination("/")).toBe("/");
  expect(safeDestination("/hours?from=2026-01-01#topo")).toBe(
    "/hours?from=2026-01-01#topo",
  );
});

test.each([
  undefined,
  42,
  "",
  "hours",
  "/unknown",
  "//evil.example/hours",
  "/\\evil.example/hours",
  // The URL parser rejects these two, which used to break the login page.
  "/\\",
  "///",
  "https://evil.example/hours",
])("sends %p to the board", (value) => {
  expect(safeDestination(value)).toBe("/");
});
