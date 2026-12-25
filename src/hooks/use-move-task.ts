import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import type { TaskMoveInput } from "../lib/board-input";
import { applyTaskMove } from "../lib/board-move";
import { boardQueryOptions } from "../queries/board";
import { moveTask } from "../server/functions/board";

const mutationKey = ["move-task"];

/** Moves a task on screen at once and puts it back if the server refuses. */
export function useMoveTask() {
  const client = useQueryClient();
  const move = useServerFn(moveTask);
  const { queryKey } = boardQueryOptions;
  return useMutation({
    mutationKey,
    mutationFn: (data: TaskMoveInput) => move({ data }),
    onMutate: async (input) => {
      await client.cancelQueries({ queryKey });
      const previous = client.getQueryData(queryKey);
      client.setQueryData(
        queryKey,
        (board) =>
          board && { ...board, tasks: applyTaskMove(board.tasks, input) },
      );
      return previous;
    },
    onError: (_error, _input, previous) =>
      client.setQueryData(queryKey, previous),
    onSettled: () => {
      // Refreshing before the last of several moves ends would undo it on screen.
      if (client.isMutating({ mutationKey }) === 1)
        return client.invalidateQueries({ queryKey });
    },
  });
}
