import type { Category } from '@/shared/db/schema';
import { sumInBase, convert, type Rates, type Total } from '@/shared/lib/convert';
import type { CurrencyCode } from '@/shared/lib/currency';
import { dayLabel, type DayLabel, type IsoDate } from '@/shared/lib/dates';

/** A row of `monthExpensesQuery`. */
export interface MonthExpense {
  id: string;
  amountMinor: number;
  date: IsoDate;
  note: string | null;
  /** The wallet's currency; totals use `amountMinor` in it. */
  currency: CurrencyCode;
  /** For the row's second line: «Еда · Личный счёт». */
  walletName: string;
  /** What the receipt said when paid in another currency; rows show this. */
  paidAmountMinor: number | null;
  paidCurrency: CurrencyCode | null;
  categoryId: string;
  categoryName: string;
  categoryIcon: Category['icon'];
  categoryColor: Category['color'];
  categoryIsFallback: boolean;
}

/** «Потрачено в <месяц>»: every expense converted into the base currency. */
export function monthSpent(
  rows: readonly MonthExpense[],
  base: CurrencyCode,
  rates: Rates | null,
): Total {
  return sumInBase(
    rows.map((r) => ({ amountMinor: r.amountMinor, currency: r.currency })),
    base,
    rates,
  );
}

/**
 * This month against the previous one up to the same day, in whole percent: −12 means 12 %
 * less. Null when last month had nothing to compare with by that day.
 */
export function monthDelta(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

/** Categories shown one by one in the bar; the rest merge into «Другое» (FR-015a). */
export const MAX_SHARE_CATEGORIES = 5;

export interface CategoryShare {
  /** Null for the merged «Другое» bucket. */
  category: Pick<MonthExpense, 'categoryId' | 'categoryName' | 'categoryColor'> | null;
  amountMinor: number;
  /** Whole percent; all shares add up to exactly 100. */
  percent: number;
}

/**
 * Spending per category in the base currency, largest first. With more than six categories the
 * top five stay and everything else, the fallback «Другое» included, becomes one «Другое» share,
 * so the label never appears twice. Amounts without a rate are left out, like in the total.
 */
export function categoryShares(
  rows: readonly MonthExpense[],
  base: CurrencyCode,
  rates: Rates | null,
): CategoryShare[] {
  const byCategory = new Map<string, { row: MonthExpense; amountMinor: number }>();
  for (const row of rows) {
    const converted = convert(
      { amountMinor: row.amountMinor, currency: row.currency },
      base,
      rates,
    );
    if (converted === null) continue;
    const entry = byCategory.get(row.categoryId);
    if (entry) entry.amountMinor += converted;
    else byCategory.set(row.categoryId, { row, amountMinor: converted });
  }

  const sorted = [...byCategory.values()]
    .filter((e) => e.amountMinor > 0)
    .sort((a, b) => b.amountMinor - a.amountMinor);

  const toShare = (e: { row: MonthExpense; amountMinor: number }) => ({
    category: {
      categoryId: e.row.categoryId,
      categoryName: e.row.categoryName,
      categoryColor: e.row.categoryColor,
    },
    amountMinor: e.amountMinor,
  });

  let shares: Omit<CategoryShare, 'percent'>[];
  if (sorted.length <= MAX_SHARE_CATEGORIES + 1) {
    shares = sorted.map(toShare);
  } else {
    const top = sorted.filter((e) => !e.row.categoryIsFallback).slice(0, MAX_SHARE_CATEGORIES);
    const rest = sorted.filter((e) => !top.includes(e));
    shares = [
      ...top.map(toShare),
      { category: null, amountMinor: rest.reduce((sum, e) => sum + e.amountMinor, 0) },
    ];
  }

  const percents = roundToHundred(shares.map((s) => s.amountMinor));
  return shares.map((s, i) => ({ ...s, percent: percents[i] ?? 0 }));
}

/**
 * Whole percents that add up to exactly 100 (largest remainder method): floor each share, then
 * hand the missing points to the shares with the largest fractional parts.
 */
export function roundToHundred(amounts: readonly number[]): number[] {
  const total = amounts.reduce((sum, a) => sum + a, 0);
  if (total <= 0) return amounts.map(() => 0);

  const exact = amounts.map((a) => (a / total) * 100);
  const result = exact.map(Math.floor);
  let missing = 100 - result.reduce((sum, p) => sum + p, 0);

  const byRemainder = exact
    .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
    .sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  for (const { index } of byRemainder) {
    if (missing <= 0) break;
    result[index] = (result[index] ?? 0) + 1;
    missing--;
  }
  return result;
}

export interface DaySection<T = MonthExpense> {
  date: IsoDate;
  label: DayLabel;
  data: T[];
}

/** Rows (already newest first) grouped into day sections, keeping their order. */
export function groupByDay<T extends { date: IsoDate }>(
  rows: readonly T[],
  todayDate: IsoDate,
): DaySection<T>[] {
  const sections: DaySection<T>[] = [];
  for (const row of rows) {
    const last = sections.at(-1);
    if (last && last.date === row.date) last.data.push(row);
    else sections.push({ date: row.date, label: dayLabel(row.date, todayDate), data: [row] });
  }
  return sections;
}
