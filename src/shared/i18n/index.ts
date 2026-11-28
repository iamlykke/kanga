// Hermes may lack Intl.PluralRules; the polyfill only installs itself when it's missing.
import 'intl-pluralrules';

import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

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

/** «ноябре», for «Потрачено в ноябре». */
export function monthPrepositional(date: IsoDate): string {
  return i18n.t(`months.prepositional.${monthKey(date)}`);
}
