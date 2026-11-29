// Hermes may lack Intl.PluralRules; the polyfill only installs itself when it's missing.
import 'intl-pluralrules';

import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import type { CurrencyCode } from '@/shared/lib/currency';
import type { IsoDate } from '@/shared/lib/dates';
import { monthIndex, parseIsoDate } from '@/shared/lib/dates';

import { ru } from './ru';

/**
 * Russian only in the MVP. Adding English later means an `en` resource here and picking the
 * language from `expo-localization`'s `getLocales()`; screens stay untouched.
 */
export const SUPPORTED_LANGUAGES = ['ru'] as const;

export const i18n = createInstance();

void i18n.use(initReactI18next).init({
  lng: 'ru',
  fallbackLng: 'ru',
  supportedLngs: SUPPORTED_LANGUAGES,
  resources: { ru: { translation: ru } },
  interpolation: { escapeValue: false },
  // Resources are bundled, so init is synchronous and t() works right after import.
  initAsync: false,
});

type MonthKey = keyof (typeof ru)['months']['genitive'];

function monthKey(date: IsoDate): MonthKey {
  return String(monthIndex(date)) as MonthKey;
}

/** «28 ноября» */
export function formatDayMonth(date: IsoDate): string {
  return i18n.t('date.dayMonth', {
    day: parseIsoDate(date).getDate(),
    month: i18n.t(`months.genitive.${monthKey(date)}`),
  });
}

/**
 * Form schemas carry i18n keys as zod messages («errors.nameRequired»). This turns such a
 * message into text, and shows nothing for messages that aren't one of our keys.
 */
export function errorText(message: string | undefined): string | undefined {
  if (!message || !message.startsWith('errors.') || !i18n.exists(message)) return undefined;
  return i18n.t(message as `errors.${keyof (typeof ru)['errors']}`);
}

/** Russian name of a currency; i18n.test.ts checks that every supported code has one. */
export function currencyName(code: CurrencyCode): string {
  return i18n.t(`currency.${code as keyof (typeof ru)['currency']}`);
}

/** Currencies whose code or Russian name contains the query; all of them for an empty query. */
export function searchCurrencies(codes: readonly CurrencyCode[], query: string): CurrencyCode[] {
  const q = query.trim().toLocaleLowerCase('ru');
  if (q === '') return [...codes];
  return codes.filter(
    (code) =>
      code.toLowerCase().includes(q) || currencyName(code).toLocaleLowerCase('ru').includes(q),
  );
}

/** «ноябре», for «Потрачено в ноябре». */
export function monthPrepositional(date: IsoDate): string {
  return i18n.t(`months.prepositional.${monthKey(date)}`);
}
