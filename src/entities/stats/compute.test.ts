import { describe, expect, it } from '@jest/globals';

import { asCurrencyCode } from '@/shared/lib/currency';
import { sumInBase } from '@/shared/lib/convert';
import { asIsoDate, monthRange, type IsoDate } from '@/shared/lib/dates';

import {
  flowByMonth,
  netWorthSeries,
  periodAverages,
  periodMonths,
  type StatOperation,
} from './compute';

const RSD = asCurrencyCode('RSD');
const EUR = asCurrencyCode('EUR');
const today = asIsoDate('2026-12-10');
const op = (o: Partial<StatOperation>): StatOperation => ({
  walletId: 'w1',
  kind: 'expense',
  amountMinor: 100,
  date: asIsoDate('2026-12-05'),
  currency: RSD,
  incomeSource: null,
  ...o,
});

describe('periodMonths', () => {
  it('lists the last months oldest first, across a year', () =>
    expect(periodMonths(asIsoDate('2027-02-15'), 3)).toEqual([
      '2026-12-01',
      '2027-01-01',
      '2027-02-01',
    ]));
});

describe('netWorthSeries', () => {
  const wallets = [{ id: 'w1', initialMinor: 1000, currency: RSD }];
  const months = periodMonths(today, 2);

  it('takes the balance at the end of each month and today for the current one', () => {
    const ops = [
      op({ kind: 'topup', amountMinor: 500, date: asIsoDate('2026-11-20') }),
      op({ kind: 'expense', amountMinor: 200, date: asIsoDate('2026-12-03') }),
      op({ kind: 'expense', amountMinor: 50, date: asIsoDate('2026-12-20') }),
    ];
    expect(netWorthSeries(wallets, ops, months, today, RSD, null).map((t) => t.totalMinor)).toEqual(
      [1500, 1300],
    );
  });

  it('counts a starting amount from the period start, so a new wallet is no jump', () => {
    expect(netWorthSeries(wallets, [], months, today, RSD, null).map((t) => t.totalMinor)).toEqual([
      1000, 1000,
    ]);
  });

  it('ignores operations of wallets that are not passed in (deleted)', () => {
    const ops = [op({ walletId: 'gone', kind: 'topup', amountMinor: 999 })];
    expect(netWorthSeries(wallets, ops, months, today, RSD, null)[1]?.totalMinor).toBe(1000);
  });
});

describe('flowByMonth', () => {
  const months = [asIsoDate('2026-12-01')];
  const ops = [
    op({ kind: 'topup', amountMinor: 1000, incomeSource: 'salary' }),
    op({ kind: 'topup', amountMinor: 300 }), // plain top-up: not income
    op({ kind: 'expense', amountMinor: 200 }),
    op({ kind: 'transfer_out', amountMinor: 400 }),
    op({ kind: 'transfer_in', amountMinor: 400 }),
    op({ kind: 'adjustment', amountMinor: 150 }),
    op({ kind: 'adjustment', amountMinor: -80 }),
  ];

  it('counts income with a source and expenses; transfers are neither', () => {
    const [m] = flowByMonth(ops, months, RSD, null, false);
    expect(m?.income.totalMinor).toBe(1000);
    expect(m?.spent.totalMinor).toBe(200);
  });

  it('adds reconciliations both ways when they are counted', () => {
    const [m] = flowByMonth(ops, months, RSD, null, true);
    expect(m?.income.totalMinor).toBe(1150);
    expect(m?.spent.totalMinor).toBe(280);
  });

  it('leaves out currencies without a rate and says so', () => {
    const [m] = flowByMonth([op({ amountMinor: 500, currency: EUR })], months, RSD, null, false);
    expect(m?.spent).toEqual({ totalMinor: 0, approx: false, partial: true });
  });
});

describe('periodAverages', () => {
  it('averages finished months and spreads the total over the days so far', () => {
    const months = periodMonths(today, 2); // November (30 days) and December up to the 10th
    expect(periodAverages([3000, 400], months, today)).toEqual({ perMonth: 3000, perDay: 85 });
  });

  it('uses the current month alone when nothing is finished', () =>
    expect(periodAverages([400], [asIsoDate('2026-12-01')], today)).toEqual({
      perMonth: 400,
      perDay: 40,
    }));

  it('leaves out the empty months before spending began', () => {
    // Half a year picked, but the first expense is in December: not «0 a month».
    const months = periodMonths(today, 6);
    expect(periodAverages([0, 0, 0, 0, 0, 400], months, today)).toEqual({
      perMonth: 400,
      perDay: 40,
    });
  });

  it('keeps an empty month once spending has begun', () => {
    const months = periodMonths(today, 3); // October, November, December
    expect(periodAverages([3000, 0, 400], months, today)).toEqual({
      perMonth: 1500,
      perDay: 48, // 3400 over 31 + 30 + 10 days
    });
  });
});

describe('one-pass statistics match the plain month-by-month count', () => {
  // A seeded pseudo-random history: three years, several wallets and currencies, every kind.
  let seed = 7;
  const rand = (n: number) => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed % n;
  };
  const currencies = [RSD, EUR, asCurrencyCode('USD')];
  const wallets = [0, 1, 2, 3].map((i) => ({
    id: `w${i}`,
    initialMinor: rand(100000),
    currency: currencies[i % 3]!,
  }));
  const kinds = ['expense', 'topup', 'adjustment', 'transfer_in', 'transfer_out'] as const;
  const ops: StatOperation[] = Array.from({ length: 2000 }, () => {
    const kind = kinds[rand(5)]!;
    const d = new Date(2024, 0, 1 + rand(1100)); // a few land after today, and must not count
    return op({
      walletId: `w${rand(5)}`, // w4 is a deleted wallet
      kind,
      amountMinor: kind === 'adjustment' && rand(2) ? -(1 + rand(5000)) : 1 + rand(5000),
      currency: currencies[rand(3)]!,
      incomeSource: kind === 'topup' && rand(2) ? 'salary' : null,
      date: asIsoDate(
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
      ),
    });
  });
  const rates = { base: EUR, rates: { RSD: 117.2, USD: 1.08 } };
  const months = periodMonths(today, 13);

  /** The way it was counted before: every month walks the whole history again. */
  const plainWorth = (month: IsoDate) => {
    const end = month.slice(0, 7) === today.slice(0, 7) ? today : monthRange(month).end;
    const balances = new Map(wallets.map((w) => [w.id, w.initialMinor]));
    for (const o of ops) {
      const b = balances.get(o.walletId);
      if (b === undefined || o.date > end) continue;
      balances.set(
        o.walletId,
        b + (o.kind === 'expense' || o.kind === 'transfer_out' ? -o.amountMinor : o.amountMinor),
      );
    }
    return sumInBase(
      wallets.map((w) => ({ amountMinor: balances.get(w.id)!, currency: w.currency })),
      EUR,
      rates,
    );
  };

  it('net worth, from the whole history', () =>
    expect(netWorthSeries(wallets, ops, months, today, EUR, rates)).toEqual(
      months.map(plainWorth),
    ));

  it('net worth, from the period plus what the database summed before it', () => {
    const start = months[0]!;
    const opening = new Map<string, number>();
    for (const o of ops.filter((x) => x.date < start)) {
      const sign = o.kind === 'expense' || o.kind === 'transfer_out' ? -1 : 1;
      opening.set(o.walletId, (opening.get(o.walletId) ?? 0) + sign * o.amountMinor);
    }
    const inPeriod = ops.filter((x) => x.date >= start);
    expect(netWorthSeries(wallets, inPeriod, months, today, EUR, rates, opening)).toEqual(
      months.map(plainWorth),
    );
  });

  it('money in and out per month', () => {
    for (const countRecon of [false, true]) {
      const plain = months.map((month) => {
        const inMonth = ops.filter((o) => o.date.slice(0, 7) === month.slice(0, 7));
        const pick = (f: (o: StatOperation) => boolean) =>
          sumInBase(
            inMonth
              .filter(f)
              .map((o) => ({ amountMinor: Math.abs(o.amountMinor), currency: o.currency })),
            EUR,
            rates,
          );
        return {
          month,
          income: pick(
            (o) =>
              (o.kind === 'topup' && o.incomeSource !== null) ||
              (countRecon && o.kind === 'adjustment' && o.amountMinor > 0),
          ),
          spent: pick(
            (o) =>
              o.kind === 'expense' || (countRecon && o.kind === 'adjustment' && o.amountMinor < 0),
          ),
        };
      });
      expect(flowByMonth(ops, months, EUR, rates, countRecon)).toEqual(plain);
    }
  });
});
