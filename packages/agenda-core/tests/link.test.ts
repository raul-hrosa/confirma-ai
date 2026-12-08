import { describe, expect, it } from 'vitest';
import { linkState } from '../src/link';

const start = new Date('2026-03-02T12:00:00Z');
const before = new Date('2026-03-01T12:00:00Z');

describe('linkState', () => {
  it('is open for an upcoming scheduled appointment', () => {
    expect(linkState(before, start, 'SCHEDULED')).toBe('open');
    expect(linkState(before, start, 'CONFIRMED')).toBe('open');
  });
  it('is open until the very start, expired from the start on', () => {
    expect(linkState(new Date('2026-03-02T11:59:59Z'), start, 'SCHEDULED')).toBe('open');
    expect(linkState(start, start, 'SCHEDULED')).toBe('expired');
    expect(linkState(new Date('2026-03-03T00:00:00Z'), start, 'CONFIRMED')).toBe('expired');
  });
  it('is closed once cancelled, done or missed, regardless of time', () => {
    for (const s of ['CANCELLED', 'DONE', 'NO_SHOW'] as const) {
      expect(linkState(before, start, s)).toBe('closed');
    }
  });
});
