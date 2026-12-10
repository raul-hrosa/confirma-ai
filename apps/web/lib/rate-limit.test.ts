import { describe, expect, it } from 'vitest';
import { createRateLimiter, type HitFn } from './rate-limit';

/** In-memory stand-in for the database counter. */
function memory(): HitFn {
  const counts = new Map<string, number>();
  return async (key, windowStart) => {
    const k = `${key}@${windowStart.getTime()}`;
    const n = (counts.get(k) ?? 0) + 1;
    counts.set(k, n);
    return n;
  };
}

describe('createRateLimiter', () => {
  it('allows up to max hits per window, then blocks', async () => {
    const allow = createRateLimiter('t', 3, 1000, memory(), () => 0);
    const r = [await allow('ip'), await allow('ip'), await allow('ip'), await allow('ip')];
    expect(r).toEqual([true, true, true, false]);
  });
  it('tracks keys and limiter names independently', async () => {
    const hit = memory();
    const a = createRateLimiter('a', 1, 1000, hit, () => 0);
    const b = createRateLimiter('b', 1, 1000, hit, () => 0);
    expect(await a('x')).toBe(true);
    expect(await a('y')).toBe(true);
    expect(await a('x')).toBe(false);
    expect(await b('x')).toBe(true);
  });
  it('allows again when the next window starts', async () => {
    let t = 0;
    const allow = createRateLimiter('t', 1, 1000, memory(), () => t);
    expect(await allow('ip')).toBe(true);
    t = 999;
    expect(await allow('ip')).toBe(false);
    t = 1000;
    expect(await allow('ip')).toBe(true);
  });
});
