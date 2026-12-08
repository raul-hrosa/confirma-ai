import { DateTime } from 'luxon';

/** Converts a `datetime-local` input value ("2026-03-02T09:00") in `timezone` to a UTC Date. */
export function localInputToUtc(value: string, timezone: string): Date | null {
  const dt = DateTime.fromISO(value, { zone: timezone });
  return dt.isValid ? dt.toUTC().toJSDate() : null;
}

/** Formats a UTC instant for display in `timezone`, e.g. "02/03/2026 09:00". */
export function formatLocal(date: Date, timezone: string): string {
  return DateTime.fromJSDate(date, { zone: timezone }).toFormat('dd/MM/yyyy HH:mm');
}
