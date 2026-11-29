import { describe, expect, it } from '@jest/globals';

import type { Debt } from '@/shared/db/schema';
import { asCurrencyCode } from '@/shared/lib/currency';
import { asIsoDate, type IsoDate } from '@/shared/lib/dates';

import { isOverdue, splitAndSortDebts } from './sort';

const today = asIsoDate('2026-12-11');

function debt(id: string, opts: Partial<Debt> = {}): Debt {
  return {
    id,
    direction: 'i_owe',
    person: id,
    amountMinor: 100,
    currency: asCurrencyCode('RSD'),
    dueDate: null,
    note: null,
    createdAt: '2026-11-01T00:00:00Z',
    ...opts,
  };
}
const due = (d: string) => ({ dueDate: asIsoDate(d) as IsoDate });

describe('isOverdue', () => {
  // spec US5, scenario 2: due 10 December, on the 11th it is overdue.
  it('is overdue the day after the due date', () =>
    expect(isOverdue(due('2026-12-10'), today)).toBe(true));
  it('is not overdue on the due date', () =>
    expect(isOverdue(due('2026-12-11'), today)).toBe(false));
  it('is never overdue without a due date', () =>
    expect(isOverdue({ dueDate: null }, today)).toBe(false));
});

describe('splitAndSortDebts', () => {
  it('splits by direction', () => {
    const { iOwe, owedToMe } = splitAndSortDebts([
      debt('a'),
      debt('b', { direction: 'owed_to_me' }),
    ]);
    expect(iOwe.map((d) => d.id)).toEqual(['a']);
    expect(owedToMe.map((d) => d.id)).toEqual(['b']);
  });

  it('puts overdue first, then by due date, then undated by creation', () => {
    const { iOwe } = splitAndSortDebts([
      debt('undated-late', { createdAt: '2026-11-20T00:00:00Z' }),
      debt('soon', due('2026-12-20')),
      debt('undated-early', { createdAt: '2026-11-02T00:00:00Z' }),
      debt('overdue', due('2026-12-01')),
      debt('later', due('2027-01-15')),
    ]);
    expect(iOwe.map((d) => d.id)).toEqual([
      'overdue',
      'soon',
      'later',
      'undated-early',
      'undated-late',
    ]);
    expect(isOverdue(iOwe[0]!, today)).toBe(true);
  });
});
