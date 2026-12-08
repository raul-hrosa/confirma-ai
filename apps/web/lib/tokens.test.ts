import { afterEach, describe, expect, it } from 'vitest';
import { deriveAppointmentToken, generateToken, hashToken } from './tokens';

describe('tokens', () => {
  it('generates long, unique, URL-safe tokens', () => {
    const a = generateToken();
    const b = generateToken();
    expect(a).not.toBe(b);
    expect(a.length).toBeGreaterThanOrEqual(43);
    expect(a).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it('hashes deterministically and never returns the raw token', () => {
    const t = generateToken();
    expect(hashToken(t)).toBe(hashToken(t));
    expect(hashToken(t)).not.toContain(t);
    expect(hashToken(t)).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe('deriveAppointmentToken', () => {
  const OLD = process.env.APP_SECRET;
  afterEach(() => {
    if (OLD === undefined) delete process.env.APP_SECRET;
    else process.env.APP_SECRET = OLD;
  });

  it('is deterministic, unique per appointment and URL-safe', () => {
    process.env.APP_SECRET = 'a'.repeat(32);
    expect(deriveAppointmentToken('id-1')).toBe(deriveAppointmentToken('id-1'));
    expect(deriveAppointmentToken('id-1')).not.toBe(deriveAppointmentToken('id-2'));
    expect(deriveAppointmentToken('id-1')).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it('changes with the secret', () => {
    process.env.APP_SECRET = 'a'.repeat(32);
    const a = deriveAppointmentToken('id-1');
    process.env.APP_SECRET = 'b'.repeat(32);
    expect(deriveAppointmentToken('id-1')).not.toBe(a);
  });

  it('refuses to run without a strong secret', () => {
    delete process.env.APP_SECRET;
    expect(() => deriveAppointmentToken('id-1')).toThrow();
    process.env.APP_SECRET = 'short';
    expect(() => deriveAppointmentToken('id-1')).toThrow();
  });
});
