import { getLocales } from 'expo-localization';
import { z } from 'zod';

import { asCurrencyCode, isCurrencyCode, type CurrencyCode } from '@/shared/lib/currency';
import { currencyCodeSchema } from '@/shared/lib/zod';
import { ACCENTS, type Accent } from '@/shared/theme/tokens';

export const REMIND_DAYS_OPTIONS = [0, 1, 3, 7] as const;
export type RemindDaysBefore = (typeof REMIND_DAYS_OPTIONS)[number];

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
  /** Backup folder picked through Android's Storage Access Framework; this phone only. */
  backupDirUri: z.string().nullable().catch(null),
  /** «Автокопия раз в неделю». */
  autoBackup: z.boolean().catch(true),
  /** ISO time of the last copy written to the folder or shared. */
  lastBackupAt: z.string().nullable().catch(null),
  /** The folder stopped being writable (removed, permission revoked). */
  backupError: z.boolean().catch(false),
});

/** Fields that describe this phone's backup setup: never copied into a backup or restored. */
export const DEVICE_ONLY_SETTINGS = [
  'backupDirUri',
  'autoBackup',
  'lastBackupAt',
  'backupError',
  'lastUsedWalletId',
] as const;

export type Settings = z.infer<typeof settingsSchema>;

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
    backupDirUri: null,
    autoBackup: true,
    lastBackupAt: null,
    backupError: false,
  };
}

/** Keeps the base currency first and always present in «Мои валюты» (FR-025a). */
export function withBaseFirst(base: CurrencyCode, currencies: readonly CurrencyCode[]) {
  return [base, ...currencies.filter((c) => c !== base)];
}
