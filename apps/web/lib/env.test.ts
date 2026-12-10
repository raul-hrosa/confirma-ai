import { describe, expect, it } from 'vitest';
import { checkEnv } from './env';

const prod = {
  DATABASE_URL: 'postgresql://x',
  APP_SECRET: 'a'.repeat(32),
  APP_URL: 'https://agenda.example.com',
  RESEND_API_KEY: 're_x',
  EMAIL_FROM: 'Agenda <a@example.com>',
  CONTACT_EMAIL: 'privacidade@example.com',
  TRUSTED_PROXY_HOPS: '1',
};

describe('checkEnv', () => {
  it('accepts a complete production env', () => {
    expect(checkEnv(prod, true)).toEqual([]);
  });
  it('reports every missing variable in production', () => {
    expect(checkEnv({}, true)).toHaveLength(7);
  });
  it('requires https for APP_URL in production', () => {
    expect(checkEnv({ ...prod, APP_URL: 'http://agenda.example.com' }, true)).toHaveLength(1);
  });
  it('requires a trusted proxy count in production', () => {
    expect(checkEnv({ ...prod, TRUSTED_PROXY_HOPS: undefined }, true)).toHaveLength(1);
    expect(checkEnv({ ...prod, TRUSTED_PROXY_HOPS: '0' }, true)).toHaveLength(1);
    expect(checkEnv({ ...prod, TRUSTED_PROXY_HOPS: 'x' }, true)).toHaveLength(1);
  });
  it('rejects a short secret everywhere', () => {
    expect(checkEnv({ APP_SECRET: 'short' }, false)).toHaveLength(1);
  });
  it('does not demand production variables in development', () => {
    expect(checkEnv({}, false)).toEqual([]);
  });
});
