import { useState, type RefObject } from "react";
import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useSelector } from "@tanstack/react-store";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "../ui/button";
import { EchoIcon } from "../ui/icons";
import { Input } from "../ui/input";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "../ui/dialog";
import { EntityDialog } from "../entity-dialog";
import { FormField, fieldErrorId } from "../form-field";
import { useListMotion } from "../../hooks/use-list-motion";
import { useUnsavedChanges } from "../../hooks/use-unsaved-changes";
import type { ColumnInput } from "../../lib/board-input";
import {
  boardQueryOptions,
  type BoardColumn,
  type Task,
} from "../../queries/board";
import {
  removeColumn,
  reorderColumns,
  saveColumn,
} from "../../server/functions/board";

function useRefreshBoard() {
  const client = useQueryClient();
  return () =>
    client.invalidateQueries({ queryKey: boardQueryOptions.queryKey });
}

export function ColumnCreateForm({
  onCancel,
  onSaved,
  returnFocus,
}: {
  onCancel: () => void;
  onSaved: () => void;
  returnFocus: RefObject<HTMLElement | null>;
}) {
  const save = useServerFn(saveColumn);
  const refresh = useRefreshBoard();
  const mutation = useMutation({
    mutationFn: (data: ColumnInput) => save({ data }),
    onSuccess: async () => {
      await refresh();
      onSaved();
    },
  });
  const form = useForm({
    defaultValues: { name: "" },
    onSubmit: ({ value }) => mutation.mutate(value),
  });
  const dirty = useSelector(form.store, (state) => !state.isDefaultValue);
  const draftRef = useUnsavedChanges(dirty);
  return (
    <EntityDialog
      returnFocus={returnFocus}
      title="Nova coluna"
      description="As colunas organizam as tarefas do quadro."
      dirty={dirty}
      pending={mutation.isPending}
      error={mutation.error}
      onCancel={onCancel}
      onSubmit={() => form.handleSubmit()}
      draftRef={draftRef}
    >
      <form.Field
        name="name"
        validators={{
          onSubmit: ({ value }) =>
            value.trim() ? undefined : "Informe o nome da coluna.",
        }}
      >
        {(field) => (
          <FormField
            label="Nome da coluna"
            id="board-column-name"
            required
            error={field.state.meta.errors.join(" ")}
          >
            <Input
              id="board-column-name"
              name="name"
              autoFocus
              required
              value={field.state.value}
              onChange={(event) => field.handleChange(event.target.value)}
              onBlur={field.handleBlur}
              aria-invalid={field.state.meta.errors.length > 0}
              aria-describedby={
                field.state.meta.errors.length
                  ? fieldErrorId("board-column-name")
                  : undefined
              }
            />
          </FormField>
        )}
      </form.Field>
    </EntityDialog>
  );
}

const count = (quantity: number, one: string, many: string) =>
  `${quantity} ${quantity === 1 ? one : many}`;

/** What keeps a column from being removed, or null when it is empty. */
function occupancy(tasks: Task[], columnId: number) {
  const inColumn = tasks.filter((task) => task.columnId === columnId);
  if (inColumn.length === 0) return null;
  const active = inColumn.filter((task) => task.archiveBatch === null).length;
  return active > 0
    ? {
        label: count(active, "tarefa", "tarefas"),
        reason: "Mova as tarefas antes de remover a coluna",
      }
    : {
        label: count(inColumn.length, "arquivada", "arquivadas"),
        reason: "Restaure e mova as tarefas arquivadas antes de remover",
      };
}

export function ColumnManagerDialog({
  columns,
  tasks,
  onCancel,
  onCreate,
  onNotice,
  returnFocus,
}: {
  columns: BoardColumn[];
  tasks: Task[];
  onCancel: () => void;
  onCreate: () => void;
  onNotice: (message: string) => void;
  returnFocus: RefObject<HTMLElement | null>;
}) {
  const refresh = useRefreshBoard();
  const rename = useServerFn(saveColumn);
  const remove = useServerFn(removeColumn);
  const reorder = useServerFn(reorderColumns);
  const list = useListMotion<HTMLUListElement>();
  // Only while dragging or saving. The columns themselves always come from the query.
  const [order, setOrder] = useState<number[] | null>(null);
  const [draggedId, setDraggedId] = useState<number | null>(null);
  const [drafts, setDrafts] = useState<Record<number, string>>({});

  const reorderMutation = useMutation({
    mutationFn: (ids: number[]) => reorder({ data: { columns: ids } }),
    onSuccess: async () => {
      await refresh();
      onNotice("Colunas reordenadas.");
    },
    onSettled: () => setOrder(null),
  });
  const renameMutation = useMutation({
    mutationFn: (data: { id: number; version: number; name: string }) =>
      rename({ data }),
    onSuccess: async (saved) => {
      await refresh();
      if (saved.id !== undefined) dropDraft(saved.id);
      onNotice("Coluna salva.");
    },
    // Someone else may have changed it: show the saved name beside the draft.
    onError: () => refresh(),
  });
  const removeMutation = useMutation({
    mutationFn: (id: number) => remove({ data: { id } }),
    onSuccess: async () => {
      await refresh();
      onNotice("Coluna removida.");
    },
  });
  const mutations = [reorderMutation, renameMutation, removeMutation];
  const busy = mutations.some((mutation) => mutation.isPending);
  const error = mutations.find((mutation) => mutation.error)?.error;

  const ordered = order
    ? order.flatMap((id) => columns.find((column) => column.id === id) ?? [])
    : columns;
  const ids = ordered.map((column) => column.id);

  function dropDraft(id: number) {
    setDrafts(({ [id]: _dropped, ...others }) => others);
  }

  function clearErrors() {
    for (const mutation of mutations) if (mutation.isError) mutation.reset();
  }

  function moved(id: number, to: number) {
    const others = ids.filter((item) => item !== id);
    return [...others.slice(0, to), id, ...others.slice(to)];
  }

  function saveOrder(next: number[]) {
    clearErrors();
    setOrder(next);
    reorderMutation.mutate(next);
  }

  function commitRename(column: BoardColumn) {
    const name = drafts[column.id]?.trim();
    if (name === undefined || busy) return;
    if (!name || name === column.name) return dropDraft(column.id);
    clearErrors();
    renameMutation.mutate({ id: column.id, version: column.version, name });
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
    >
      <DialogContent className="column-manager-dialog" finalFocus={returnFocus}>
        <DialogTitle>Gerenciar colunas</DialogTitle>
        <DialogDescription>
          Renomeie, reordene ou remova colunas vazias.
        </DialogDescription>
        <ul
          ref={list}
          className="column-manager-list"
          aria-label="Colunas do quadro"
          onDragOver={(event) => {
            if (draggedId === null) return;
            event.preventDefault();
            // Rows share one height, so the row under the pointer is the slot.
            const top = event.currentTarget.getBoundingClientRect().top;
            const over = Array.from(
              event.currentTarget.querySelectorAll<HTMLElement>(
                "[data-motion-id]",
              ),
            ).filter((row) => event.clientY >= top + row.offsetTop);
            const to = Math.max(0, over.length - 1);
            if (ids[to] !== draggedId) setOrder(moved(draggedId, to));
          }}
          onDrop={(event) => event.preventDefault()}
        >
          {ordered.map((column, index) => {
            const occupied = occupancy(tasks, column.id);
            return (
              <li
                key={column.id}
                className="column-manager-row"
                data-motion-id={column.id}
                data-dragging={draggedId === column.id || undefined}
                draggable={ordered.length > 1 && !busy}
                onDragStart={(event) => {
                  event.dataTransfer.effectAllowed = "move";
                  setDraggedId(column.id);
                }}
                onDragEnd={() => {
                  setDraggedId(null);
                  if (!order) return;
                  if (order.every((id, at) => id === columns[at]?.id))
                    setOrder(null);
                  else saveOrder(order);
                }}
              >
                <button
                  type="button"
                  className="column-manager-grip"
                  aria-label={`Reordenar coluna ${column.name}`}
                  aria-describedby="column-manager-drag-hint"
                  disabled={ordered.length < 2}
                  onKeyDown={(event) => {
                    if (event.key !== "ArrowUp" && event.key !== "ArrowDown")
                      return;
                    event.preventDefault();
                    const to = index + (event.key === "ArrowUp" ? -1 : 1);
                    // Stays focusable while saving, so the arrows can repeat.
                    if (!busy && to >= 0 && to < ids.length)
                      saveOrder(moved(column.id, to));
                  }}
                >
                  <EchoIcon name="drag-handle" size={20} />
                </button>
                <Input
                  className="column-manager-name"
                  aria-label={`Nome da coluna ${column.name}`}
                  readOnly={busy}
                  value={drafts[column.id] ?? column.name}
                  onChange={(event) =>
                    setDrafts((current) => ({
                      ...current,
                      [column.id]: event.target.value,
                    }))
                  }
                  onKeyDown={(event) => {
                    if (event.key === "Enter") commitRename(column);
                  }}
                  onBlur={() => commitRename(column)}
                />
                <span className="column-manager-count">
                  {occupied?.label ?? "Vazia"}
                </span>
                <button
                  type="button"
                  className="column-manager-action"
                  aria-label={`Remover coluna ${column.name}`}
                  title={occupied?.reason ?? `Remover coluna ${column.name}`}
                  disabled={Boolean(occupied) || busy}
                  onClick={() => {
                    clearErrors();
                    removeMutation.mutate(column.id);
                  }}
                >
                  <EchoIcon name="trash" size={22} />
                </button>
              </li>
            );
          })}
        </ul>
        <p className="field-hint" id="column-manager-drag-hint">
          Arraste para reordenar. Pelo teclado, use as setas no indicador.
        </p>
        {error && (
          <p className="form-error" role="alert">
            {error.message ||
              "Não foi possível salvar. Confira sua conexão e tente novamente."}
          </p>
        )}
        <div className="form-actions column-manager-footer">
          <Button variant="outline" onClick={onCreate}>
            Nova coluna
          </Button>
          <Button variant="ghost" onClick={onCancel}>
            Fechar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
