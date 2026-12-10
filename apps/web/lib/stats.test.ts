import { describe, expect, it } from 'vitest';
import { buildStats, statsRange, type StatAppt, type StatStatus } from './stats';

const ZONE = 'America/Sao_Paulo';
// Thursday 2026-12-10, 13:00 local (16:00 UTC).
const NOW = new Date('2026-12-10T16:00:00Z');
const at = (iso: string, status: StatStatus = 'DONE', serviceName = 'Consulta'): StatAppt => ({
  startsAt: new Date(iso),
  status,
  serviceName,
});

describe('buildStats', () => {
  it('builds 30 local days ending today', () => {
    const s = buildStats([], NOW, ZONE);
    expect(s.perDay).toHaveLength(30);
    expect(s.perDay[29]!.key).toBe('2026-12-10');
    expect(s.perDay[0]!.key).toBe('2026-11-11');
  });

  it('puts late-evening local appointments on the local day, not the UTC day', () => {
    // 2026-12-09 22:30 local is 2026-12-10 01:30 UTC.
    const s = buildStats([at('2026-12-10T01:30:00Z')], NOW, ZONE);
    expect(s.perDay.find((p) => p.key === '2026-12-09')!.total).toBe(1);
    expect(s.perDay.find((p) => p.key === '2026-12-10')!.total).toBe(0);
  });

  it('counts statuses, ignores cancelled in series and computes attendance', () => {
    const s = buildStats(
      [
        at('2026-12-08T13:00:00Z', 'DONE'),
        at('2026-12-08T14:00:00Z', 'DONE'),
        at('2026-12-07T13:00:00Z', 'NO_SHOW'),
        at('2026-12-06T13:00:00Z', 'CANCELLED'),
        at('2026-12-11T13:00:00Z', 'SCHEDULED'),
      ],
      NOW,
      ZONE,
    );
    expect(s.byStatus).toMatchObject({ DONE: 2, NO_SHOW: 1, CANCELLED: 1 });
    expect(s.active).toBe(3);
    expect(s.attendanceRate).toBe(67);
  });

  it('returns null attendance when nothing was due', () => {
    expect(buildStats([at('2026-12-08T13:00:00Z', 'SCHEDULED')], NOW, ZONE).attendanceRate).toBe(
      null,
    );
  });

  it('ranks services by count with share and no-show rate', () => {
    const s = buildStats(
      [
        at('2026-12-08T13:00:00Z', 'DONE', 'A'),
        at('2026-12-08T14:00:00Z', 'NO_SHOW', 'A'),
        at('2026-12-08T15:00:00Z', 'DONE', 'B'),
        at('2026-12-08T16:00:00Z', 'DONE', 'A'),
      ],
      NOW,
      ZONE,
    );
    expect(s.topServices[0]).toMatchObject({ name: 'A', count: 3 });
    expect(Math.round(s.topServices[0]!.share)).toBe(75);
    expect(Math.round(s.topServices[0]!.noShowRate)).toBe(33);
  });

  it('compares this week (Monday start) with the previous one', () => {
    const s = buildStats(
      [
        at('2026-12-07T13:00:00Z', 'DONE'), // Mon this week
        at('2026-12-08T13:00:00Z', 'DONE'),
        at('2026-12-09T13:00:00Z', 'DONE'),
        at('2026-12-02T13:00:00Z', 'DONE'), // previous week
        at('2026-12-03T13:00:00Z', 'DONE'),
      ],
      NOW,
      ZONE,
    );
    expect(s.week).toEqual({ current: 3, previous: 2, deltaPct: 50 });
  });

  it('has no delta when the previous week was empty', () => {
    expect(buildStats([at('2026-12-08T13:00:00Z')], NOW, ZONE).week.deltaPct).toBe(null);
  });

  it('counts awaiting confirmation only for future scheduled appointments', () => {
    const s = buildStats(
      [at('2026-12-11T13:00:00Z', 'SCHEDULED'), at('2026-12-09T13:00:00Z', 'SCHEDULED')],
      NOW,
      ZONE,
    );
    expect(s.awaiting).toBe(1);
    expect(s.ahead[1]).toBe(1);
  });
});

describe('statsRange', () => {
  it('covers the 30-day window and the previous week', () => {
    const r = statsRange(NOW, ZONE);
    expect(r.from.toISOString()).toBe('2026-11-11T03:00:00.000Z');
    expect(r.to.getTime()).toBeGreaterThan(NOW.getTime());
  });
});
