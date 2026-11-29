import type { Debt } from '@/shared/db/schema';
import type { IsoDate } from '@/shared/lib/dates';

/** Overdue once the due day has passed; a debt due today is not overdue yet. */
export function isOverdue(debt: Pick<Debt, 'dueDate'>, todayDate: IsoDate): boolean {
  return debt.dueDate !== null && debt.dueDate < todayDate;
}

/** Overdue first, then by due date (overdue ones are dated too), then undated by creation. */
function compareDebts(a: Debt, b: Debt): number {
  if (a.dueDate !== null && b.dueDate !== null) {
    return a.dueDate < b.dueDate
      ? -1
      : a.dueDate > b.dueDate
        ? 1
        : a.createdAt.localeCompare(b.createdAt);
  }
  if (a.dueDate !== null) return -1;
  if (b.dueDate !== null) return 1;
  return a.createdAt.localeCompare(b.createdAt);
}

export interface SplitDebts {
  iOwe: Debt[];
  owedToMe: Debt[];
}

/**
 * The two sections of the Debts tab (FR-018). Sorting by due date already puts overdue debts
 * first, since every overdue date is earlier than every upcoming one.
 */
export function splitAndSortDebts(rows: readonly Debt[]): SplitDebts {
  const sorted = [...rows].sort(compareDebts);
  return {
    iOwe: sorted.filter((d) => d.direction === 'i_owe'),
    owedToMe: sorted.filter((d) => d.direction === 'owed_to_me'),
  };
}
