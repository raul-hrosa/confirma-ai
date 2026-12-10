import { describe, expect, it } from 'vitest';
import { parsePriceToCents } from './validation';
import { maskMoney, maskPhone } from './masks';

describe('maskPhone', () => {
  it('formats progressively', () => {
    expect(maskPhone('')).toBe('');
    expect(maskPhone('1')).toBe('(1');
    expect(maskPhone('11')).toBe('(11');
    expect(maskPhone('119')).toBe('(11) 9');
    expect(maskPhone('119123')).toBe('(11) 9123');
    expect(maskPhone('11912345')).toBe('(11) 9123-45');
    expect(maskPhone('11912345678')).toBe('(11) 91234-5678');
  });
  it('formats a landline with 10 digits', () => {
    expect(maskPhone('1112345678')).toBe('(11) 1234-5678');
  });
  it('ignores non-digits and extra digits', () => {
    expect(maskPhone('(11) 91234-5678 99')).toBe('(11) 91234-5678');
    expect(maskPhone('abc')).toBe('');
  });
  it('drops a pasted country code', () => {
    expect(maskPhone('+55 11 91234-5678')).toBe('(11) 91234-5678');
    expect(maskPhone('5511912345678')).toBe('(11) 91234-5678');
  });
  it('is stable when applied twice', () => {
    expect(maskPhone(maskPhone('11912345678'))).toBe('(11) 91234-5678');
  });
});

describe('maskMoney', () => {
  it('fills from the right', () => {
    expect(maskMoney('')).toBe('');
    expect(maskMoney('0')).toBe('');
    expect(maskMoney('5')).toBe('0,05');
    expect(maskMoney('50')).toBe('0,50');
    expect(maskMoney('8000')).toBe('80,00');
    expect(maskMoney('123456')).toBe('1234,56');
  });
  it('is stable when applied twice and limits the size', () => {
    expect(maskMoney(maskMoney('8000'))).toBe('80,00');
    expect(maskMoney('1234567890')).toBe('123456,78');
  });
  it('always produces something parsePriceToCents accepts', () => {
    for (const v of ['5', '8000', '123456', '99999999']) {
      expect(parsePriceToCents(maskMoney(v))).not.toBeUndefined();
    }
  });
});
