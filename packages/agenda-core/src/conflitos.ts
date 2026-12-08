export interface Interval {
  /** Instant in UTC. Inclusive. */
  start: Date;
  /** Instant in UTC. Exclusive. */
  end: Date;
}

const MS_PER_MIN = 60_000;

function assertValid(i: Interval): void {
  if (!(i.start.getTime() < i.end.getTime())) {
    throw new RangeError('Invalid interval: start must be before end');
  }
}

/** Half-open overlap: back-to-back intervals do not overlap. */
export function overlaps(a: Interval, b: Interval): boolean {
  assertValid(a);
  assertValid(b);
  return a.start.getTime() < b.end.getTime() && b.start.getTime() < a.end.getTime();
}

/** True if `candidate`, padded by `bufferMin` on each existing interval, overlaps any of them. */
export function hasConflict(
  candidate: Interval,
  existing: readonly Interval[],
  bufferMin = 0,
): boolean {
  const pad = bufferMin * MS_PER_MIN;
  return existing.some((e) =>
    overlaps(candidate, {
      start: new Date(e.start.getTime() - pad),
      end: new Date(e.end.getTime() + pad),
    }),
  );
}
