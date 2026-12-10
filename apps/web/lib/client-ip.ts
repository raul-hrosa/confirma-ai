/**
 * The client IP, for rate limits only (never for access control).
 *
 * X-Forwarded-For can be forged by the client, which only controls the LEFT side of the list.
 * Each trusted proxy appends the address it saw on the RIGHT, so with `hops` trusted proxies in
 * front of the app the real client is the `hops`-th entry from the right. Anything before that is
 * ignored. With hops = 0 (no trusted proxy) the header is not trusted at all.
 */
export function clientIpFrom(forwardedFor: string | null, hops: number): string {
  if (!Number.isInteger(hops) || hops < 1 || !forwardedFor) return 'unknown';
  const list = forwardedFor
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
  const ip = list[list.length - hops];
  return ip && /^[0-9a-fA-F:.]{2,45}$/.test(ip) ? ip : 'unknown';
}

export function trustedHops(env: Record<string, string | undefined> = process.env): number {
  const n = Number(env.TRUSTED_PROXY_HOPS ?? 0);
  return Number.isInteger(n) && n >= 0 ? n : 0;
}
