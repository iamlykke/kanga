import { addDays, daysInMonth, parseIsoDate, toIsoDate, type IsoDate } from './dates';

export type Period = 'week' | 'month' | 'year';

/**
 * The next occurrence one period after `date`.
 *
 * Monthly and yearly payments keep their `anchorDay`: a payment set for the 31st falls on the
 * last day of shorter months (Feb 28/29, Apr 30) and returns to the 31st when the month allows,
 * instead of drifting to the 28th forever.
 */
export function addPeriod(date: IsoDate, period: Period, anchorDay: number): IsoDate {
  if (period === 'week') return addDays(date, 7);

  const current = parseIsoDate(date);
  const monthsToAdd = period === 'month' ? 1 : 12;
  const target = new Date(current.getFullYear(), current.getMonth() + monthsToAdd, 1);
  const year = target.getFullYear();
  const month = target.getMonth();
  return toIsoDate(new Date(year, month, Math.min(anchorDay, daysInMonth(year, month))));
}

/**
 * Moves an overdue `nextDate` forward by whole periods until it is today or later.
 * Skipped occurrences are not reported: recurring payments only remind.
 */
export function rollForward(
  nextDate: IsoDate,
  period: Period,
  anchorDay: number,
  todayDate: IsoDate,
): IsoDate {
  let date = nextDate;
  while (date < todayDate) {
    date = addPeriod(date, period, anchorDay);
  }
  return date;
}

/** `count` upcoming occurrences starting at `from` (inclusive), for scheduling reminders. */
export function nextOccurrences(
  from: IsoDate,
  period: Period,
  anchorDay: number,
  count: number,
): IsoDate[] {
  const dates: IsoDate[] = [];
  let date = from;
  for (let i = 0; i < count; i++) {
    dates.push(date);
    date = addPeriod(date, period, anchorDay);
  }
  return dates;
}
