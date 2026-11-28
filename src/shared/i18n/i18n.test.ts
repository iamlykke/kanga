import { describe, expect, it } from '@jest/globals';

import { asIsoDate } from '@/shared/lib/dates';

import { formatDayMonth, i18n, monthPrepositional } from './index';

describe('i18n', () => {
  it('formats day and month in the genitive', () =>
    expect(formatDayMonth(asIsoDate('2026-11-28'))).toBe('28 ноября'));

  it('gives the prepositional month', () =>
    expect(monthPrepositional(asIsoDate('2026-03-05'))).toBe('марте'));

  it.each([
    [1, '1 платёж'],
    [2, '2 платежа'],
    [5, '5 платежей'],
    [21, '21 платёж'],
  ])('pluralizes %i', (count, expected) =>
    expect(i18n.t('plural.payments', { count })).toBe(expected),
  );
});
