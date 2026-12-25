import type { TaskMoveInput } from "./board-input";

type Movable = { id: number; columnId: number; archiveBatch: string | null };

/**
 * The board's tasks as they will be after a move. `position` counts the active
 * tasks of the target column without the moved one, the same rule as the server.
 */
export function applyTaskMove<T extends Movable>(
  tasks: readonly T[],
  { taskId, columnId, position }: TaskMoveInput,
): T[] {
  const moved = tasks.find((task) => task.id === taskId);
  if (!moved) return [...tasks];
  const rest = tasks.filter((task) => task.id !== taskId);
  const neighbours = rest.filter(
    (task) => task.columnId === columnId && task.archiveBatch === null,
  );
  const next = neighbours[position];
  const at = next ? rest.indexOf(next) : rest.length;
  return [...rest.slice(0, at), { ...moved, columnId }, ...rest.slice(at)];
}

/** Where a task sits among the active tasks of its own column. */
export function activePosition<T extends Movable>(
  tasks: readonly T[],
  task: Pick<T, "id" | "columnId">,
) {
  return tasks
    .filter(
      (item) => item.columnId === task.columnId && item.archiveBatch === null,
    )
    .findIndex((item) => item.id === task.id);
}
