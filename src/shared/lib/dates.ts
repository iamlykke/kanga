/**
 * Calendar dates without time, as "YYYY-MM-DD" strings in local time. ISO strings compare
 * correctly with < and >, which keeps sorting and SQL range queries simple.
 */
export type IsoDate = string & { readonly __brand: 'IsoDate' };

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

const pad = (n: number) => String(n).padStart(2, '0');

export function toIsoDate(date: Date): IsoDate {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` as IsoDate;
}

export function isIsoDate(value: string): value is IsoDate {
  const match = ISO_DATE_RE.exec(value);
  if (!match) return false;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

export function asIsoDate(value: string): IsoDate {
  if (!isIsoDate(value)) throw new Error(`Invalid date: ${value}`);
  return value;
}

/** Parses to a local-midnight Date. */
export function parseIsoDate(date: IsoDate): Date {
  const [y = 0, m = 1, d = 1] = date.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function today(now: Date = new Date()): IsoDate {
  return toIsoDate(now);
}

export function addDays(date: IsoDate, days: number): IsoDate {
  const d = parseIsoDate(date);
  d.setDate(d.getDate() + days);
  return toIsoDate(d);
}

export function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

/** First and last day of the month that contains `date`, for range queries. */
export function monthRange(date: IsoDate): { start: IsoDate; end: IsoDate } {
  const d = parseIsoDate(date);
  const year = d.getFullYear();
  const month = d.getMonth();
  return {
    start: toIsoDate(new Date(year, month, 1)),
    end: toIsoDate(new Date(year, month, daysInMonth(year, month))),
  };
}

/** The same day a month earlier, clamped to that month's length: 31 Mar → 28/29 Feb. */
export function sameDayLastMonth(date: IsoDate): IsoDate {
  const d = parseIsoDate(date);
  const year = d.getMonth() === 0 ? d.getFullYear() - 1 : d.getFullYear();
  const month = (d.getMonth() + 11) % 12;
  return toIsoDate(new Date(year, month, Math.min(d.getDate(), daysInMonth(year, month))));
}

export function isSameMonth(a: IsoDate, b: IsoDate): boolean {
  return a.slice(0, 7) === b.slice(0, 7);
}

/** Month index 0–11; the UI turns it into «ноябре» and the like through i18n. */
export function monthIndex(date: IsoDate): number {
  return parseIsoDate(date).getMonth();
}

/** Kind of label for a day header; the UI renders it through i18n. */
export type DayLabel = { kind: 'today' } | { kind: 'yesterday' } | { kind: 'date'; date: IsoDate };

export function dayLabel(date: IsoDate, todayDate: IsoDate): DayLabel {
  if (date === todayDate) return { kind: 'today' };
  if (date === addDays(todayDate, -1)) return { kind: 'yesterday' };
  return { kind: 'date', date };
}
