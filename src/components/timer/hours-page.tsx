import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { boardQueryOptions } from "../../queries/board";
import { directoryQueryOptions } from "../../queries/directory";
import { timerQueryOptions, type HoursRecord } from "../../queries/timer";
import {
  filterHours,
  hoursDateFormatter,
  hoursDisplayFormatter,
} from "../../lib/hours-date";
import { duration } from "../../lib/timer-input";
import { formatTimesheetCsv } from "../../lib/timesheet";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "../ui/accordion";
import { Button } from "../ui/button";
import { Checkbox } from "../ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { Input } from "../ui/input";
import { Select } from "../ui/select";
import { EmptyState } from "../ui/empty-state";
import { HoursRecordForm } from "./hours-record-form";
import { RecordNotes } from "./record-notes";

type DayGroup<T> = {
  key: string;
  label: string;
  seconds: number;
  records: T[];
};

/** Groups records by their local day, newest first, keeping the given order. */
function groupByDay<T extends { startedAt: number; endedAt: number | null }>(
  records: readonly T[],
  timezone: string,
  now: number,
) {
  const keyFormat = new Intl.DateTimeFormat("sv-SE", {
    timeZone: timezone,
    dateStyle: "short",
  });
  const labelFormat = new Intl.DateTimeFormat("pt-BR", {
    timeZone: timezone,
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  const today = keyFormat.format(now * 1000);
  const yesterday = keyFormat.format((now - 86400) * 1000);
  const groups: DayGroup<T>[] = [];
  for (const record of records) {
    const key = keyFormat.format(record.startedAt * 1000);
    let group = groups.find((item) => item.key === key);
    if (!group) {
      const date = labelFormat.format(record.startedAt * 1000).replace(".", "");
      const prefix =
        key === today ? "Hoje · " : key === yesterday ? "Ontem · " : "";
      group = { key, label: prefix + date, seconds: 0, records: [] };
      groups.push(group);
    }
    group.records.push(record);
    group.seconds += (record.endedAt ?? now) - record.startedAt;
  }
  return groups;
}

export function HoursPage() {
  const timer = useQuery(timerQueryOptions);
  const directory = useQuery(directoryQueryOptions);
  const board = useQuery(boardQueryOptions);
  const [filters, setFilters] = useState({
    from: "",
    to: "",
    client: "",
    project: "",
  });
  const [expanded, setExpanded] = useState<number[]>([]);
  // The record that is folding closed keeps its form mounted until the
  // sanfona animation ends, so the inputs do not vanish before the panel.
  const [closingId, setClosingId] = useState<number | null>(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [includeTask, setIncludeTask] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const timezone = timer.data?.preferences.timezone;
  const formProps =
    timezone && directory.data && board.data
      ? { timezone, directory: directory.data, tasks: board.data.tasks }
      : null;
  const format = hoursDisplayFormatter(timezone);
  const records =
    timer.data && timezone
      ? filterHours(timer.data.records, filters, hoursDateFormatter(timezone))
      : [];
  const projects =
    directory.data?.projects.filter(
      (project) =>
        !filters.client ||
        String(project.clientId) === filters.client ||
        timer.data?.records.some(
          (record) =>
            record.projectId === project.id &&
            String(record.clientId) === filters.client,
        ),
    ) ?? [];
  const timesheetRows = records.map((record) => ({
    startedAt: record.startedAt,
    endedAt: record.endedAt,
    clientName:
      directory.data?.clients.find(({ id }) => id === record.clientId)?.name ??
      "Sem cliente",
    projectName: record.projectName ?? "Sem projeto",
    taskName: record.taskTitle,
  }));

  function download(filename: string, blob: Blob) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportCsv() {
    if (!timezone || !timer.data) return;
    const csv = formatTimesheetCsv(
      timesheetRows,
      timezone,
      timer.data.serverNow,
      includeTask,
    );
    download(
      "timesheet.csv",
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
  }

  async function exportPdf() {
    if (!timezone || !timer.data) return;
    setExportingPdf(true);
    try {
      const { createTimesheetPdf } = await import("../../lib/timesheet-pdf");
      const pdf = await createTimesheetPdf(
        timesheetRows,
        timezone,
        timer.data.serverNow,
        includeTask,
      );
      download(
        "timesheet.pdf",
        new Blob([pdf as BlobPart], { type: "application/pdf" }),
      );
    } catch {
      toast.error("Não foi possível gerar o PDF. Tente novamente.");
    } finally {
      setExportingPdf(false);
    }
  }

  const timeFormat = new Intl.DateTimeFormat("pt-BR", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
  });
  const now = timer.data?.serverNow ?? 0;
  const totals = records.reduce(
    (sum, record) => {
      const seconds = (record.endedAt ?? now) - record.startedAt;
      sum.all += seconds;
      if (record.taskId !== null) sum.task += seconds;
      else sum.free += seconds;
      return sum;
    },
    { all: 0, task: 0, free: 0 },
  );
  const groups = timezone ? groupByDay(records, timezone, now) : [];
  const filtered = Boolean(
    filters.from || filters.to || filters.client || filters.project,
  );

  function recordSummary(record: HoursRecord) {
    const value = new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: record.currency,
    }).format(record.hourlyRateCents / 100);
    const clientName = directory.data?.clients.find(
      ({ id }) => id === record.clientId,
    )?.name;
    const running = record.endedAt === null;
    return (
      <>
        <span className="hours-record-time tabular">
          {timeFormat.format(record.startedAt * 1000)}–
          {running ? "agora" : timeFormat.format(record.endedAt! * 1000)}
        </span>
        <span className="hours-record-details">
          <span className="hours-record-title">
            <strong>
              {record.description || record.taskTitle || "Trabalho livre"}
            </strong>
            {running && <span className="badge badge-sage">Em andamento</span>}
          </span>
          <span data-empty={!record.projectName || undefined}>
            {record.projectName ?? "Sem projeto"}
            {clientName && ` · ${clientName}`}
            {record.taskTitle && record.description && ` · ${record.taskTitle}`}
          </span>
          <span className="hours-record-extra">
            {format.format(record.startedAt * 1000)}
            {record.endedAt !== null &&
              ` até ${format.format(record.endedAt * 1000)}`}
            {" · "}
            <span>{value} / hora</span>
          </span>
        </span>
        <strong className="hours-duration tabular">
          {running
            ? "Em andamento"
            : duration(record.endedAt! - record.startedAt)}
        </strong>
      </>
    );
  }

  function recordItem(record: HoursRecord) {
    return record.endedAt === null || record.isInvoiced ? (
      <article
        key={record.id}
        className="hours-record hours-record-summary"
        data-running={record.endedAt === null || undefined}
      >
        {recordSummary(record)}
        {record.isInvoiced && (
          <span className="hours-invoice-lock">
            Vinculado a uma fatura válida · edição bloqueada
          </span>
        )}
        <RecordNotes
          recordId={record.id}
          notes={record.notes}
          timezone={timezone}
          editable={!record.isInvoiced}
        />
      </article>
    ) : (
      <AccordionItem className="hours-record" key={record.id} value={record.id}>
        <AccordionTrigger
          id={`hours-record-${record.id}`}
          className="hours-record-summary"
          disabled={!formProps}
        >
          {recordSummary(record)}
        </AccordionTrigger>
        <AccordionContent
          className="hours-record-editor"
          onAnimationEnd={(event) => {
            // Only the panel's own closing animation, not the inner fades.
            if (
              event.target === event.currentTarget &&
              event.animationName === "sanfona-close"
            ) {
              setClosingId(null);
            }
          }}
        >
          {formProps &&
            (expanded.includes(record.id) || closingId === record.id) && (
              <>
                <HoursRecordForm
                  {...formProps}
                  record={record}
                  onClose={() => {
                    setClosingId(record.id);
                    setExpanded([]);
                    document
                      .querySelector<HTMLButtonElement>(
                        `#hours-record-${record.id}`,
                      )
                      ?.focus();
                  }}
                />
                <RecordNotes
                  recordId={record.id}
                  notes={record.notes}
                  timezone={timezone}
                  editable
                />
              </>
            )}
        </AccordionContent>
      </AccordionItem>
    );
  }

  return (
    <section className="hours-page">
      <header className="page-header">
        <h1>Horas</h1>
        <Dialog open={manualOpen} onOpenChange={setManualOpen}>
          <DialogTrigger render={<Button disabled={!formProps} />}>
            Registro manual
          </DialogTrigger>
          {formProps && manualOpen && (
            <DialogContent>
              <DialogTitle>Registro manual</DialogTitle>
              <DialogDescription>
                Informe o início e o fim do trabalho.
              </DialogDescription>
              <HoursRecordForm
                {...formProps}
                onClose={() => setManualOpen(false)}
              />
            </DialogContent>
          )}
        </Dialog>
      </header>
      <div className="hours-filters" role="group" aria-label="Filtros de horas">
        <label className="field" htmlFor="hours-from">
          <span className="field-label">De</span>
          <Input
            id="hours-from"
            type="date"
            value={filters.from}
            max={filters.to || undefined}
            onChange={(event) =>
              setFilters({ ...filters, from: event.target.value })
            }
          />
        </label>
        <label className="field" htmlFor="hours-to">
          <span className="field-label">Até</span>
          <Input
            id="hours-to"
            type="date"
            value={filters.to}
            min={filters.from || undefined}
            onChange={(event) =>
              setFilters({ ...filters, to: event.target.value })
            }
          />
        </label>
        <label className="field" htmlFor="hours-client">
          <span className="field-label">Cliente</span>
          <Select
            id="hours-client"
            value={filters.client}
            disabled={!directory.data}
            options={[
              { value: "", label: "Todos os clientes" },
              ...(directory.data?.clients.map(({ id, name }) => ({
                value: String(id),
                label: name,
              })) ?? []),
            ]}
            onValueChange={(client) =>
              setFilters({ ...filters, client, project: "" })
            }
          />
        </label>
        <label className="field" htmlFor="hours-project">
          <span className="field-label">Projeto</span>
          <Select
            id="hours-project"
            value={filters.project}
            disabled={!directory.data}
            options={[
              { value: "", label: "Todos os projetos" },
              ...projects.map(({ id, name }) => ({
                value: String(id),
                label: name,
              })),
            ]}
            onValueChange={(project) => setFilters({ ...filters, project })}
          />
        </label>
      </div>
      {(timer.isError || directory.isError || board.isError) && (
        <p className="banner banner-error" role="alert">
          Não foi possível atualizar os dados de horas. Confira sua conexão.
        </p>
      )}
      {!timer.data && !timer.isError && (
        <div className="hours-loading" aria-busy="true">
          <p className="visually-hidden">Carregando registros…</p>
          <div className="skeleton" style={{ height: "5.5rem" }} />
          <div className="skeleton" style={{ height: "12rem" }} />
        </div>
      )}
      {timer.data && records.length === 0 && (
        <EmptyState
          icon="hours"
          title={
            timer.data.records.length
              ? "Nenhum registro para estes filtros"
              : "Nenhum período registrado"
          }
          description={
            timer.data.records.length
              ? "Ajuste o período, o cliente ou o projeto."
              : "Inicie o cronômetro ou registre um período manualmente."
          }
          actions={
            filtered ? (
              <Button
                variant="outline"
                onClick={() =>
                  setFilters({ from: "", to: "", client: "", project: "" })
                }
              >
                Limpar filtros
              </Button>
            ) : undefined
          }
        />
      )}
      {records.length > 0 && (
        <>
          <section
            className="hours-summary card"
            aria-label="Resumo do período"
          >
            <dl>
              <div>
                <dt>Total no período</dt>
                <dd className="tabular">{duration(totals.all)}</dd>
              </div>
              <div>
                <dt>Com tarefa</dt>
                <dd className="tabular">{duration(totals.task)}</dd>
              </div>
              <div>
                <dt>Trabalho livre</dt>
                <dd className="tabular">{duration(totals.free)}</dd>
              </div>
            </dl>
            <div
              className="timesheet-export"
              aria-label="Exportar timesheet"
              role="group"
            >
              <label className="timesheet-task-option">
                <Checkbox
                  checked={includeTask}
                  onCheckedChange={(checked) => setIncludeTask(checked)}
                />
                Incluir Tarefa
              </label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!timesheetRows.length || !timezone}
                onClick={exportCsv}
              >
                Baixar CSV
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!timesheetRows.length || !timezone || exportingPdf}
                onClick={exportPdf}
              >
                {exportingPdf ? "Gerando PDF…" : "Baixar PDF"}
              </Button>
            </div>
          </section>
          <Accordion
            className="hours-days"
            value={expanded}
            onValueChange={(value) => {
              const closed = expanded.find((id) => !value.includes(id));
              setClosingId(closed ?? null);
              setExpanded(value);
            }}
          >
            {groups.map((group) => (
              <section
                key={group.key}
                className="hours-day"
                aria-labelledby={`hours-day-${group.key}`}
              >
                <header className="hours-day-head">
                  <h2 id={`hours-day-${group.key}`}>{group.label}</h2>
                  <span className="tabular">{duration(group.seconds)}</span>
                </header>
                <div className="hours-records card">
                  {group.records.map(recordItem)}
                </div>
              </section>
            ))}
          </Accordion>
        </>
      )}
    </section>
  );
}
