import { describe, expect, it } from '@jest/globals';

import { heroFontSize } from './amountSize';

const small = { width: 360, height: 640, fontScale: 1 };
const usual = { width: 412, height: 915, fontScale: 1 };

describe('heroFontSize', () => {
  it('keeps the full size for everyday amounts', () => {
    expect(heroFontSize('', usual)).toBe(64);
    expect(heroFontSize('1250,50', usual)).toBe(64);
  });

  it('is smaller on a low screen', () => expect(heroFontSize('690', small)).toBe(48));

  it('shrinks a long amount, more so with large system text', () => {
    const size = heroFontSize('139791,37', small);
    expect(size).toBeLessThan(48);
    expect(heroFontSize('999999999,99', small)).toBeLessThan(size);
    expect(heroFontSize('139791,37', { ...small, fontScale: 1.3 })).toBeLessThan(size);
  });
});
