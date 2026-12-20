import { useRef, useState, type DragEvent } from "react";
import { toast } from "sonner";
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArchiveDialog, type ArchiveTarget } from "../archive/archive-dialog";
import { ArchiveFilter } from "../archive/archive-filter";
import { DeleteTaskDialog } from "./delete-task-dialog";
import { Button } from "../ui/button";
import { EchoIcon } from "../ui/icons";
import { EmptyState } from "../ui/empty-state";
import {
  boardQueryOptions,
  type BoardColumn,
  type Task,
} from "../../queries/board";
import { moveTask } from "../../server/functions/board";
import {
  ColumnCreateForm,
  ColumnManagerDialog,
  TaskDetailsDialog,
  TaskForm,
  TaskMoveDialog,
} from "./board-dialogs";

import { useTimerControl } from "../../hooks/use-timer-control";
import { useSegmentedIndicator } from "../../hooks/use-segmented-indicator";
import { duration } from "../../lib/timer-input";

type Editor =
  | { kind: "column-create" }
  | { kind: "columns" }
  | { kind: "task-create"; columnId: number }
  | { kind: "task-details"; task: Task }
  | { kind: "task-edit"; task: Task }
  | { kind: "task-move"; task: Task };

export function BoardPage() {
  const switcherIndicator = useSegmentedIndicator<HTMLDivElement>();
  const timer = useTimerControl();
  const { data } = useSuspenseQuery(boardQueryOptions);
  const queryClient = useQueryClient();
  const returnFocus = useRef<HTMLElement | null>(null);
  const boardHeading = useRef<HTMLHeadingElement | null>(null);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<ArchiveTarget | null>(
    null,
  );
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [notice, setNotice] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [dropTarget, setDropTarget] = useState<{
    columnId: number;
    index: number;
  } | null>(null);
  const draggedTask = useRef<Task | null>(null);
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [moveError, setMoveError] = useState<{
    taskId: number;
    columnId: number;
    position: number;
  } | null>(null);
  const move = useServerFn(moveTask);
  const moveMutation = useMutation({
    mutationFn: (data: {
      taskId: number;
      columnId: number;
      position: number;
    }) => move({ data }),
    onMutate: async () => {
      draggedTask.current = null;
      setDropTarget(null);
      setDraggingId(null);
      setMoveError(null);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: boardQueryOptions.queryKey,
      });
      announce("Tarefa movida.");
    },
    onError: (_error, variables) => {
      draggedTask.current = null;
      setMoveError(variables);
      setNotice("Não foi possível mover a tarefa. Tente novamente.");
    },
  });

  const taskSeconds = new Map<number, number>();
  for (const record of timer.query.data?.records ?? []) {
    if (record.taskId === null) continue;
    const end = record.endedAt ?? timer.query.data!.serverNow;
    taskSeconds.set(
      record.taskId,
      (taskSeconds.get(record.taskId) ?? 0) + end - record.startedAt,
    );
  }
  const columns = data.columns;
  const projects = data.projects.filter(
    (project) => project.archiveBatch === null,
  );
  const projectNames = new Map(
    data.projects.map((item) => [item.id, item.name]),
  );
  const tasksByColumn = new Map<number, Task[]>();
  const visibleTasks = data.tasks.filter(
    (task) => (task.archiveBatch !== null) === showArchived,
  );
  for (const task of visibleTasks) {
    const list = tasksByColumn.get(task.columnId) ?? [];
    list.push(task);
    tasksByColumn.set(task.columnId, list);
  }
  const activeMobileIndex = Math.max(
    0,
    Math.min(activeIndex, columns.length - 1),
  );

  function dropTaskOnColumn(column: BoardColumn) {
    const target = dropTarget;
    setDropTarget(null);
    const task = draggedTask.current;
    draggedTask.current = null;
    if (!target || !task) return;
    void moveMutation.mutateAsync({
      taskId: task.id,
      columnId: column.id,
      position: target.index,
    });
  }

  function handleColumnDragOver(
    column: BoardColumn,
    event: DragEvent<HTMLElement>,
  ) {
    if (!draggedTask.current) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    const cards = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>("[data-task-card]"),
    );
    let at = cards.length;
    for (let i = 0; i < cards.length; i += 1) {
      const rect = cards[i].getBoundingClientRect();
      if (event.clientY < rect.top + rect.height / 2) {
        at = i;
        break;
      }
    }
    setDropTarget({ columnId: column.id, index: at });
  }

  function announce(message: string) {
    setNotice(message);
    toast.success(message);
  }

  function saved(message: string) {
    setEditor(null);
    announce(message);
  }

  function openTaskCreate(columnId: number, trigger: HTMLElement) {
    returnFocus.current = trigger;
    setEditor({ kind: "task-create", columnId });
  }

  const activeTaskId = timer.query.data?.active?.taskId ?? null;
  const timerBusy =
    !timer.query.data || timer.query.isError || timer.mutation.isPending;
  const archivedCount = data.tasks.filter(
    (task) => task.archiveBatch !== null,
  ).length;

  const newColumnButton = (
    <Button
      variant="outline"
      className="board-new-column"
      onClick={(event) => {
        returnFocus.current = event.currentTarget;
        setEditor({ kind: "column-create" });
      }}
    >
      Nova coluna
    </Button>
  );

  return (
    <section className="board-page">
      <header className="page-header board-header">
        <h1 ref={boardHeading}>Quadro</h1>
        {columns.length > 0 && (
          <div className="page-actions">
            <ArchiveFilter
              label="Filtrar tarefas"
              activeLabel="Ativas"
              archivedLabel="Arquivadas"
              archived={showArchived}
              onChange={setShowArchived}
            />
            <Button
              variant="outline"
              size="icon"
              className="mobile-only"
              aria-label="Gerenciar colunas"
              onClick={(event) => {
                returnFocus.current = event.currentTarget;
                setEditor({ kind: "columns" });
              }}
            >
              <EchoIcon name="board" size={22} />
            </Button>
            <Button
              variant="outline"
              className="desktop-only"
              onClick={(event) => {
                returnFocus.current = event.currentTarget;
                setEditor({ kind: "columns" });
              }}
            >
              Gerenciar colunas
            </Button>
            {!showArchived && (
              <span className="desktop-only">{newColumnButton}</span>
            )}
            {!showArchived && (
              <Button
                onClick={(event) =>
                  openTaskCreate(
                    columns[activeMobileIndex]?.id ?? columns[0].id,
                    event.currentTarget,
                  )
                }
              >
                <span className="desktop-only">Nova tarefa</span>
                <span className="mobile-only">Nova</span>
              </Button>
            )}
          </div>
        )}
      </header>
      <p className="visually-hidden" role="status">
        {notice}
      </p>
      {columns.length === 0 ? (
        <div className="board-first-use">
          <div className="card">
            <EmptyState
              icon="board"
              title="Nenhuma coluna no quadro"
              description="Crie uma coluna para adicionar a primeira tarefa. Sugestão: A fazer, Fazendo e Feito."
              actions={
                <Button
                  onClick={(event) => {
                    returnFocus.current = event.currentTarget;
                    setEditor({ kind: "column-create" });
                  }}
                >
                  Nova coluna
                </Button>
              }
            />
          </div>
        </div>
      ) : showArchived && archivedCount === 0 ? (
        <EmptyState
          icon="board"
          title="Nenhuma tarefa arquivada"
          description="Tarefas arquivadas aparecem aqui e podem ser restauradas."
        />
      ) : (
        <>
          <div
            ref={switcherIndicator}
            className="segmented segmented-block segmented-large board-switcher"
            role="group"
            aria-label="Coluna visível no celular"
          >
            {columns.map((column, index) => (
              <button
                key={column.id}
                type="button"
                aria-pressed={index === activeMobileIndex}
                onClick={() => setActiveIndex(index)}
              >
                <span className="board-switcher-name">{column.name}</span>
                <span className="board-switcher-count">
                  {(tasksByColumn.get(column.id) ?? []).length}
                </span>
              </button>
            ))}
          </div>
          <div className="board-scroller">
            <ul className="board-columns" aria-label="Colunas do quadro">
              {columns.map((column, index) => {
                const tasks = tasksByColumn.get(column.id) ?? [];
                const dropping = dropTarget?.columnId === column.id;
                return (
                  <li
                    key={column.id}
                    className={[
                      "board-column",
                      index === activeMobileIndex ? "is-active" : "",
                      dropping ? "is-drop-target" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    onDragOver={(event) => handleColumnDragOver(column, event)}
                    onDragLeave={(event) => {
                      if (
                        dropping &&
                        !event.currentTarget.contains(
                          event.relatedTarget as Node,
                        )
                      )
                        setDropTarget(null);
                    }}
                    onDrop={(event) => {
                      event.preventDefault();
                      void dropTaskOnColumn(column);
                    }}
                  >
                    <header className="board-column-header">
                      <h2>{column.name}</h2>
                      <span className="board-column-count">{tasks.length}</span>
                    </header>
                    <ul
                      className="board-task-list"
                      aria-label={`Tarefas em ${column.name}`}
                    >
                      {tasks.length === 0 && !dropping && (
                        <li className="board-column-empty">Sem tarefas.</li>
                      )}
                      {tasks.map((task, taskIndex) => {
                        const running = activeTaskId === task.id;
                        const archived = task.archiveBatch !== null;
                        const failed = moveError?.taskId === task.id;
                        const project =
                          task.projectId != null
                            ? (projectNames.get(task.projectId) ?? null)
                            : null;
                        return [
                          dropping && dropTarget.index === taskIndex && (
                            <li
                              key={`drop-${task.id}`}
                              className="board-drop-spot"
                              aria-hidden="true"
                            />
                          ),
                          <li
                            key={task.id}
                            className="board-card-wrap"
                            data-task-card
                            data-running={running}
                            data-archived={archived || undefined}
                            data-dragging={draggingId === task.id || undefined}
                            data-failed={failed || undefined}
                            draggable={!showArchived}
                            onDragStart={(event) => {
                              draggedTask.current = task;
                              setDraggingId(task.id);
                              setMoveError(null);
                              event.dataTransfer.effectAllowed = "move";
                              event.dataTransfer.setData(
                                "text/plain",
                                String(task.id),
                              );
                            }}
                            onDragEnd={() => {
                              draggedTask.current = null;
                              setDraggingId(null);
                              setDropTarget(null);
                            }}
                          >
                            <button
                              type="button"
                              className="board-card"
                              aria-label={task.title}
                              onClick={(event) => {
                                returnFocus.current = event.currentTarget;
                                setEditor({ kind: "task-details", task });
                              }}
                            >
                              <span className="board-card-top">
                                <span className="board-card-title">
                                  {task.title}
                                </span>
                                {!showArchived && (
                                  <EchoIcon
                                    name="drag-handle"
                                    size={16}
                                    className="board-card-grip"
                                  />
                                )}
                              </span>
                              {task.description && (
                                <span className="board-card-description">
                                  {task.description}
                                </span>
                              )}
                            </button>
                            <div className="board-card-meta">
                              {running && (
                                <span
                                  className="timer-dot board-card-dot"
                                  aria-hidden="true"
                                />
                              )}
                              <span
                                className="board-card-project"
                                data-empty={!project || undefined}
                              >
                                {archived
                                  ? `${project ?? "Sem projeto"} · arquivada`
                                  : (project ?? "Sem projeto")}
                              </span>
                              <span
                                className="board-card-time"
                                aria-label={`Horas de ${task.title}`}
                              >
                                {duration(taskSeconds.get(task.id) ?? 0)}
                              </span>
                              {archived ? (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={(event) => {
                                    returnFocus.current = event.currentTarget;
                                    setArchiveTarget({
                                      kind: "task",
                                      id: task.id,
                                      version: task.version,
                                      name: task.title,
                                      action: "restore",
                                    });
                                  }}
                                >
                                  Restaurar
                                </Button>
                              ) : (
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  className="board-card-timer-action"
                                  title={running ? "Parar" : "Iniciar"}
                                  aria-label={`${running ? "Parar" : "Iniciar"} ${task.title}`}
                                  disabled={timerBusy}
                                  onClick={() =>
                                    timer.mutation.mutate(
                                      running
                                        ? { action: "stop" }
                                        : { action: "start", taskId: task.id },
                                    )
                                  }
                                >
                                  <EchoIcon
                                    name={running ? "stop" : "play"}
                                    size={18}
                                  />
                                </Button>
                              )}
                            </div>
                            {failed && (
                              <div className="board-card-error" role="alert">
                                <p>Não foi possível mover a tarefa.</p>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  disabled={moveMutation.isPending}
                                  onClick={() =>
                                    void moveMutation.mutateAsync(moveError)
                                  }
                                >
                                  Tentar de novo
                                </Button>
                              </div>
                            )}
                          </li>,
                        ];
                      })}
                      {dropping && dropTarget.index >= tasks.length && (
                        <li className="board-drop-spot" aria-hidden="true" />
                      )}
                    </ul>
                    {!showArchived && (
                      <button
                        type="button"
                        className="board-column-add"
                        onClick={(event) =>
                          openTaskCreate(column.id, event.currentTarget)
                        }
                      >
                        + Adicionar tarefa
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
          {!showArchived && (
            <div className="mobile-only board-mobile-new-column">
              {newColumnButton}
            </div>
          )}
        </>
      )}
      {editor?.kind === "column-create" && (
        <ColumnCreateForm
          returnFocus={returnFocus}
          onCancel={() => setEditor(null)}
          onSaved={() => saved("Coluna salva.")}
        />
      )}
      {editor?.kind === "columns" && (
        <ColumnManagerDialog
          returnFocus={returnFocus}
          columns={columns}
          occupiedCounts={
            new Map(
              columns.map((column) => [
                column.id,
                data.tasks.filter((task) => task.columnId === column.id).length,
              ]),
            )
          }
          onCancel={() => setEditor(null)}
          onNotice={announce}
        />
      )}
      {editor?.kind === "task-create" && (
        <TaskForm
          returnFocus={returnFocus}
          columns={columns}
          projects={projects}
          columnId={editor.columnId}
          onCancel={() => setEditor(null)}
          onSaved={() => saved("Tarefa salva.")}
        />
      )}
      {editor?.kind === "task-details" && (
        <TaskDetailsDialog
          returnFocus={returnFocus}
          task={editor.task}
          columnName={
            columns.find((column) => column.id === editor.task.columnId)
              ?.name ?? "—"
          }
          projectName={
            editor.task.projectId != null
              ? (projectNames.get(editor.task.projectId) ?? "Sem projeto")
              : "Sem projeto"
          }
          seconds={taskSeconds.get(editor.task.id) ?? 0}
          running={activeTaskId === editor.task.id}
          timerBusy={timerBusy}
          onTimer={() => {
            timer.mutation.mutate(
              activeTaskId === editor.task.id
                ? { action: "stop" }
                : { action: "start", taskId: editor.task.id },
            );
            setEditor(null);
          }}
          onCancel={() => setEditor(null)}
          onEdit={() => setEditor({ kind: "task-edit", task: editor.task })}
          onMove={() => setEditor({ kind: "task-move", task: editor.task })}
          onArchive={() => {
            setArchiveTarget({
              kind: "task",
              id: editor.task.id,
              version: editor.task.version,
              name: editor.task.title,
              action: editor.task.archiveBatch === null ? "archive" : "restore",
            });
            setEditor(null);
          }}
          onDelete={() => {
            returnFocus.current = boardHeading.current;
            setDeleteTarget(editor.task);
            setEditor(null);
          }}
        />
      )}
      {editor?.kind === "task-edit" && (
        <TaskForm
          returnFocus={returnFocus}
          columns={columns}
          projects={projects}
          task={editor.task}
          onCancel={() => setEditor(null)}
          onSaved={() => saved("Tarefa salva.")}
        />
      )}
      {editor?.kind === "task-move" && (
        <TaskMoveDialog
          returnFocus={returnFocus}
          task={editor.task}
          columns={columns}
          tasks={visibleTasks}
          onCancel={() => setEditor(null)}
          onSaved={() => saved("Tarefa movida.")}
        />
      )}
      {archiveTarget && (
        <ArchiveDialog
          target={archiveTarget}
          returnFocus={returnFocus}
          onClose={() => setArchiveTarget(null)}
        />
      )}
      {deleteTarget && (
        <DeleteTaskDialog
          task={deleteTarget}
          returnFocus={returnFocus}
          onClose={() => setDeleteTarget(null)}
        />
      )}
    </section>
  );
}
