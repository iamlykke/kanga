import { getLocales } from 'expo-localization';
import { z } from 'zod';

import { asCurrencyCode, isCurrencyCode, type CurrencyCode } from '@/shared/lib/currency';
import { currencyCodeSchema } from '@/shared/lib/zod';
import { ACCENTS, type Accent } from '@/shared/theme/tokens';

export const REMIND_DAYS_OPTIONS = [0, 1, 3, 7] as const;
export type RemindDaysBefore = (typeof REMIND_DAYS_OPTIONS)[number];

/** «Напоминать о сверке»: off (0), or this many days after the last reconciliation. */
export const RECONCILE_REMIND_OPTIONS = [0, 3, 7] as const;
export type ReconcileRemindDays = (typeof RECONCILE_REMIND_OPTIONS)[number];

/** data-model.md, Settings. */
export const settingsSchema = z.object({
  baseCurrency: currencyCodeSchema,
  /** Whether the user picked the base currency, or it is still the locale default. */
  baseCurrencyChosen: z.boolean(),
  myCurrencies: z.array(currencyCodeSchema).min(1),
  defaultRemindDaysBefore: z.union(REMIND_DAYS_OPTIONS.map((n) => z.literal(n))),
  lastUsedWalletId: z.string().nullable(),
  /** «Акцентный цвет». Settings saved before it existed fall back to violet instead of failing. */
  accent: z.enum(ACCENTS as [Accent, ...Accent[]]).catch('clay'),
  /** «Язык»: «system» follows the phone. Older saved settings fall back to it. */
  language: z.enum(['system', 'ru', 'en']).catch('system'),
  /** «Открывать приложение на»: the tab shown at launch. Older settings open on «Траты». */
  startTab: z.enum(['home', 'wallets']).catch('home'),
  /** «Учитывать сверки как траты»: balance corrections down count as spending on Home. On for new
   * installs; settings saved before that keep their value, and a broken one falls back to off. */
  countDecreases: z.boolean().catch(false),
  /** «Напоминать о сверке». Settings saved before it existed get the default, 3 days. */
  reconcileRemindDays: z.union(RECONCILE_REMIND_OPTIONS.map((n) => z.literal(n))).catch(3),
  /** ISO time of the last reconciliation or new wallet: the reminder counts from it. */
  lastReconciledAt: z.string().nullable().catch(null),
  /** Backup folder picked through Android's Storage Access Framework; this phone only. */
  backupDirUri: z.string().nullable().catch(null),
  /** «Автокопия раз в неделю». */
  autoBackup: z.boolean().catch(true),
  /** ISO time of the last copy written to the folder or shared. */
  lastBackupAt: z.string().nullable().catch(null),
  /** The folder stopped being writable (removed, permission revoked). */
  backupError: z.boolean().catch(false),
  /** Kanga Pro for installs from before the paid version (entities/pro). Goes into backups. */
  earlyPro: z.boolean().catch(false),
  /** RuStore: may ads follow the user's interests. Null until they answer; no ads load before. */
  adsByInterest: z.boolean().nullable().catch(null),
  /** RuStore: may usage statistics be sent. Null until they answer; nothing is sent before. */
  usageStats: z.boolean().nullable().catch(null),
});

/** This phone's backup setup, and answers that belong to this install: never copied into a backup or restored. */
export const DEVICE_ONLY_SETTINGS = [
  'backupDirUri',
  'autoBackup',
  'lastBackupAt',
  'backupError',
  'lastUsedWalletId',
  'lastReconciledAt',
  'adsByInterest',
  'usageStats',
] as const;

export type Settings = z.infer<typeof settingsSchema>;

/** Every schema field, so a new setting can't be left out of what's saved on the phone. */
export function persistedSettings(state: Settings): Settings {
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(settingsSchema.shape)) out[key] = state[key as keyof Settings];
  return out as Settings;
}

/** The phone's regional currency if we support it, otherwise euros. */
export function localeCurrency(): CurrencyCode {
  const code = getLocales()[0]?.currencyCode;
  return code && isCurrencyCode(code) ? code : asCurrencyCode('EUR');
}

export function defaultSettings(base: CurrencyCode = localeCurrency()): Settings {
  return {
    baseCurrency: base,
    baseCurrencyChosen: false,
    myCurrencies: [base],
    defaultRemindDaysBefore: 1,
    lastUsedWalletId: null,
    accent: 'clay',
    language: 'system',
    startTab: 'home',
    countDecreases: true,
    reconcileRemindDays: 3,
    lastReconciledAt: null,
    backupDirUri: null,
    autoBackup: true,
    lastBackupAt: null,
    backupError: false,
    earlyPro: false,
    adsByInterest: null,
    usageStats: null,
  };
}

/** Keeps the base currency first and always present in «Мои валюты» (FR-025a). */
export function withBaseFirst(base: CurrencyCode, currencies: readonly CurrencyCode[]) {
  return [base, ...currencies.filter((c) => c !== base)];
}
