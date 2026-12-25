import { useRef, useState, type DragEvent } from "react";
import { toast } from "sonner";
import { useSuspenseQuery } from "@tanstack/react-query";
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
import type { TaskMoveInput } from "../../lib/board-input";
import { activePosition } from "../../lib/board-move";
import { ColumnCreateForm, ColumnManagerDialog } from "./column-dialogs";
import { TaskDetailsDialog, TaskForm, TaskMoveDialog } from "./task-dialogs";
import { insertionIndex, useListMotion } from "../../hooks/use-list-motion";
import { useMoveTask } from "../../hooks/use-move-task";
import { useTimerControl } from "../../hooks/use-timer-control";
import { useSegmentedIndicator } from "../../hooks/use-segmented-indicator";
import { LiveDuration } from "../timer/live-duration";

type Editor =
  | { kind: "column-create" }
  | { kind: "columns" }
  | { kind: "task-create"; columnId: number }
  | { kind: "task-details"; taskId: number }
  | { kind: "task-edit"; task: Task }
  | { kind: "task-move"; task: Task };

export function BoardPage() {
  const switcherIndicator = useSegmentedIndicator<HTMLDivElement>();
  const timer = useTimerControl();
  const { data } = useSuspenseQuery(boardQueryOptions);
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
  const [dragged, setDragged] = useState<Task | null>(null);
  const [failedMove, setFailedMove] = useState<TaskMoveInput | null>(null);
  const cards = useListMotion<HTMLUListElement>();
  const moveMutation = useMoveTask();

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

  function moveCard(input: TaskMoveInput) {
    setFailedMove(null);
    moveMutation.mutate(input, {
      onSuccess: () => announce("Tarefa movida."),
      onError: () => {
        setFailedMove(input);
        setNotice("Não foi possível mover a tarefa. Tente novamente.");
      },
    });
  }

  function endDrag() {
    setDragged(null);
    setDropTarget(null);
  }

  function handleDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    if (dragged && dropTarget)
      moveCard({
        taskId: dragged.id,
        columnId: dropTarget.columnId,
        position: dropTarget.index,
      });
    endDrag();
  }

  function handleColumnDragOver(
    column: BoardColumn,
    event: DragEvent<HTMLElement>,
  ) {
    if (!dragged) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    // The dragged card leaves its place, so it does not count as a neighbour.
    const index = insertionIndex(
      Array.from(
        event.currentTarget.querySelectorAll<HTMLElement>(
          "[data-task-card]:not([data-dragging])",
        ),
      ),
      event.clientY,
    );
    const unchanged =
      dragged.columnId === column.id &&
      activePosition(data.tasks, dragged) === index;
    setDropTarget((current) => {
      if (unchanged) return null;
      return current?.columnId === column.id && current.index === index
        ? current
        : { columnId: column.id, index };
    });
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

  const detailsTask =
    editor?.kind === "task-details"
      ? data.tasks.find((task) => task.id === editor.taskId)
      : undefined;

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
            <ul
              ref={cards}
              className="board-columns"
              aria-label="Colunas do quadro"
            >
              {columns.map((column, index) => {
                const tasks = tasksByColumn.get(column.id) ?? [];
                const dropping = dropTarget?.columnId === column.id;
                // Drop positions skip the dragged card, so count the others.
                const neighbours = tasks.filter(
                  (task) => task.id !== dragged?.id,
                );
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
                    onDrop={handleDrop}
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
                      {tasks.map((task) => {
                        const running = activeTaskId === task.id;
                        const archived = task.archiveBatch !== null;
                        const failed = failedMove?.taskId === task.id;
                        const project =
                          task.projectId != null
                            ? (projectNames.get(task.projectId) ?? null)
                            : null;
                        return [
                          dropping && neighbours[dropTarget.index] === task && (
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
                            data-motion-id={task.id}
                            data-running={running}
                            data-archived={archived || undefined}
                            data-dragging={dragged?.id === task.id || undefined}
                            data-failed={failed || undefined}
                            draggable={!showArchived}
                            onDragStart={(event) => {
                              setDragged(task);
                              setFailedMove(null);
                              event.dataTransfer.effectAllowed = "move";
                              event.dataTransfer.setData(
                                "text/plain",
                                String(task.id),
                              );
                            }}
                            onDragEnd={endDrag}
                          >
                            <button
                              type="button"
                              className="board-card"
                              aria-label={task.title}
                              onClick={(event) => {
                                returnFocus.current = event.currentTarget;
                                setEditor({
                                  kind: "task-details",
                                  taskId: task.id,
                                });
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
                                <LiveDuration
                                  key={timer.query.dataUpdatedAt}
                                  seconds={taskSeconds.get(task.id) ?? 0}
                                  running={running}
                                />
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
                                  onClick={() => moveCard(failedMove)}
                                >
                                  Tentar de novo
                                </Button>
                              </div>
                            )}
                          </li>,
                        ];
                      })}
                      {dropping && dropTarget.index >= neighbours.length && (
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
          tasks={data.tasks}
          onCancel={() => setEditor(null)}
          onCreate={() => setEditor({ kind: "column-create" })}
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
      {detailsTask && (
        <TaskDetailsDialog
          returnFocus={returnFocus}
          task={detailsTask}
          columnName={
            columns.find((column) => column.id === detailsTask.columnId)
              ?.name ?? "—"
          }
          projectName={
            detailsTask.projectId != null
              ? (projectNames.get(detailsTask.projectId) ?? "Sem projeto")
              : "Sem projeto"
          }
          time={
            <LiveDuration
              key={timer.query.dataUpdatedAt}
              seconds={taskSeconds.get(detailsTask.id) ?? 0}
              running={activeTaskId === detailsTask.id}
            />
          }
          running={activeTaskId === detailsTask.id}
          timerBusy={timerBusy}
          onTimer={() => {
            timer.mutation.mutate(
              activeTaskId === detailsTask.id
                ? { action: "stop" }
                : { action: "start", taskId: detailsTask.id },
            );
            setEditor(null);
          }}
          onCancel={() => setEditor(null)}
          onEdit={() => setEditor({ kind: "task-edit", task: detailsTask })}
          onMove={() => setEditor({ kind: "task-move", task: detailsTask })}
          onArchive={() => {
            setArchiveTarget({
              kind: "task",
              id: detailsTask.id,
              version: detailsTask.version,
              name: detailsTask.title,
              action: detailsTask.archiveBatch === null ? "archive" : "restore",
            });
            setEditor(null);
          }}
          onDelete={() => {
            returnFocus.current = boardHeading.current;
            setDeleteTarget(detailsTask);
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
