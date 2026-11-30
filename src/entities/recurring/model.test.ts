import { describe, expect, it } from '@jest/globals';

import { asCurrencyCode } from '@/shared/lib/currency';
import { asIsoDate } from '@/shared/lib/dates';

import { recurringFormSchema, upcomingReminders } from './model';

const spotify = {
  nextDate: asIsoDate('2026-12-04'),
  period: 'month' as const,
  anchorDay: 4,
  remindDaysBefore: 1,
};

describe('upcomingReminders', () => {
  // spec US6, scenario 1: due 4 December, remind 1 day before → 3 December, 10:00.
  it('schedules the next three occurrences a day ahead at 10:00', () => {
    const reminders = upcomingReminders(spotify, new Date(2026, 10, 29, 12));
    expect(reminders.map((r) => r.paymentDate)).toEqual(['2026-12-04', '2027-01-04', '2027-02-04']);
    expect(reminders[0]?.fireAt).toEqual(new Date(2026, 11, 3, 10, 0, 0, 0));
  });

  it('drops reminders whose time has passed', () => {
    const reminders = upcomingReminders(spotify, new Date(2026, 11, 3, 11));
    expect(reminders.map((r) => r.paymentDate)).toEqual(['2027-01-04', '2027-02-04']);
  });

  it('fires on the payment day itself when remindDaysBefore is 0', () =>
    expect(
      upcomingReminders({ ...spotify, remindDaysBefore: 0 }, new Date(2026, 11, 4, 9))[0]?.fireAt,
    ).toEqual(new Date(2026, 11, 4, 10, 0, 0, 0)));
});

describe('recurringFormSchema', () => {
  const base = {
    name: 'Spotify',
    color: 'green',
    amount: '599',
    currency: asCurrencyCode('RSD'),
    period: 'month',
    nextDate: asIsoDate('2026-12-04'),
    remindDaysBefore: 1,
    autoDebit: false,
    walletId: null,
    categoryId: null,
  };

  it('accepts «Spotify, 599 RSD, месяц, за 1 день»', () =>
    expect(recurringFormSchema.safeParse(base).success).toBe(true));

  it('rejects a reminder outside 0/1/3/7 days', () =>
    expect(recurringFormSchema.safeParse({ ...base, remindDaysBefore: 2 }).success).toBe(false));

  it('rejects a zero amount', () =>
    expect(recurringFormSchema.safeParse({ ...base, amount: '0' }).success).toBe(false));

  it('needs a wallet and a category when it is debited by itself', () => {
    expect(recurringFormSchema.safeParse({ ...base, autoDebit: true }).success).toBe(false);
    expect(
      recurringFormSchema.safeParse({
        ...base,
        autoDebit: true,
        walletId: 'w1',
        categoryId: 'subscriptions',
      }).success,
    ).toBe(true);
  });
});
