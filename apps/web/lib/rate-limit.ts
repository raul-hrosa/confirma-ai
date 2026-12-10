/**
 * Fixed-window rate limiter backed by Postgres, so the limit holds across restarts and across
 * several app instances. One counter per (name, key, window); the increment is a single atomic
 * upsert, so concurrent requests cannot slip past the limit.
 * Per-email limits are enforced separately in the database (see lib/auth.ts).
 */
export type HitFn = (key: string, windowStart: Date) => Promise<number>;

/** Adds one hit to the window's counter and returns the new count. */
async function dbHit(key: string, windowStart: Date): Promise<number> {
  const { prisma } = await import('./db');
  const rows = await prisma.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("key", "windowStart", "count")
    VALUES (${key}, ${windowStart}, 1)
    ON CONFLICT ("key", "windowStart") DO UPDATE SET "count" = "RateLimit"."count" + 1
    RETURNING "count"`;
  // Old windows are useless: sweep them now and then (about 1 call in 100).
  if (Math.random() < 0.01) {
    await prisma.$executeRaw`DELETE FROM "RateLimit" WHERE "windowStart" < now() - interval '1 day'`;
  }
  return Number(rows[0]?.count ?? 1);
}

export function createRateLimiter(
  name: string,
  max: number,
  windowMs: number,
  hit: HitFn = dbHit,
  now: () => number = Date.now,
) {
  return async function allow(key: string): Promise<boolean> {
    const windowStart = new Date(Math.floor(now() / windowMs) * windowMs);
    return (await hit(`${name}:${key}`, windowStart)) <= max;
  };
}
