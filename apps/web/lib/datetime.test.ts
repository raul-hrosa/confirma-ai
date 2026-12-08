import { describe, expect, it } from 'vitest';
import { formatLocal, localInputToUtc } from './datetime';

describe('localInputToUtc', () => {
  it('converts São Paulo local time to UTC', () => {
    expect(localInputToUtc('2026-03-02T09:00', 'America/Sao_Paulo')?.toISOString()).toBe(
      '2026-03-02T12:00:00.000Z',
    );
  });
  it('uses the given timezone', () => {
    expect(localInputToUtc('2026-03-02T09:00', 'America/Manaus')?.toISOString()).toBe(
      '2026-03-02T13:00:00.000Z',
    );
  });
  it('returns null for garbage', () => {
    expect(localInputToUtc('nope', 'America/Sao_Paulo')).toBeNull();
    expect(localInputToUtc('', 'America/Sao_Paulo')).toBeNull();
  });
});

describe('formatLocal', () => {
  it('formats in the professional timezone', () => {
    expect(formatLocal(new Date('2026-03-02T12:00:00Z'), 'America/Sao_Paulo')).toBe(
      '02/03/2026 09:00',
    );
  });
});
