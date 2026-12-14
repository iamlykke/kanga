import type { OperationKind, Wallet } from '@/shared/db/schema';
import { sumInBase, type Rates, type Total } from '@/shared/lib/convert';
import type { CurrencyCode } from '@/shared/lib/currency';
import { daysInMonth, monthRange, parseIsoDate, type IsoDate } from '@/shared/lib/dates';

/** One operation as the statistics need it; `currency` is its wallet's. */
export interface StatOperation {
  walletId: string;
  kind: OperationKind;
  amountMinor: number;
  date: IsoDate;
  currency: CurrencyCode;
  incomeSource: string | null;
}

/** The first days of the last `count` months, oldest first, the current month included. */
export function periodMonths(todayDate: IsoDate, count: number): IsoDate[] {
  const d = parseIsoDate(todayDate);
  const months: IsoDate[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const m = new Date(d.getFullYear(), d.getMonth() - i, 1);
    months.push(`${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}-01` as IsoDate);
  }
  return months;
}

/** The last day a month counts up to: today for the current month, its last day otherwise. */
function monthEnd(month: IsoDate, todayDate: IsoDate): IsoDate {
  return month.slice(0, 7) === todayDate.slice(0, 7) ? todayDate : monthRange(month).end;
}

function signed(kind: OperationKind, amountMinor: number): number {
  return kind === 'expense' || kind === 'transfer_out' ? -amountMinor : amountMinor;
}

/**
 * «Всего денег» at the end of each month (the current one: today), in the base currency. A
 * wallet's starting amount counts from the beginning of the period, so creating a wallet doesn't
 * look like income; deleted wallets aren't passed in and don't count, as on Wallets.
 */
export function netWorthSeries(
  wallets: readonly Pick<Wallet, 'id' | 'initialMinor' | 'currency'>[],
  operations: readonly StatOperation[],
  months: readonly IsoDate[],
  todayDate: IsoDate,
  base: CurrencyCode,
  rates: Rates | null,
): Total[] {
  return months.map((month) => {
    const end = monthEnd(month, todayDate);
    const balances = new Map(wallets.map((w) => [w.id, w.initialMinor]));
    for (const op of operations) {
      const balance = balances.get(op.walletId);
      if (balance === undefined || op.date > end) continue;
      balances.set(op.walletId, balance + signed(op.kind, op.amountMinor));
    }
    return sumInBase(
      wallets.map((w) => ({ amountMinor: balances.get(w.id) ?? 0, currency: w.currency })),
      base,
      rates,
    );
  });
}

export interface MonthFlow {
  month: IsoDate;
  income: Total;
  spent: Total;
}

/**
 * Money in and out per month, in the base currency. In: top-ups with a source. Out: expenses.
 * With «Учитывать сверки», reconciliations count too: up as income, down as spending. Transfers
 * between wallets are neither.
 */
export function flowByMonth(
  operations: readonly StatOperation[],
  months: readonly IsoDate[],
  base: CurrencyCode,
  rates: Rates | null,
  countReconciliations: boolean,
): MonthFlow[] {
  return months.map((month) => {
    const key = month.slice(0, 7);
    const inMonth = operations.filter((op) => op.date.slice(0, 7) === key);
    const income = inMonth.filter(
      (op) =>
        (op.kind === 'topup' && op.incomeSource !== null) ||
        (countReconciliations && op.kind === 'adjustment' && op.amountMinor > 0),
    );
    const spent = inMonth.filter(
      (op) =>
        op.kind === 'expense' ||
        (countReconciliations && op.kind === 'adjustment' && op.amountMinor < 0),
    );
    const money = (list: StatOperation[]) =>
      list.map((op) => ({ amountMinor: Math.abs(op.amountMinor), currency: op.currency }));
    return {
      month,
      income: sumInBase(money(income), base, rates),
      spent: sumInBase(money(spent), base, rates),
    };
  });
}

/**
 * Average spending per month (over finished months; the current one alone when none is
 * finished) and per day (over every day of the period up to today). Empty months before the
 * first spending are left out: a user who started in December did not spend «0 a month».
 */
export function periodAverages(
  allSpentByMonth: readonly number[],
  allMonths: readonly IsoDate[],
  todayDate: IsoDate,
): { perMonth: number; perDay: number } {
  const started = allSpentByMonth.findIndex((v) => v > 0);
  if (started < 0) return { perMonth: 0, perDay: 0 };
  const spentByMonth = allSpentByMonth.slice(started);
  const months = allMonths.slice(started);
  const total = spentByMonth.reduce((sum, v) => sum + v, 0);
  const finished = months
    .map((m, i) => ({ m, v: spentByMonth[i] ?? 0 }))
    .filter(({ m }) => m.slice(0, 7) !== todayDate.slice(0, 7));
  const perMonth =
    finished.length > 0 ? finished.reduce((sum, { v }) => sum + v, 0) / finished.length : total;
  const days = months.reduce((sum, m) => {
    const d = parseIsoDate(m);
    return (
      sum +
      (m.slice(0, 7) === todayDate.slice(0, 7)
        ? parseIsoDate(todayDate).getDate()
        : daysInMonth(d.getFullYear(), d.getMonth()))
    );
  }, 0);
  return { perMonth: Math.round(perMonth), perDay: days > 0 ? Math.round(total / days) : 0 };
}
