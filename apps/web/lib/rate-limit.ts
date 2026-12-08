/**
 * Best-effort in-memory sliding window limiter, keyed by string (e.g. IP).
 * Per-instance only: on serverless it limits bursts, not a distributed attacker.
 * Per-email limits are enforced in the database (see lib/auth.ts).
 */
export function createRateLimiter(max: number, windowMs: number, now: () => number = Date.now) {
  const hits = new Map<string, number[]>();
  return function allow(key: string): boolean {
    const t = now();
    const recent = (hits.get(key) ?? []).filter((x) => t - x < windowMs);
    if (recent.length >= max) {
      hits.set(key, recent);
      return false;
    }
    recent.push(t);
    hits.set(key, recent);
    return true;
  };
}
