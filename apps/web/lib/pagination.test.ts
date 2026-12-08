import { describe, expect, it } from 'vitest';
import { pageWindow, parsePage } from './pagination';

describe('parsePage', () => {
  it('defaults to 1 for missing or invalid values', () => {
    for (const v of [undefined, '', 'abc', '0', '-2', '1.5', '99999999'])
      expect(parsePage(v)).toBe(1);
  });
  it('accepts positive integers', () => expect(parsePage('3')).toBe(3));
});

describe('pageWindow', () => {
  it('shows all pages when few', () => expect(pageWindow(2, 3)).toEqual([1, 2, 3]));
  it('adds gaps around the window', () =>
    expect(pageWindow(5, 10)).toEqual([1, null, 4, 5, 6, null, 10]));
  it('keeps first and last without gap when adjacent', () =>
    expect(pageWindow(2, 5)).toEqual([1, 2, 3, null, 5]));
});
