import { and, between, desc, eq } from 'drizzle-orm';

import type { Db } from '@/shared/db/client';
import { categories, operations, wallets } from '@/shared/db/schema';
import { monthRange, type IsoDate } from '@/shared/lib/dates';

/** One expense by id, for the edit screen; use with `useLiveQuery`. */
export const expenseQuery = (db: Db, id: string) =>
  db
    .select()
    .from(operations)
    .where(and(eq(operations.id, id), eq(operations.kind, 'expense')));

/**
 * Expenses of the month that contains `month`, newest first, with the wallet currency and the
 * category needed to draw a row. Deleted wallets are joined too: their expenses stay in history.
 */
export const monthExpensesQuery = (db: Db, month: IsoDate) => {
  const { start, end } = monthRange(month);
  return db
    .select({
      id: operations.id,
      amountMinor: operations.amountMinor,
      date: operations.date,
      note: operations.note,
      currency: wallets.currency,
      categoryId: categories.id,
      categoryName: categories.name,
      categoryIcon: categories.icon,
      categoryColor: categories.color,
      categoryIsFallback: categories.isFallback,
    })
    .from(operations)
    .innerJoin(wallets, eq(operations.walletId, wallets.id))
    .innerJoin(categories, eq(operations.categoryId, categories.id))
    .where(and(eq(operations.kind, 'expense'), between(operations.date, start, end)))
    .orderBy(desc(operations.date), desc(operations.createdAt));
};
