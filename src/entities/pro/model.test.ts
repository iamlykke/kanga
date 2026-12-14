import { describe, expect, it } from '@jest/globals';

import {
  canAddWallet,
  effectiveAccent,
  FREE_WALLET_LIMIT,
  isAccentOpen,
  qualifiesForEarlyPro,
} from './model';

describe('qualifiesForEarlyPro', () => {
  const cutoff = new Date('2027-03-01T00:00:00Z');

  it('gives Pro to every install while there is no paid version', () => {
    expect(qualifiesForEarlyPro(null, null)).toBe(true);
    expect(qualifiesForEarlyPro(new Date('2030-01-01'), null)).toBe(true);
  });

  it('gives Pro to installs before the cutoff only', () => {
    expect(qualifiesForEarlyPro(new Date('2027-02-28T23:59:59Z'), cutoff)).toBe(true);
    expect(qualifiesForEarlyPro(cutoff, cutoff)).toBe(false);
    expect(qualifiesForEarlyPro(new Date('2027-05-01'), cutoff)).toBe(false);
  });

  it('gives nothing when the install time is unknown', () => {
    expect(qualifiesForEarlyPro(null, cutoff)).toBe(false);
    expect(qualifiesForEarlyPro(new Date('nonsense'), cutoff)).toBe(false);
  });
});

describe('canAddWallet', () => {
  it('stops a free user at the limit and keeps Pro unlimited', () => {
    expect(canAddWallet(FREE_WALLET_LIMIT - 1, false)).toBe(true);
    expect(canAddWallet(FREE_WALLET_LIMIT, false)).toBe(false);
    expect(canAddWallet(FREE_WALLET_LIMIT + 2, false)).toBe(false);
    expect(canAddWallet(50, true)).toBe(true);
  });
});

describe('accents', () => {
  it('keeps the three original colours free', () => {
    expect(isAccentOpen('clay', false)).toBe(true);
    expect(isAccentOpen('violet', false)).toBe(true);
    expect(isAccentOpen('brown', false)).toBe(true);
    expect(isAccentOpen('blue', false)).toBe(false);
    expect(isAccentOpen('blue', true)).toBe(true);
  });

  it('draws a Pro colour without Pro as the default', () => {
    expect(effectiveAccent('berry', false)).toBe('clay');
    expect(effectiveAccent('berry', true)).toBe('berry');
    expect(effectiveAccent('violet', false)).toBe('violet');
  });
});
