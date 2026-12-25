import { describe, expect, test } from "bun:test";
import { activePosition, applyTaskMove } from "../src/lib/board-move";

const task = (id: number, columnId: number, archiveBatch: string | null) => ({
  id,
  columnId,
  archiveBatch,
});
// Column 1 holds 1, 2, 3 with an archived task between them; column 2 holds 4.
const board = [
  task(1, 1, null),
  task(9, 1, "batch"),
  task(2, 1, null),
  task(3, 1, null),
  task(4, 2, null),
];
const active = (tasks: typeof board, columnId: number) =>
  tasks
    .filter((item) => item.columnId === columnId && item.archiveBatch === null)
    .map((item) => item.id);

describe("applyTaskMove", () => {
  test("moves down inside a column, counting the others only", () => {
    const moved = applyTaskMove(board, {
      taskId: 1,
      columnId: 1,
      position: 1,
    });
    expect(active(moved, 1)).toEqual([2, 1, 3]);
    expect(moved).toHaveLength(board.length);
  });

  test("moves to the start, the middle and the end of another column", () => {
    const to = (columnId: number, taskId: number, position: number) =>
      applyTaskMove(board, { taskId, columnId, position });
    expect(active(to(2, 1, 0), 2)).toEqual([1, 4]);
    expect(active(to(2, 1, 1), 2)).toEqual([4, 1]);
    expect(active(to(2, 1, 0), 1)).toEqual([2, 3]);
    expect(active(to(1, 4, 2), 1)).toEqual([1, 2, 4, 3]);
    expect(active(to(3, 4, 0), 3)).toEqual([4]);
  });

  test("leaves the original list and an unknown task alone", () => {
    const before = structuredClone(board);
    expect(
      applyTaskMove(board, { taskId: 77, columnId: 1, position: 0 }),
    ).toEqual(before);
    applyTaskMove(board, { taskId: 1, columnId: 2, position: 0 });
    expect(board).toEqual(before);
  });
});

test("activePosition ignores archived tasks", () => {
  expect(activePosition(board, board[2])).toBe(1);
  expect(activePosition(board, board[4])).toBe(0);
});
