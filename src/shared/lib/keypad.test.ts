import { describe, expect, it } from '@jest/globals';

import { applyKey } from './keypad';

const press = (keys: Parameters<typeof applyKey>[1][], digits = 2, value = '') =>
  keys.reduce((v, k) => applyKey(v, k, digits, ','), value);

describe('applyKey', () => {
  it('types digits', () => expect(press(['1', '2', '5', '0'])).toBe('1250'));
  it('replaces a lone zero', () => expect(press(['0', '7'])).toBe('7'));
  it('starts a fraction with 0,', () => expect(press(['decimal', '5'])).toBe('0,5'));
  it('takes one decimal mark only', () => expect(press(['1', 'decimal', 'decimal'])).toBe('1,'));
  it('caps the cents at the currency digits', () =>
    expect(press(['1', 'decimal', '9', '9', '9'])).toBe('1,99'));
  it('ignores the mark for whole currencies', () =>
    expect(press(['1', 'decimal', '5'], 0)).toBe('15'));
  it('deletes the last character', () => expect(press(['back'], 2, '12,5')).toBe('12,'));
  it('keeps a value edited elsewhere with a dot', () =>
    expect(press(['9', '9'], 2, '1.5')).toBe('1.59'));
  it('caps whole digits', () => expect(press(['1'], 2, '123456789')).toBe('123456789'));
});
