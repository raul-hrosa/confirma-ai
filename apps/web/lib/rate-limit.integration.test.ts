// Integration test (needs migrated Postgres). Run with `pnpm test:integration`.
import { afterAll, describe, expect, it } from 'vitest';
import { prisma } from './db';
import { createRateLimiter } from './rate-limit';

const name = `it-${Math.random().toString(36).slice(2, 10)}`;

afterAll(async () => {
  await prisma.rateLimit.deleteMany({ where: { key: { startsWith: `${name}:` } } });
  await prisma.$disconnect();
});

describe('rate limit in the database', () => {
  it('blocks after max hits, even when requests arrive at the same time', async () => {
    const allow = createRateLimiter(name, 5, 60_000);
    const results = await Promise.all(Array.from({ length: 12 }, () => allow('1.2.3.4')));
    expect(results.filter(Boolean)).toHaveLength(5);
    expect(await allow('9.9.9.9')).toBe(true);
  });
  it('survives a new limiter instance (as after a restart)', async () => {
    const first = createRateLimiter(`${name}b`, 1, 60_000);
    expect(await first('ip')).toBe(true);
    const afterRestart = createRateLimiter(`${name}b`, 1, 60_000);
    expect(await afterRestart('ip')).toBe(false);
    await prisma.rateLimit.deleteMany({ where: { key: { startsWith: `${name}b:` } } });
  });
});
