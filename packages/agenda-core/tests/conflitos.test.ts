import { describe, expect, it } from 'vitest';
import { hasConflict, overlaps } from '../src/conflitos';

const t = (s: string) => new Date(`2026-03-02T${s}:00Z`);
const iv = (a: string, b: string) => ({ start: t(a), end: t(b) });

describe('overlaps', () => {
  it('detects partial overlap', () => {
    expect(overlaps(iv('10:00', '11:00'), iv('10:30', '11:30'))).toBe(true);
  });
  it('detects containment', () => {
    expect(overlaps(iv('10:00', '12:00'), iv('10:30', '11:00'))).toBe(true);
  });
  it('treats back-to-back intervals as non overlapping', () => {
    expect(overlaps(iv('10:00', '11:00'), iv('11:00', '12:00'))).toBe(false);
    expect(overlaps(iv('11:00', '12:00'), iv('10:00', '11:00'))).toBe(false);
  });
  it('detects identical intervals', () => {
    expect(overlaps(iv('10:00', '11:00'), iv('10:00', '11:00'))).toBe(true);
  });
  it('rejects invalid intervals', () => {
    expect(() => overlaps(iv('11:00', '10:00'), iv('10:00', '11:00'))).toThrow();
  });
});

describe('hasConflict', () => {
  const existing = [iv('09:00', '10:00'), iv('13:00', '14:00')];
  it('is false when there is room', () => {
    expect(hasConflict(iv('10:00', '11:00'), existing)).toBe(false);
  });
  it('is true when overlapping any existing', () => {
    expect(hasConflict(iv('13:30', '14:30'), existing)).toBe(true);
  });
  it('applies a buffer between appointments', () => {
    expect(hasConflict(iv('10:00', '11:00'), existing, 15)).toBe(true);
    expect(hasConflict(iv('10:15', '11:15'), existing, 15)).toBe(false);
  });
  it('is false with no existing intervals', () => {
    expect(hasConflict(iv('10:00', '11:00'), [])).toBe(false);
  });
});
