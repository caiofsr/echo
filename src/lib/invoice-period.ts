import { hoursDateFormatter, hoursTimestamp } from "./hours-date";

const dayPattern = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isValidDay(value: string) {
  const match = dayPattern.exec(value);
  if (!match) return false;
  const [, year, month, day] = match;
  const parsed = new Date(
    Date.UTC(Number(year), Number(month) - 1, Number(day)),
  );
  return (
    parsed.getUTCFullYear() === Number(year) &&
    parsed.getUTCMonth() === Number(month) - 1 &&
    parsed.getUTCDate() === Number(day)
  );
}

export function nextDay(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day) + 86_400_000)
    .toISOString()
    .slice(0, 10);
}

/**
 * Start of a local day in the configured timezone, in Unix seconds.
 * The invoice period is half-open: [from 00:00, day after to 00:00).
 */
export function dayStartSeconds(value: string, timezone: string) {
  const localDate = hoursDateFormatter(timezone);
  const midnight = hoursTimestamp(`${value}T00:00:00`, localDate);
  if (midnight !== null) return midnight;

  // Some zones start daylight saving at midnight, so 00:00 never happens there.
  // The day then starts at its first existing instant.
  const utc = Date.parse(`${value}T00:00:00Z`) / 1000;
  let before = utc - 86_400;
  let start = utc + 86_400;
  while (start - before > 1) {
    const middle = Math.floor((before + start) / 2);
    if (localDate(middle).slice(0, 10) < value) before = middle;
    else start = middle;
  }
  return start;
}
