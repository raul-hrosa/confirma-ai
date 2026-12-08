const MS_PER_MIN = 60_000;
const MS_PER_DAY = 24 * 60 * MS_PER_MIN;

export interface BookingRules {
  /** Minimum notice before the appointment starts. */
  minNoticeMinutes: number;
  /** How far ahead clients can book. */
  maxHorizonDays: number;
}

/** A slot is bookable from `now + minNotice` up to `now + horizon`, both inclusive. */
export function canBook(now: Date, start: Date, rules: BookingRules): boolean {
  const earliest = now.getTime() + rules.minNoticeMinutes * MS_PER_MIN;
  const latest = now.getTime() + rules.maxHorizonDays * MS_PER_DAY;
  const s = start.getTime();
  return s >= earliest && s <= latest;
}

/** Cancelling is allowed up to `minNoticeMinutes` before start (inclusive), never after start. */
export function canCancel(now: Date, start: Date, minNoticeMinutes: number): boolean {
  const limit = start.getTime() - minNoticeMinutes * MS_PER_MIN;
  return now.getTime() <= limit && now.getTime() < start.getTime();
}

/** "Done" or "no-show" can only be recorded once the appointment has started. */
export function canMarkOutcome(now: Date, start: Date): boolean {
  return now.getTime() >= start.getTime();
}
