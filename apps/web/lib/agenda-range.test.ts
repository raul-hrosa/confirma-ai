import { describe, expect, it } from 'vitest';
import { dayRange, shiftDate, todayLocal, weekRange } from './agenda-range';

describe('dayRange', () => {
  it('covers the local day in UTC', () => {
    const r = dayRange('2026-03-02', 'America/Sao_Paulo');
    expect(r?.start.toISOString()).toBe('2026-03-02T03:00:00.000Z');
    expect(r?.end.toISOString()).toBe('2026-03-03T03:00:00.000Z');
  });
  it('is 23 hours long on the spring-forward day', () => {
    const r = dayRange('2026-03-08', 'America/New_York');
    expect(((r?.end.getTime() ?? 0) - (r?.start.getTime() ?? 0)) / 3_600_000).toBe(23);
  });
  it('rejects invalid dates', () => {
    expect(dayRange('nope', 'America/Sao_Paulo')).toBeNull();
  });
});

describe('weekRange', () => {
  it('starts on Monday and lists 7 days', () => {
    const r = weekRange('2026-03-04', 'America/Sao_Paulo'); // Wednesday
    expect(r?.days[0]).toBe('2026-03-02');
    expect(r?.days[6]).toBe('2026-03-08');
    expect(r?.start.toISOString()).toBe('2026-03-02T03:00:00.000Z');
  });
  it('treats Sunday as the last day of its week', () => {
    expect(weekRange('2026-03-08', 'America/Sao_Paulo')?.days[0]).toBe('2026-03-02');
  });
});

describe('todayLocal / shiftDate', () => {
  it('uses the local date, not UTC', () => {
    expect(todayLocal('America/Sao_Paulo', new Date('2026-03-02T01:00:00Z'))).toBe('2026-03-01');
  });
  it('shifts across month boundaries', () => {
    expect(shiftDate('2026-02-28', 1)).toBe('2026-03-01');
    expect(shiftDate('2026-03-01', -1)).toBe('2026-02-28');
  });
});
