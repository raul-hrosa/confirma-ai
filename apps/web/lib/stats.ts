import { DateTime } from 'luxon';

export type StatStatus = 'SCHEDULED' | 'CONFIRMED' | 'CANCELLED' | 'NO_SHOW' | 'DONE';
export type StatAppt = { startsAt: Date; status: StatStatus; serviceName: string };

export const WINDOW_DAYS = 30;
const AHEAD_DAYS = 12;

export type DayPoint = { key: string; total: number; confirmed: number };

export interface Stats {
  /** Last WINDOW_DAYS local days, oldest first, ending today. Cancelled are not counted. */
  perDay: DayPoint[];
  byStatus: Record<StatStatus, number>;
  /** Active (not cancelled) appointments in the window. */
  active: number;
  /** Confirmed or done, in the window. */
  confirmed: number;
  /** done / (done + no-show), as a percentage; null when nobody was due yet. */
  attendanceRate: number | null;
  topServices: { name: string; count: number; share: number; noShowRate: number }[];
  week: { current: number; previous: number; deltaPct: number | null };
  /** Active appointments per day, today and the next days. */
  ahead: number[];
  awaiting: number;
}

const isActive = (s: StatStatus) => s !== 'CANCELLED';

/**
 * Aggregates a professional's appointments for the dashboard. Days are local to `zone`
 * (never UTC-sliced) and built with calendar arithmetic, never by adding hours.
 */
export function buildStats(appts: StatAppt[], now: Date, zone: string): Stats {
  const today = DateTime.fromJSDate(now, { zone }).startOf('day');
  const keyOf = (d: Date) => DateTime.fromJSDate(d, { zone }).toFormat('yyyy-MM-dd');

  const perDay: DayPoint[] = Array.from({ length: WINDOW_DAYS }, (_, i) => ({
    key: today.minus({ days: WINDOW_DAYS - 1 - i }).toFormat('yyyy-MM-dd'),
    total: 0,
    confirmed: 0,
  }));
  const index = new Map(perDay.map((p, i) => [p.key, i]));
  const byStatus: Record<StatStatus, number> = {
    SCHEDULED: 0,
    CONFIRMED: 0,
    CANCELLED: 0,
    NO_SHOW: 0,
    DONE: 0,
  };
  const services = new Map<string, { count: number; noShow: number }>();

  for (const a of appts) {
    const i = index.get(keyOf(a.startsAt));
    if (i === undefined) continue;
    byStatus[a.status]++;
    if (!isActive(a.status)) continue;
    const p = perDay[i]!;
    p.total++;
    if (a.status === 'CONFIRMED' || a.status === 'DONE') p.confirmed++;
    const s = services.get(a.serviceName) ?? { count: 0, noShow: 0 };
    s.count++;
    if (a.status === 'NO_SHOW') s.noShow++;
    services.set(a.serviceName, s);
  }

  const active = perDay.reduce((n, p) => n + p.total, 0);
  const confirmed = perDay.reduce((n, p) => n + p.confirmed, 0);
  const due = byStatus.DONE + byStatus.NO_SHOW;
  const attendanceRate = due ? Math.round((byStatus.DONE / due) * 100) : null;

  const topServices = [...services.entries()]
    .map(([name, s]) => ({
      name,
      count: s.count,
      share: active ? (s.count / active) * 100 : 0,
      noShowRate: s.count ? (s.noShow / s.count) * 100 : 0,
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'pt-BR'))
    .slice(0, 4);

  const weekStart = today.startOf('week');
  const prevStart = weekStart.minus({ weeks: 1 });
  const nextStart = weekStart.plus({ weeks: 1 });
  let current = 0;
  let previous = 0;
  const ahead = Array.from({ length: AHEAD_DAYS }, () => 0);
  let awaiting = 0;
  for (const a of appts) {
    if (!isActive(a.status)) continue;
    const t = DateTime.fromJSDate(a.startsAt, { zone });
    if (t >= weekStart && t < nextStart) current++;
    else if (t >= prevStart && t < weekStart) previous++;
    const d = Math.floor(t.startOf('day').diff(today, 'days').days);
    if (d >= 0 && d < AHEAD_DAYS) ahead[d]!++;
    if (a.status === 'SCHEDULED' && a.startsAt.getTime() >= now.getTime()) awaiting++;
  }
  const deltaPct = previous ? Math.round(((current - previous) / previous) * 100) : null;

  return {
    perDay,
    byStatus,
    active,
    confirmed,
    attendanceRate,
    topServices,
    week: { current, previous, deltaPct },
    ahead,
    awaiting,
  };
}

/** How far back the dashboard needs appointments: the window and the previous week. */
export function statsRange(now: Date, zone: string): { from: Date; to: Date } {
  const today = DateTime.fromJSDate(now, { zone }).startOf('day');
  const from = DateTime.min(
    today.minus({ days: WINDOW_DAYS - 1 }),
    today.startOf('week').minus({ weeks: 1 }),
  );
  return {
    from: from.toJSDate(),
    to: today.plus({ days: Math.max(AHEAD_DAYS, 8) }).toJSDate(),
  };
}
