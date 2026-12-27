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

  it('shrinks a long amount to the width left by the currency, large system text included', () => {
    for (const window of [small, usual, { ...small, fontScale: 1.3 }]) {
      for (const value of ['139791,37', '999999999,99']) {
        const width = value.length * 0.62 * heroFontSize(value, window) * window.fontScale;
        expect(width + 60 * window.fontScale + 40).toBeLessThanOrEqual(window.width);
      }
    }
  });
});
