import { DateTime } from 'luxon';

export interface Range {
  start: Date;
  end: Date;
}

/** Local calendar day [00:00, next 00:00) as UTC instants. DST-safe (days may be 23/25h). */
export function dayRange(date: string, timezone: string): Range | null {
  const d = DateTime.fromISO(date, { zone: timezone });
  if (!d.isValid) return null;
  const start = d.startOf('day');
  return { start: start.toUTC().toJSDate(), end: start.plus({ days: 1 }).toUTC().toJSDate() };
}

/** Local week, Monday to Sunday, containing `date`. */
export function weekRange(date: string, timezone: string): (Range & { days: string[] }) | null {
  const d = DateTime.fromISO(date, { zone: timezone });
  if (!d.isValid) return null;
  const monday = d.startOf('week');
  return {
    start: monday.toUTC().toJSDate(),
    end: monday.plus({ days: 7 }).toUTC().toJSDate(),
    days: Array.from({ length: 7 }, (_, i) => monday.plus({ days: i }).toFormat('yyyy-MM-dd')),
  };
}

export function todayLocal(timezone: string, now = new Date()): string {
  return DateTime.fromJSDate(now, { zone: timezone }).toFormat('yyyy-MM-dd');
}

export function shiftDate(date: string, days: number): string {
  return DateTime.fromISO(date).plus({ days }).toFormat('yyyy-MM-dd');
}
