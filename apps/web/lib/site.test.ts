import { describe, expect, it } from 'vitest';
import { DEFAULT_TIMEZONE } from './site';

describe('site config', () => {
  it('defaults to the Brazilian timezone required by the spec', () => {
    expect(DEFAULT_TIMEZONE).toBe('America/Sao_Paulo');
  });
});
