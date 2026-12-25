import { hoursDisplayFormatter } from "./hours-date";
import { duration } from "./timer-input";

export type TimesheetRow = {
  startedAt: number;
  endedAt: number | null;
  clientName: string;
  projectName: string;
  taskName: string | null;
};

/** Formats a row's start and end; build it once per document, not per row. */
export function timesheetPeriodFormatter(timezone: string) {
  const formatter = hoursDisplayFormatter(timezone);
  return (row: TimesheetRow) => [
    formatter.format(row.startedAt * 1000),
    row.endedAt === null
      ? "Em andamento"
      : formatter.format(row.endedAt * 1000),
  ];
}

function csvCell(value: string) {
  return `"${value.replaceAll('"', '""')}"`;
}

export function formatTimesheetRowDuration(
  row: TimesheetRow,
  serverNow: number,
) {
  return duration((row.endedAt ?? serverNow) - row.startedAt);
}

export function formatTimesheetCsv(
  rows: readonly TimesheetRow[],
  timezone: string,
  serverNow: number,
  includeTask: boolean,
) {
  const headers = [
    "Início",
    "Fim",
    "Cliente",
    "Projeto",
    ...(includeTask ? ["Tarefa"] : []),
    "Horas trabalhadas",
  ];
  const period = timesheetPeriodFormatter(timezone);
  const lines = rows.map((row) =>
    [
      ...period(row),
      row.clientName,
      row.projectName,
      ...(includeTask ? [row.taskName ?? "Sem tarefa"] : []),
      formatTimesheetRowDuration(row, serverNow),
    ]
      .map(csvCell)
      .join(";"),
  );
  return `\uFEFF${headers.map(csvCell).join(";")}\r\n${lines.join("\r\n")}${lines.length ? "\r\n" : ""}`;
}
