import { useState, type ReactNode, type RefObject } from "react";
import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useSelector } from "@tanstack/react-store";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Select } from "../ui/select";
import { Textarea } from "../ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "../ui/dialog";
import { EntityDialog } from "../entity-dialog";
import { FormField, fieldErrorId } from "../form-field";
import { useMoveTask } from "../../hooks/use-move-task";
import { useUnsavedChanges } from "../../hooks/use-unsaved-changes";
import type { TaskInput } from "../../lib/board-input";
import {
  boardQueryOptions,
  type BoardColumn,
  type BoardProject,
  type Task,
} from "../../queries/board";
import { saveTask } from "../../server/functions/board";

type Callbacks = {
  onCancel: () => void;
  onSaved: () => void;
  returnFocus: RefObject<HTMLElement | null>;
};

export function TaskDetailsDialog({
  task,
  columnName,
  projectName,
  time,
  running,
  timerBusy,
  onTimer,
  onCancel,
  onEdit,
  onMove,
  onArchive,
  onDelete,
  returnFocus,
}: {
  onCancel: () => void;
  returnFocus: RefObject<HTMLElement | null>;
  task: Task;
  columnName: string;
  projectName: string;
  time: ReactNode;
  running: boolean;
  timerBusy: boolean;
  onTimer: () => void;
  onEdit: () => void;
  onMove: () => void;
  onArchive: () => void;
  onDelete: () => void;
}) {
  const archived = task.archiveBatch !== null;
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
    >
      <DialogContent className="task-details-dialog" finalFocus={returnFocus}>
        <div className="task-details-head">
          <DialogTitle>{task.title}</DialogTitle>
          <Button
            variant="ghost"
            size="icon"
            className="dialog-close"
            aria-label="Fechar"
            onClick={onCancel}
          >
            <span aria-hidden="true">×</span>
          </Button>
        </div>
        <DialogDescription className="visually-hidden">
          Detalhes da tarefa
        </DialogDescription>
        <dl className="task-detail-meta">
          <div>
            <dt>Coluna</dt>
            <dd>{columnName}</dd>
          </div>
          <div>
            <dt>Projeto</dt>
            <dd>{projectName}</dd>
          </div>
          <div>
            <dt>Tempo</dt>
            <dd className="tabular">{time}</dd>
          </div>
        </dl>
        <section className="task-detail-description">
          <h3>Descrição</h3>
          <p data-empty={!task.description?.trim() || undefined}>
            {task.description?.trim() || "Sem descrição cadastrada."}
          </p>
        </section>
        {!archived && (
          <Button
            className="button-block"
            disabled={timerBusy}
            onClick={onTimer}
          >
            {running ? "Parar cronômetro" : "Iniciar cronômetro"}
          </Button>
        )}
        <div className="task-details-actions">
          {!archived && (
            <>
              <Button variant="outline" onClick={onEdit}>
                Editar tarefa
              </Button>
              <Button variant="outline" onClick={onMove}>
                Mover
              </Button>
            </>
          )}
          <Button variant="outline" onClick={onArchive}>
            {archived ? "Restaurar tarefa" : "Arquivar tarefa"}
          </Button>
          {!archived && (
            <Button variant="destructive" onClick={onDelete}>
              Excluir tarefa
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

const NO_PROJECT = "__sem-projeto";

const taskValues = (task?: Task) => ({
  title: task?.title ?? "",
  description: task?.description ?? "",
  projectId: task?.projectId != null ? String(task.projectId) : NO_PROJECT,
});

export function TaskForm({
  task,
  columnId,
  columns,
  projects,
  onCancel,
  onSaved,
  returnFocus,
}: Callbacks & {
  task?: Task;
  columnId?: number;
  columns: BoardColumn[];
  projects: BoardProject[];
}) {
  const queryClient = useQueryClient();
  const save = useServerFn(saveTask);
  const [version, setVersion] = useState(task?.version);
  const targetColumnId = task?.columnId ?? columnId ?? columns[0]?.id ?? 0;
  const mutation = useMutation({
    mutationFn: (data: TaskInput) => save({ data }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: boardQueryOptions.queryKey,
      });
      onSaved();
    },
  });
  const form = useForm({
    defaultValues: taskValues(task),
    onSubmit: ({ value }) =>
      mutation.mutate({
        ...value,
        id: task?.id,
        version,
        projectId:
          value.projectId === NO_PROJECT ? null : Number(value.projectId),
        columnId: targetColumnId,
      }),
  });
  const dirty = useSelector(form.store, (state) => !state.isDefaultValue);
  const draftRef = useUnsavedChanges(dirty);
  return (
    <EntityDialog
      returnFocus={returnFocus}
      onRefresh={async () => {
        const fresh = await queryClient.fetchQuery({
          ...boardQueryOptions,
          staleTime: 0,
        });
        const current = fresh.tasks.find((item) => item.id === task?.id);
        if (!current) throw new Error("Tarefa não encontrada.");
        const values = taskValues(current);
        for (const name of ["title", "description", "projectId"] as const) {
          if (!form.getFieldMeta(name)?.isDirty)
            form.setFieldValue(name, values[name]);
        }
        setVersion(current.version);
        mutation.reset();
      }}
      title={task ? "Editar tarefa" : "Nova tarefa"}
      description="O título é obrigatório. A descrição e o Projeto são opcionais."
      dirty={dirty}
      pending={mutation.isPending}
      error={mutation.error}
      onCancel={onCancel}
      onSubmit={() => form.handleSubmit()}
      draftRef={draftRef}
    >
      <form.Field
        name="title"
        validators={{
          onSubmit: ({ value }) =>
            value.trim() ? undefined : "Informe o título da tarefa.",
        }}
      >
        {(field) => (
          <FormField
            label="Título"
            id="board-task-title"
            required
            error={field.state.meta.errors.join(" ")}
          >
            <Input
              id="board-task-title"
              name="title"
              autoFocus
              required
              value={field.state.value}
              onChange={(event) => field.handleChange(event.target.value)}
              onBlur={field.handleBlur}
              aria-invalid={field.state.meta.errors.length > 0}
              aria-describedby={
                field.state.meta.errors.length
                  ? fieldErrorId("board-task-title")
                  : undefined
              }
            />
          </FormField>
        )}
      </form.Field>
      <form.Field name="description">
        {(field) => (
          <FormField label="Descrição" id="board-task-description">
            <Textarea
              id="board-task-description"
              name="description"
              rows={3}
              value={field.state.value}
              onChange={(event) => field.handleChange(event.target.value)}
              onBlur={field.handleBlur}
            />
          </FormField>
        )}
      </form.Field>
      <form.Field name="projectId">
        {(field) => (
          <FormField label="Projeto" id="board-task-project">
            <Select
              id="board-task-project"
              name="projectId"
              value={field.state.value}
              options={[
                { value: NO_PROJECT, label: "Sem projeto" },
                ...projects.map((project) => ({
                  value: String(project.id),
                  label: project.name,
                })),
              ]}
              onValueChange={field.handleChange}
            />
          </FormField>
        )}
      </form.Field>
      {task && (
        <p className="field-hint">
          Coluna atual:{" "}
          <strong>
            {columns.find((column) => column.id === targetColumnId)?.name ??
              "—"}
          </strong>
          . Para mudar a coluna, escolha “Mover” nos detalhes da tarefa.
        </p>
      )}
    </EntityDialog>
  );
}

export function TaskMoveDialog({
  task,
  columns,
  tasks,
  onCancel,
  onSaved,
  returnFocus,
}: Callbacks & {
  task: Task;
  columns: BoardColumn[];
  tasks: Task[];
}) {
  const [columnId, setColumnId] = useState(task.columnId);
  const [position, setPosition] = useState(0);
  const mutation = useMoveTask();
  const candidates = tasks.filter(
    (item) => item.columnId === columnId && item.id !== task.id,
  );
  const positionOptions = [
    { value: "0", label: "Primeira" },
    ...candidates.map((candidate, index) => ({
      value: String(index + 1),
      label: `Depois de ${candidate.title}`,
    })),
  ];
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
    >
      <DialogContent finalFocus={returnFocus}>
        <DialogTitle>Mover tarefa</DialogTitle>
        <DialogDescription>
          Escolha a coluna e a posição da tarefa “{task.title}”.
        </DialogDescription>
        <form
          className="dialog-form"
          noValidate
          aria-label="Mover tarefa"
          onSubmit={(event) => {
            event.preventDefault();
            mutation.mutate(
              { taskId: task.id, columnId, position },
              { onSuccess: onSaved },
            );
          }}
        >
          <fieldset className="dialog-fields" disabled={mutation.isPending}>
            <FormField label="Coluna" id="board-move-column">
              <Select
                id="board-move-column"
                value={String(columnId)}
                options={columns.map((column) => ({
                  value: String(column.id),
                  label: column.name,
                }))}
                onValueChange={(value) => {
                  setColumnId(Number(value));
                  setPosition(0);
                }}
              />
            </FormField>
            <FormField label="Posição" id="board-move-position">
              <Select
                id="board-move-position"
                value={String(position)}
                options={positionOptions}
                onValueChange={(value) => setPosition(Number(value))}
              />
            </FormField>
          </fieldset>
          {mutation.error && (
            <p className="form-error" role="alert">
              {mutation.error.message ||
                "Não foi possível mover. Confira sua conexão e tente novamente."}
            </p>
          )}
          <div className="form-actions">
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Movendo…" : "Mover"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={mutation.isPending}
              onClick={onCancel}
            >
              Cancelar
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
