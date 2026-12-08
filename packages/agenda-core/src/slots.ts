import { DateTime, IANAZone } from 'luxon';
import { hasConflict, type Interval } from './conflitos';
import { canBook } from './janelas';

export interface AvailabilityWindow {
  /** ISO weekday: 1 = Monday ... 7 = Sunday, in the professional's timezone. */
  weekday: number;
  /** Local wall-clock time, "HH:mm". */
  start: string;
  end: string;
}

export interface SlotConfig {
  timezone: string;
  availability: readonly AvailabilityWindow[];
  serviceDurationMin: number;
  /** Gap required between appointments. */
  bufferMin: number;
  /** Distance between candidate start times. */
  stepMin: number;
  blocks: readonly Interval[];
  appointments: readonly Interval[];
  now: Date;
  /** First local day to generate, "yyyy-MM-dd" in the professional's timezone. */
  fromDate: string;
  days: number;
  minNoticeMinutes: number;
  maxHorizonDays: number;
}

const MS_PER_MIN = 60_000;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

function parseTime(value: string): { hour: number; minute: number } {
  const m = TIME_RE.exec(value);
  if (!m) throw new RangeError(`Invalid time "${value}", expected HH:mm`);
  return { hour: Number(m[1]), minute: Number(m[2]) };
}

function validate(c: SlotConfig): void {
  if (!IANAZone.isValidZone(c.timezone)) throw new RangeError(`Invalid timezone ${c.timezone}`);
  if (!(c.serviceDurationMin > 0)) throw new RangeError('serviceDurationMin must be > 0');
  if (!(c.stepMin > 0)) throw new RangeError('stepMin must be > 0');
  if (c.bufferMin < 0) throw new RangeError('bufferMin must be >= 0');
  if (!Number.isInteger(c.days) || c.days < 0) throw new RangeError('days must be an integer >= 0');
  for (const w of c.availability) {
    if (!Number.isInteger(w.weekday) || w.weekday < 1 || w.weekday > 7) {
      throw new RangeError('weekday must be 1..7');
    }
    const s = parseTime(w.start);
    const e = parseTime(w.end);
    if (s.hour * 60 + s.minute >= e.hour * 60 + e.minute) {
      throw new RangeError('availability start must be before end');
    }
  }
}

/**
 * Free start times (UTC instants), sorted ascending. Local wall-clock windows are converted
 * to instants with Luxon and then stepped in real elapsed time, so DST gaps never produce
 * duplicate or non-existent slots.
 */
export function generateSlots(config: SlotConfig): Date[] {
  validate(config);
  const first = DateTime.fromISO(config.fromDate, { zone: config.timezone });
  if (!first.isValid) throw new RangeError(`Invalid fromDate ${config.fromDate}`);

  const duration = config.serviceDurationMin * MS_PER_MIN;
  const step = config.stepMin * MS_PER_MIN;
  const busy = [...config.blocks, ...config.appointments];
  const rules = {
    minNoticeMinutes: config.minNoticeMinutes,
    maxHorizonDays: config.maxHorizonDays,
  };
  const slots: Date[] = [];

  for (let d = 0; d < config.days; d++) {
    const day = first.plus({ days: d });
    const windows = config.availability
      .filter((w) => w.weekday === day.weekday)
      .sort((a, b) => a.start.localeCompare(b.start));

    for (const w of windows) {
      const s = parseTime(w.start);
      const e = parseTime(w.end);
      const winStart = day.set({ hour: s.hour, minute: s.minute, second: 0, millisecond: 0 });
      const winEnd = day.set({ hour: e.hour, minute: e.minute, second: 0, millisecond: 0 });

      for (let t = winStart.toMillis(); t + duration <= winEnd.toMillis(); t += step) {
        const start = new Date(t);
        const candidate = { start, end: new Date(t + duration) };
        if (!canBook(config.now, start, rules)) continue;
        if (hasConflict(candidate, busy, config.bufferMin)) continue;
        slots.push(start);
      }
    }
  }
  return slots;
}
