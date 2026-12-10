import { describe, expect, it } from 'vitest';
import { clientIpFrom, trustedHops } from './client-ip';

describe('clientIpFrom', () => {
  it('ignores the header when no proxy is trusted', () => {
    expect(clientIpFrom('1.2.3.4', 0)).toBe('unknown');
  });
  it('takes the entry added by the one trusted proxy, not what the client sent', () => {
    // The client forged "6.6.6.6"; the proxy appended the address it really saw.
    expect(clientIpFrom('6.6.6.6, 203.0.113.9', 1)).toBe('203.0.113.9');
  });
  it('counts from the right with several proxies', () => {
    expect(clientIpFrom('6.6.6.6, 203.0.113.9, 10.0.0.2', 2)).toBe('203.0.113.9');
  });
  it('falls back when the list is shorter than the hops, or missing', () => {
    expect(clientIpFrom('203.0.113.9', 2)).toBe('unknown');
    expect(clientIpFrom(null, 1)).toBe('unknown');
  });
  it('accepts IPv6 and rejects garbage', () => {
    expect(clientIpFrom('2001:db8::1', 1)).toBe('2001:db8::1');
    expect(clientIpFrom('<script>', 1)).toBe('unknown');
  });
  it('reads TRUSTED_PROXY_HOPS safely', () => {
    expect(trustedHops({ TRUSTED_PROXY_HOPS: '1' })).toBe(1);
    expect(trustedHops({ TRUSTED_PROXY_HOPS: 'x' })).toBe(0);
    expect(trustedHops({ TRUSTED_PROXY_HOPS: '-1' })).toBe(0);
    expect(trustedHops({})).toBe(0);
  });
});
