/**
 * The locale used to format numbers and money, set by i18n when the language changes. Kept
 * here, not in i18n, so `money.ts` stays a plain library without UI imports.
 */
let current = 'ru-RU';

export function appLocale(): string {
  return current;
}

export function setAppLocale(locale: string): void {
  current = locale;
}
