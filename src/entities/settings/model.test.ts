import { describe, expect, it } from '@jest/globals';

import { asCurrencyCode } from '@/shared/lib/currency';

import { defaultSettings, persistedSettings, settingsSchema, withBaseFirst } from './model';

const RSD = asCurrencyCode('RSD');
const EUR = asCurrencyCode('EUR');
const RUB = asCurrencyCode('RUB');

describe('withBaseFirst', () => {
  it('puts the base currency first', () =>
    expect(withBaseFirst(RSD, [EUR, RSD])).toEqual([RSD, EUR]));
  it('adds a missing base currency', () => expect(withBaseFirst(RUB, [EUR])).toEqual([RUB, EUR]));
});

describe('settingsSchema', () => {
  it('accepts the defaults', () =>
    expect(settingsSchema.safeParse(defaultSettings(RSD)).success).toBe(true));

  it('rejects an unknown currency', () =>
    expect(settingsSchema.safeParse({ ...defaultSettings(RSD), baseCurrency: 'XXX' }).success).toBe(
      false,
    ));

  it('rejects an unsupported reminder offset', () =>
    expect(
      settingsSchema.safeParse({ ...defaultSettings(RSD), defaultRemindDaysBefore: 2 }).success,
    ).toBe(false));
});

describe('persistedSettings', () => {
  it('saves every setting, so a new one is never lost on restart', () => {
    const state = { ...defaultSettings(RSD), reconcileRemindDays: 7 as const, earlyPro: true };
    const saved = persistedSettings({ ...state, extra: () => undefined } as typeof state);
    expect(Object.keys(saved).sort()).toEqual(Object.keys(settingsSchema.shape).sort());
    expect(saved.reconcileRemindDays).toBe(7);
    expect(saved.earlyPro).toBe(true);
  });

  it('falls back to no Pro for settings saved before it existed', () => {
    const { earlyPro: _, ...old } = defaultSettings(RSD);
    expect(settingsSchema.parse(old).earlyPro).toBe(false);
  });
});
