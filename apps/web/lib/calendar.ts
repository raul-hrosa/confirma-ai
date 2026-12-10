import { DateTime } from 'luxon';

/** "yyyy-MM" of a "yyyy-MM-dd" day. */
export function monthOf(day: string): string {
  return day.slice(0, 7);
}

export function isMonth(value: string | undefined): value is string {
  return !!value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

/** Month moved by `delta` months, as "yyyy-MM". Calendar math is done by Luxon, never by hand. */
export function shiftMonth(month: string, delta: number, zone: string): string {
  return DateTime.fromISO(`${month}-01`, { zone }).plus({ months: delta }).toFormat('yyyy-MM');
}

/**
 * Cells of a month grid starting on Sunday: how many empty cells come before day 1,
 * and every day of the month as "yyyy-MM-dd".
 */
export function monthGrid(month: string, zone: string): { blanks: number; days: string[] } {
  const first = DateTime.fromISO(`${month}-01`, { zone });
  const days = Array.from({ length: first.daysInMonth ?? 0 }, (_, i) =>
    first.plus({ days: i }).toFormat('yyyy-MM-dd'),
  );
  return { blanks: first.weekday % 7, days };
}
