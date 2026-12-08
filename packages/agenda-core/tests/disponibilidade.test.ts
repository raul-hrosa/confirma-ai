import { describe, expect, it } from 'vitest';
import { validateWindow, windowsConflict } from '../src/disponibilidade';

const w = (weekday: number, start: string, end: string) => ({ weekday, start, end });

describe('validateWindow', () => {
  it('accepts a valid window', () => {
    expect(validateWindow(w(1, '09:00', '12:00'))).toBeNull();
  });
  it('rejects bad weekday', () => {
    expect(validateWindow(w(0, '09:00', '12:00'))).not.toBeNull();
    expect(validateWindow(w(8, '09:00', '12:00'))).not.toBeNull();
  });
  it('rejects malformed times', () => {
    expect(validateWindow(w(1, '9:00', '12:00'))).not.toBeNull();
    expect(validateWindow(w(1, '09:00', '24:00'))).not.toBeNull();
    expect(validateWindow(w(1, '09:60', '12:00'))).not.toBeNull();
  });
  it('rejects start not before end', () => {
    expect(validateWindow(w(1, '12:00', '12:00'))).not.toBeNull();
    expect(validateWindow(w(1, '13:00', '12:00'))).not.toBeNull();
  });
});

describe('windowsConflict', () => {
  const existing = [w(1, '09:00', '12:00'), w(2, '09:00', '12:00')];
  it('detects overlap on the same weekday', () => {
    expect(windowsConflict(existing, w(1, '11:00', '13:00'))).toBe(true);
  });
  it('allows adjacent windows', () => {
    expect(windowsConflict(existing, w(1, '12:00', '14:00'))).toBe(false);
  });
  it('ignores other weekdays', () => {
    expect(windowsConflict(existing, w(3, '09:00', '12:00'))).toBe(false);
  });
});
