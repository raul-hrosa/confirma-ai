import { describe, expect, it } from 'vitest';
import { normalizePhone } from '../src/telefone';

describe('normalizePhone', () => {
  it.each([
    ['(11) 91234-5678', '+5511912345678'],
    ['11912345678', '+5511912345678'],
    ['+55 11 91234-5678', '+5511912345678'],
    ['5511912345678', '+5511912345678'],
    ['(11) 3123-4567', '+551131234567'],
    ['+1 415 555 2671', '+14155552671'],
  ])('normalizes %s', (input, expected) => expect(normalizePhone(input)).toBe(expected));

  it.each(['', 'abc', '123', '(00) 91234-5678', '(11) 81234-5678x9', '119123456789012345'])(
    'rejects %j',
    (input) => expect(normalizePhone(input)).toBeNull(),
  );

  it('rejects Brazilian mobile numbers without the leading 9', () => {
    expect(normalizePhone('(11) 81234-5678')).toBeNull();
  });
});
