// Hermes may lack Intl.PluralRules; the polyfill only installs itself when it's missing.
import 'intl-pluralrules';

import { getLocales } from 'expo-localization';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import type { CurrencyCode } from '@/shared/lib/currency';
import type { IsoDate } from '@/shared/lib/dates';
import { monthIndex, parseIsoDate } from '@/shared/lib/dates';
import { setAppLocale } from '@/shared/lib/locale';

import { en } from './en';
import { ru, type Resources } from './ru';

export const SUPPORTED_LANGUAGES = ['ru', 'en'] as const;
export type Language = (typeof SUPPORTED_LANGUAGES)[number];
/** What the user picked in settings; «system» follows the phone. */
export type LanguageChoice = Language | 'system';

/** Number and money formatting per language: «1 240 RSD» in Russian, «RSD 1,240» in English. */
const NUMBER_LOCALES: Record<Language, string> = { ru: 'ru-RU', en: 'en-GB' };

/** Russian if the phone is in Russian, English for every other language. */
export function systemLanguage(): Language {
  return getLocales()[0]?.languageCode === 'ru' ? 'ru' : 'en';
}

export function resolveLanguage(choice: LanguageChoice): Language {
  return choice === 'system' ? systemLanguage() : choice;
}

export const i18n = createInstance();

// Starts in Russian; the root layout switches to the user's language once settings load,
// before the first screen renders.
void i18n.use(initReactI18next).init({
  lng: 'ru',
  fallbackLng: 'ru',
  supportedLngs: SUPPORTED_LANGUAGES,
  resources: { ru: { translation: ru }, en: { translation: en } },
  interpolation: { escapeValue: false },
  // Resources are bundled, so init is synchronous and t() works right after import.
  initAsync: false,
});

/** Switches texts and number formatting together. */
export function applyLanguage(language: Language): void {
  setAppLocale(NUMBER_LOCALES[language]);
  if (i18n.language !== language) void i18n.changeLanguage(language);
}

const RESOURCES = { ru, en } as const;

type StarterId = keyof Resources['categories']['starter'];

/** A starter category's name in a given language, whatever the current one is. */
export function starterNameIn(language: Language, id: StarterId): string {
  return RESOURCES[language].categories.starter[id];
}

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

/** Name of a currency in the current language; i18n.test.ts checks every code has one. */
export function currencyName(code: CurrencyCode): string {
  return i18n.t(`currency.${code as keyof (typeof ru)['currency']}`);
}

/** Currencies whose code or name contains the query; all of them for an empty query. */
export function searchCurrencies(codes: readonly CurrencyCode[], query: string): CurrencyCode[] {
  const q = query.trim().toLocaleLowerCase(i18n.language);
  if (q === '') return [...codes];
  return codes.filter(
    (code) =>
      code.toLowerCase().includes(q) ||
      currencyName(code).toLocaleLowerCase(i18n.language).includes(q),
  );
}

/** «Ноябрь» for the month switcher; the year is added when it isn't the current one. */
export function monthTitle(date: IsoDate, todayDate: IsoDate): string {
  const name = i18n.t(`months.nominative.${monthKey(date)}`);
  return date.slice(0, 4) === todayDate.slice(0, 4) ? name : `${name} ${date.slice(0, 4)}`;
}

/** «ноябре» for «Потрачено в ноябре»; «November» in English. */
export function monthPrepositional(date: IsoDate): string {
  return i18n.t(`months.prepositional.${monthKey(date)}`);
}
