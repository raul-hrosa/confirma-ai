import { describe, expect, it } from 'vitest';
import {
  emailSchema,
  handleSchema,
  parsePriceToCents,
  settingsSchema,
  signupSchema,
} from './validation';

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

describe('parsePriceToCents', () => {
  it.each([
    ['80', 8000],
    ['80,5', 8050],
    ['80.50', 8050],
    ['0,99', 99],
    ['', null],
    ['  ', null],
  ])('parses %j', (input, expected) => expect(parsePriceToCents(input)).toBe(expected));
  it.each(['abc', '-5', '1,234', '1e3', '1.2.3'])('rejects %j', (input) =>
    expect(parsePriceToCents(input)).toBeUndefined(),
  );
});

describe('settingsSchema', () => {
  const ok = {
    name: 'Ana',
    timezone: 'America/Sao_Paulo',
    cancelNoticeHours: '24',
    bookingNoticeHours: '2',
    maxHorizonDays: '60',
  };
  it('coerces numeric form strings', () => {
    expect(settingsSchema.parse(ok)).toMatchObject({ cancelNoticeHours: 24, maxHorizonDays: 60 });
  });
  it('rejects an invalid timezone', () => {
    expect(settingsSchema.safeParse({ ...ok, timezone: 'Mars/Base' }).success).toBe(false);
  });
  it.each([
    { cancelNoticeHours: '-1' },
    { cancelNoticeHours: '169' },
    { maxHorizonDays: '0' },
    { maxHorizonDays: '366' },
    { bookingNoticeHours: '1.5' },
  ])('rejects out-of-range %j', (patch) => {
    expect(settingsSchema.safeParse({ ...ok, ...patch }).success).toBe(false);
  });
});
