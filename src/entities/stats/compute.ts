import type { OperationKind, Wallet } from '@/shared/db/schema';
import { sumInBase, type Money, type Rates, type Total } from '@/shared/lib/convert';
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
 *
 * `opening` is each wallet's change before the first month, summed by the database, so the whole
 * history doesn't have to be loaded; `operations` may still reach back further. One pass: each
 * operation lands in the first month whose end it doesn't pass, then the months add up in order.
 */
export function netWorthSeries(
  wallets: readonly Pick<Wallet, 'id' | 'initialMinor' | 'currency'>[],
  operations: readonly StatOperation[],
  months: readonly IsoDate[],
  todayDate: IsoDate,
  base: CurrencyCode,
  rates: Rates | null,
  opening: ReadonlyMap<string, number> = new Map(),
): Total[] {
  const ends = months.map((month) => monthEnd(month, todayDate));
  const index = new Map(wallets.map((w, i) => [w.id, i]));
  // deltas[m][w]: wallet w's change that first shows at the end of month m.
  const deltas = ends.map(() => new Array<number>(wallets.length).fill(0));
  for (const op of operations) {
    const w = index.get(op.walletId);
    const m = firstEndNotBefore(ends, op.date);
    if (w === undefined || m === -1) continue; // a deleted wallet, or dated after today
    deltas[m]![w]! += signed(op.kind, op.amountMinor);
  }
  const balances = wallets.map((w) => w.initialMinor + (opening.get(w.id) ?? 0));
  return deltas.map((monthDeltas) => {
    monthDeltas.forEach((d, w) => (balances[w]! += d));
    return sumInBase(
      wallets.map((w, i) => ({ amountMinor: balances[i]!, currency: w.currency })),
      base,
      rates,
    );
  });
}

/** Index of the first month end on or after `date`, or -1 when the date is past them all. */
function firstEndNotBefore(ends: readonly IsoDate[], date: IsoDate): number {
  let lo = 0;
  let hi = ends.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (ends[mid]! < date) lo = mid + 1;
    else hi = mid;
  }
  return lo < ends.length ? lo : -1;
}

export interface MonthFlow {
  month: IsoDate;
  income: Total;
  spent: Total;
}

/**
 * Money in and out per month, in the base currency. In: top-ups with a source. Out: expenses.
 * With «Учитывать сверки», reconciliations count too: up as income, down as spending. Transfers
 * between wallets are neither. One pass over the operations.
 */
export function flowByMonth(
  operations: readonly StatOperation[],
  months: readonly IsoDate[],
  base: CurrencyCode,
  rates: Rates | null,
  countReconciliations: boolean,
): MonthFlow[] {
  const byMonth = new Map(
    months.map((m) => [m.slice(0, 7), { income: [] as Money[], spent: [] as Money[] }]),
  );
  for (const op of operations) {
    const bucket = byMonth.get(op.date.slice(0, 7));
    if (!bucket) continue;
    const money = { amountMinor: Math.abs(op.amountMinor), currency: op.currency };
    if (
      (op.kind === 'topup' && op.incomeSource !== null) ||
      (countReconciliations && op.kind === 'adjustment' && op.amountMinor > 0)
    ) {
      bucket.income.push(money);
    } else if (
      op.kind === 'expense' ||
      (countReconciliations && op.kind === 'adjustment' && op.amountMinor < 0)
    ) {
      bucket.spent.push(money);
    }
  }
  return months.map((month) => {
    const bucket = byMonth.get(month.slice(0, 7))!;
    return {
      month,
      income: sumInBase(bucket.income, base, rates),
      spent: sumInBase(bucket.spent, base, rates),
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
