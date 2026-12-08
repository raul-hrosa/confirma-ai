import { describe, expect, it } from 'vitest';
import { canBook, canCancel, canMarkOutcome } from '../src/janelas';

const now = new Date('2026-03-02T12:00:00Z');
const at = (iso: string) => new Date(iso);

describe('canBook', () => {
  const rules = { minNoticeMinutes: 120, maxHorizonDays: 60 };
  it('rejects slots in the past', () => {
    expect(canBook(now, at('2026-03-02T11:00:00Z'), rules)).toBe(false);
  });
  it('rejects slots below minimum notice', () => {
    expect(canBook(now, at('2026-03-02T13:59:00Z'), rules)).toBe(false);
  });
  it('accepts exactly at minimum notice', () => {
    expect(canBook(now, at('2026-03-02T14:00:00Z'), rules)).toBe(true);
  });
  it('accepts exactly at the horizon limit', () => {
    expect(canBook(now, at('2026-05-01T12:00:00Z'), rules)).toBe(true);
  });
  it('rejects beyond the horizon', () => {
    expect(canBook(now, at('2026-05-01T12:00:01Z'), rules)).toBe(false);
  });
});

describe('canCancel', () => {
  const start = at('2026-03-03T12:00:00Z');
  const minNoticeMinutes = 24 * 60;
  it('allows well before the limit', () => {
    expect(canCancel(at('2026-03-02T10:00:00Z'), start, minNoticeMinutes)).toBe(true);
  });
  it('allows exactly at the limit', () => {
    expect(canCancel(at('2026-03-02T12:00:00Z'), start, minNoticeMinutes)).toBe(true);
  });
  it('denies after the limit', () => {
    expect(canCancel(at('2026-03-02T12:00:01Z'), start, minNoticeMinutes)).toBe(false);
  });
  it('denies after the appointment started', () => {
    expect(canCancel(at('2026-03-03T12:30:00Z'), start, 0)).toBe(false);
  });
});

describe('canMarkOutcome', () => {
  const start = new Date('2026-03-02T12:00:00Z');
  it('is false before the appointment starts', () => {
    expect(canMarkOutcome(new Date('2026-03-02T11:59:59Z'), start)).toBe(false);
  });
  it('is true exactly at start and after', () => {
    expect(canMarkOutcome(start, start)).toBe(true);
    expect(canMarkOutcome(new Date('2026-03-02T15:00:00Z'), start)).toBe(true);
  });
});
