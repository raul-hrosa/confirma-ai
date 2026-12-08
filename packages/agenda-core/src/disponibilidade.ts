import type { AvailabilityWindow } from './slots';

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

function minutes(time: string): number | null {
  const m = TIME_RE.exec(time);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

/** Returns an error message (pt-BR) or null when the window is valid. */
export function validateWindow(w: AvailabilityWindow): string | null {
  if (!Number.isInteger(w.weekday) || w.weekday < 1 || w.weekday > 7)
    return 'Dia da semana inválido.';
  const s = minutes(w.start);
  const e = minutes(w.end);
  if (s === null || e === null) return 'Horário inválido.';
  if (s >= e) return 'O início deve ser antes do fim.';
  return null;
}

/** True if `candidate` overlaps any existing window on the same weekday (adjacent is fine). */
export function windowsConflict(
  existing: readonly AvailabilityWindow[],
  candidate: AvailabilityWindow,
): boolean {
  const cs = minutes(candidate.start);
  const ce = minutes(candidate.end);
  if (cs === null || ce === null) return false;
  return existing.some((x) => {
    if (x.weekday !== candidate.weekday) return false;
    const xs = minutes(x.start);
    const xe = minutes(x.end);
    return xs !== null && xe !== null && cs < xe && xs < ce;
  });
}
