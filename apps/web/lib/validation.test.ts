import { describe, expect, it } from 'vitest';
import { emailSchema, handleSchema, signupSchema } from './validation';

describe('emailSchema', () => {
  it('normalizes case and whitespace', () => {
    expect(emailSchema.parse('  Ana@Example.COM ')).toBe('ana@example.com');
  });
  it('rejects invalid emails', () => {
    expect(emailSchema.safeParse('not-an-email').success).toBe(false);
    expect(emailSchema.safeParse('').success).toBe(false);
  });
});

describe('handleSchema', () => {
  it('accepts valid handles and lowercases them', () => {
    expect(handleSchema.parse('Ana-Silva')).toBe('ana-silva');
    expect(handleSchema.parse('abc')).toBe('abc');
  });
  it.each(['ab', '-ana', 'ana-', 'ana silva', 'ana_silva', 'ana--silva', 'a'.repeat(31), 'ânia'])(
    'rejects %s',
    (h) => expect(handleSchema.safeParse(h).success).toBe(false),
  );
  it.each(['painel', 'api', 'entrar', 'admin'])('rejects reserved handle %s', (h) =>
    expect(handleSchema.safeParse(h).success).toBe(false),
  );
});

describe('signupSchema', () => {
  it('validates a full payload', () => {
    const r = signupSchema.parse({ name: ' Ana ', handle: 'ana-silva', email: 'A@b.co' });
    expect(r).toEqual({ name: 'Ana', handle: 'ana-silva', email: 'a@b.co' });
  });
  it('rejects a missing name', () => {
    expect(signupSchema.safeParse({ name: '', handle: 'ana', email: 'a@b.co' }).success).toBe(
      false,
    );
  });
});
