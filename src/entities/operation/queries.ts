import { and, between, desc, eq, gt, isNotNull, lt, min, ne } from 'drizzle-orm';
import { alias } from 'drizzle-orm/sqlite-core';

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
  return rangeExpensesQuery(db, start, end);
};

/** The same rows for any date range, e.g. a statistics period. */
export const rangeExpensesQuery = (db: Db, start: IsoDate, end: IsoDate) =>
  db
    .select({
      id: operations.id,
      amountMinor: operations.amountMinor,
      date: operations.date,
      note: operations.note,
      currency: wallets.currency,
      walletName: wallets.name,
      paidAmountMinor: operations.paidAmountMinor,
      paidCurrency: operations.paidCurrency,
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

/**
 * Income of the month that contains `month`: top-ups with a source, in their wallets'
 * currencies, for «Пришло за месяц». Plain top-ups (cash from an ATM) are not income.
 */
export const monthIncomeQuery = (db: Db, month: IsoDate) => {
  const { start, end } = monthRange(month);
  return db
    .select({ amountMinor: operations.amountMinor, currency: wallets.currency })
    .from(operations)
    .innerJoin(wallets, eq(operations.walletId, wallets.id))
    .where(
      and(
        eq(operations.kind, 'topup'),
        isNotNull(operations.incomeSource),
        between(operations.date, start, end),
      ),
    );
};

/**
 * Balance corrections down in the month that contains `month`, in their wallets' currencies:
 * money that left without an expense being written. Counted as spending when the user turns
 * «Учитывать сверки как траты» on.
 */
export const monthDecreasesQuery = (db: Db, month: IsoDate) => {
  const { start, end } = monthRange(month);
  return db
    .select({
      id: operations.id,
      amountMinor: operations.amountMinor,
      date: operations.date,
      currency: wallets.currency,
    })
    .from(operations)
    .innerJoin(wallets, eq(operations.walletId, wallets.id))
    .where(
      and(
        eq(operations.kind, 'adjustment'),
        lt(operations.amountMinor, 0),
        between(operations.date, start, end),
      ),
    );
};

/**
 * Balance corrections up in the month that contains `month`: money that came in without a
 * top-up being written. Counted as income when «Учитывать сверки» is on.
 */
export const monthIncreasesQuery = (db: Db, month: IsoDate) => {
  const { start, end } = monthRange(month);
  return db
    .select({ amountMinor: operations.amountMinor, currency: wallets.currency })
    .from(operations)
    .innerJoin(wallets, eq(operations.walletId, wallets.id))
    .where(
      and(
        eq(operations.kind, 'adjustment'),
        gt(operations.amountMinor, 0),
        between(operations.date, start, end),
      ),
    );
};

/** The date of the very first expense, for the year arrows of the month switcher. */
export const firstExpenseDateQuery = (db: Db) =>
  db
    .select({ date: min(operations.date) })
    .from(operations)
    .where(eq(operations.kind, 'expense'));

const peer = alias(operations, 'peer');
const peerWallet = alias(wallets, 'peer_wallet');

/**
 * Every operation of one wallet, newest first, for its history. Expenses bring their category;
 * transfer halves bring the other wallet's name (deleted wallets too, history keeps them).
 */
export const walletHistoryQuery = (db: Db, walletId: string) =>
  db
    .select({
      id: operations.id,
      kind: operations.kind,
      amountMinor: operations.amountMinor,
      incomeSource: operations.incomeSource,
      date: operations.date,
      note: operations.note,
      transferId: operations.transferId,
      currency: wallets.currency,
      categoryName: categories.name,
      categoryIcon: categories.icon,
      categoryColor: categories.color,
      peerWalletName: peerWallet.name,
    })
    .from(operations)
    .innerJoin(wallets, eq(operations.walletId, wallets.id))
    .leftJoin(categories, eq(operations.categoryId, categories.id))
    .leftJoin(peer, and(eq(peer.transferId, operations.transferId), ne(peer.id, operations.id)))
    .leftJoin(peerWallet, eq(peer.walletId, peerWallet.id))
    .where(eq(operations.walletId, walletId))
    .orderBy(desc(operations.date), desc(operations.createdAt));

export type WalletHistoryRow = Awaited<ReturnType<typeof walletHistoryQuery>>[number];
