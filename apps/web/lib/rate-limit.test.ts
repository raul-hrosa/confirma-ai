import { describe, expect, it } from 'vitest';
import { createRateLimiter } from './rate-limit';

describe('createRateLimiter', () => {
  it('allows up to max hits per window, then blocks', () => {
    const allow = createRateLimiter(3, 1000, () => 0);
    expect([allow('ip'), allow('ip'), allow('ip'), allow('ip')]).toEqual([true, true, true, false]);
  });
  it('tracks keys independently', () => {
    const allow = createRateLimiter(1, 1000, () => 0);
    expect(allow('a')).toBe(true);
    expect(allow('b')).toBe(true);
    expect(allow('a')).toBe(false);
  });
  it('allows again after the window passes', () => {
    let t = 0;
    const allow = createRateLimiter(1, 1000, () => t);
    expect(allow('ip')).toBe(true);
    t = 999;
    expect(allow('ip')).toBe(false);
    t = 1000;
    expect(allow('ip')).toBe(true);
  });
});
