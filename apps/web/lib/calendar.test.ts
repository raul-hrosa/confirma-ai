import { describe, expect, it } from 'vitest';
import { isMonth, monthGrid, monthOf, shiftMonth } from './calendar';

const Z = 'America/Sao_Paulo';

describe('calendar', () => {
  it('starts the grid on Sunday', () => {
    // 2026-12-01 is a Tuesday: two empty cells (Sun, Mon) before it.
    const g = monthGrid('2026-12', Z);
    expect(g.blanks).toBe(2);
    expect(g.days).toHaveLength(31);
    expect(g.days[0]).toBe('2026-12-01');
    expect(g.days[30]).toBe('2026-12-31');
  });

  it('has no blanks when the month starts on a Sunday', () => {
    // 2026-02-01 is a Sunday; February 2026 has 28 days.
    const g = monthGrid('2026-02', Z);
    expect(g.blanks).toBe(0);
    expect(g.days).toHaveLength(28);
  });

  it('knows leap years', () => {
    expect(monthGrid('2028-02', Z).days).toHaveLength(29);
  });

  it('moves across year boundaries', () => {
    expect(shiftMonth('2026-12', 1, Z)).toBe('2027-01');
    expect(shiftMonth('2027-01', -1, Z)).toBe('2026-12');
  });

  it('validates the month format', () => {
    expect(isMonth('2026-12')).toBe(true);
    expect(isMonth('2026-13')).toBe(false);
    expect(isMonth('2026-1')).toBe(false);
    expect(isMonth(undefined)).toBe(false);
    expect(monthOf('2026-12-10')).toBe('2026-12');
  });
});
