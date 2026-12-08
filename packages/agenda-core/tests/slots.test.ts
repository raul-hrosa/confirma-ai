import { describe, expect, it } from 'vitest';
import { generateSlots, type SlotConfig } from '../src/slots';

const iso = (ds: Date[]) => ds.map((d) => d.toISOString());

// 2026-03-02 is a Monday. São Paulo is UTC-3 (no DST).
const base: SlotConfig = {
  timezone: 'America/Sao_Paulo',
  availability: [{ weekday: 1, start: '09:00', end: '12:00' }],
  serviceDurationMin: 60,
  bufferMin: 0,
  stepMin: 60,
  blocks: [],
  appointments: [],
  now: new Date('2026-03-01T00:00:00Z'),
  fromDate: '2026-03-02',
  days: 1,
  minNoticeMinutes: 120,
  maxHorizonDays: 60,
};

describe('generateSlots', () => {
  it('generates slots from simple availability, in UTC', () => {
    expect(iso(generateSlots(base))).toEqual([
      '2026-03-02T12:00:00.000Z',
      '2026-03-02T13:00:00.000Z',
      '2026-03-02T14:00:00.000Z',
    ]);
  });

  it('returns nothing on days without availability', () => {
    expect(generateSlots({ ...base, fromDate: '2026-03-03' })).toEqual([]);
  });

  it('does not let a slot run past the end of availability', () => {
    const slots = generateSlots({ ...base, serviceDurationMin: 90, stepMin: 30 });
    expect(iso(slots).at(-1)).toBe('2026-03-02T13:30:00.000Z'); // 10:30-12:00 local
  });

  it('removes slots overlapping blocks', () => {
    const slots = generateSlots({
      ...base,
      blocks: [{ start: new Date('2026-03-02T13:00:00Z'), end: new Date('2026-03-02T14:00:00Z') }],
    });
    expect(iso(slots)).toEqual(['2026-03-02T12:00:00.000Z', '2026-03-02T14:00:00.000Z']);
  });

  it('removes slots overlapping existing appointments', () => {
    const slots = generateSlots({
      ...base,
      appointments: [
        { start: new Date('2026-03-02T12:30:00Z'), end: new Date('2026-03-02T13:30:00Z') },
      ],
    });
    expect(iso(slots)).toEqual(['2026-03-02T14:00:00.000Z']);
  });

  it('respects the buffer between appointments', () => {
    const slots = generateSlots({
      ...base,
      bufferMin: 30,
      stepMin: 30,
      appointments: [
        { start: new Date('2026-03-02T12:00:00Z'), end: new Date('2026-03-02T13:00:00Z') },
      ],
    });
    expect(iso(slots)).toEqual(['2026-03-02T13:30:00.000Z', '2026-03-02T14:00:00.000Z']);
  });

  it('applies minimum notice', () => {
    const slots = generateSlots({ ...base, now: new Date('2026-03-02T11:30:00Z') });
    expect(iso(slots)).toEqual(['2026-03-02T14:00:00.000Z']);
  });

  it('applies maximum horizon', () => {
    const slots = generateSlots({
      ...base,
      now: new Date('2026-01-01T00:00:00Z'),
      maxHorizonDays: 30,
    });
    expect(slots).toEqual([]);
  });

  it('handles several windows and multiple days', () => {
    const slots = generateSlots({
      ...base,
      availability: [
        { weekday: 1, start: '09:00', end: '10:00' },
        { weekday: 1, start: '14:00', end: '15:00' },
        { weekday: 2, start: '09:00', end: '10:00' },
      ],
      days: 2,
    });
    expect(iso(slots)).toEqual([
      '2026-03-02T12:00:00.000Z',
      '2026-03-02T17:00:00.000Z',
      '2026-03-03T12:00:00.000Z',
    ]);
  });

  it('supports a late slot that crosses midnight in UTC (day boundary)', () => {
    const slots = generateSlots({
      ...base,
      availability: [{ weekday: 1, start: '21:00', end: '23:00' }],
    });
    expect(iso(slots)).toEqual(['2026-03-03T00:00:00.000Z', '2026-03-03T01:00:00.000Z']);
  });

  it('uses the professional timezone, not the server one', () => {
    const slots = generateSlots({ ...base, timezone: 'America/Manaus' }); // UTC-4
    expect(iso(slots)[0]).toBe('2026-03-02T13:00:00.000Z');
  });

  it('handles DST transitions without summing hours by hand', () => {
    // New York springs forward on 2026-03-08 (Sunday): 02:00 -> 03:00.
    const slots = generateSlots({
      ...base,
      timezone: 'America/New_York',
      availability: [{ weekday: 7, start: '01:00', end: '05:00' }],
      fromDate: '2026-03-08',
      now: new Date('2026-03-07T00:00:00Z'),
    });
    // 01:00 EST=06:00Z, 03:00 EDT=07:00Z, 04:00 EDT=08:00Z (02:00 does not exist)
    expect(iso(slots)).toEqual([
      '2026-03-08T06:00:00.000Z',
      '2026-03-08T07:00:00.000Z',
      '2026-03-08T08:00:00.000Z',
    ]);
  });

  it('rejects invalid configuration', () => {
    expect(() => generateSlots({ ...base, serviceDurationMin: 0 })).toThrow();
    expect(() => generateSlots({ ...base, stepMin: 0 })).toThrow();
    expect(() => generateSlots({ ...base, timezone: 'Nope/Nowhere' })).toThrow();
    expect(() =>
      generateSlots({ ...base, availability: [{ weekday: 1, start: '12:00', end: '09:00' }] }),
    ).toThrow();
  });
});
