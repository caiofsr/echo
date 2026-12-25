export function hoursDisplayFormatter(timezone?: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: timezone,
    dateStyle: "short",
    timeStyle: "medium",
    hourCycle: "h23",
  });
}

export function hoursDateFormatter(timezone: string) {
  const formatter = new Intl.DateTimeFormat("sv-SE", {
    timeZone: timezone,
    dateStyle: "short",
    timeStyle: "medium",
  });
  return (seconds: number) =>
    formatter.format(seconds * 1000).replace(" ", "T");
}

export function hoursTimestamp(
  value: string,
  localDate: ReturnType<typeof hoursDateFormatter>,
  original?: number,
) {
  const wallTime = value.length === 16 ? value + ":00" : value;
  if (original !== undefined && localDate(original) === wallTime)
    return original;
  const utc = Date.parse(wallTime + "Z") / 1000;
  if (!Number.isFinite(utc)) return null;

  // Try the offsets on either side of the date to handle clock transitions.
  for (const sample of [utc - 86400, utc, utc + 86400]) {
    const offset = Date.parse(localDate(sample) + "Z") / 1000 - sample;
    const candidate = utc - offset;
    if (localDate(candidate) === wallTime) return candidate;
  }
  return null;
}

export type HoursFilters = {
  from: string;
  to: string;
  client: string;
  project: string;
};

export function filterHours<
  T extends {
    startedAt: number;
    clientId: number | null;
    projectId: number | null;
  },
>(
  records: readonly T[],
  filters: HoursFilters,
  localDate: ReturnType<typeof hoursDateFormatter>,
) {
  return records.filter((record) => {
    if (filters.client && String(record.clientId) !== filters.client)
      return false;
    if (filters.project && String(record.projectId) !== filters.project)
      return false;
    const date = localDate(record.startedAt).slice(0, 10);
    return (
      (!filters.from || date >= filters.from) &&
      (!filters.to || date <= filters.to)
    );
  });
}

/** A calendar day ("2026-12-25") as it is written in Brazil ("25/12/2026"). */
export const displayDay = (day: string) => day.split("-").reverse().join("/");

export type DayGroup<T> = {
  key: string;
  label: string;
  seconds: number;
  records: T[];
};

/** Groups records by their local day, keeping the given order. */
export function groupByDay<
  T extends { startedAt: number; endedAt: number | null },
>(records: readonly T[], timezone: string, now: number) {
  const localDate = hoursDateFormatter(timezone);
  const dayOf = (seconds: number) => localDate(seconds).slice(0, 10);
  const labelFormat = new Intl.DateTimeFormat("pt-BR", {
    timeZone: timezone,
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  const today = dayOf(now);
  // From the calendar, not 24 hours back: a day can last 23 or 25 hours.
  const yesterday = new Date(Date.parse(`${today}T00:00Z`) - 86_400_000)
    .toISOString()
    .slice(0, 10);
  const groups = new Map<string, DayGroup<T>>();
  for (const record of records) {
    const key = dayOf(record.startedAt);
    let group = groups.get(key);
    if (!group) {
      const date = labelFormat.format(record.startedAt * 1000).replace(".", "");
      const prefix =
        key === today ? "Hoje · " : key === yesterday ? "Ontem · " : "";
      group = { key, label: prefix + date, seconds: 0, records: [] };
      groups.set(key, group);
    }
    group.records.push(record);
    group.seconds += (record.endedAt ?? now) - record.startedAt;
  }
  return [...groups.values()];
}
