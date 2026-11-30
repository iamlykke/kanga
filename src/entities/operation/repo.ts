import { and, eq, inArray, sql } from 'drizzle-orm';

import type { Db, DbOrTx } from '@/shared/db/client';
import { operations, wallets, type IncomeSource, type OperationKind } from '@/shared/db/schema';
import type { CurrencyCode } from '@/shared/lib/currency';
import { today, type IsoDate } from '@/shared/lib/dates';
import { newId } from '@/shared/lib/id';

import { walletBalance } from '../wallet/balance';

function insertOperation(
  db: DbOrTx,
  values: {
    walletId: string;
    kind: OperationKind;
    amountMinor: number;
    date: IsoDate;
    incomeSource?: IncomeSource | null;
  },
  now: Date,
): string {
  const id = newId();
  const stamp = now.toISOString();
  db.insert(operations)
    .values({ id, ...values, categoryId: null, note: null, createdAt: stamp, updatedAt: stamp })
    .run();
  return id;
}

/** Current balance of one wallet, read inside whatever transaction `db` is. */
export function readWalletBalance(db: DbOrTx, walletId: string): number {
  const wallet = db
    .select({ initialMinor: wallets.initialMinor })
    .from(wallets)
    .where(eq(wallets.id, walletId))
    .get();
  if (!wallet) throw new Error(`Wallet ${walletId} not found`);

  const totals = db
    .select({
      kind: operations.kind,
      total: sql<number>`cast(total(${operations.amountMinor}) as integer)`,
    })
    .from(operations)
    .where(eq(operations.walletId, walletId))
    .groupBy(operations.kind)
    .all();

  return walletBalance(
    wallet.initialMinor,
    totals.map((t) => ({ walletId, ...t })),
  );
}

/**
 * «Пополнить»: adds money to a wallet (FR-003). With a source («Зарплата») it is income and
 * counts towards «Пришло за месяц»; without one it just moves money in, e.g. cash from an ATM.
 */
export function addTopup(
  db: Db,
  walletId: string,
  amountMinor: number,
  incomeSource: IncomeSource | null = null,
  now: Date = new Date(),
): string {
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) {
    throw new Error('Top-up amount must be a positive integer of minor units');
  }
  return insertOperation(
    db,
    { walletId, kind: 'topup', amountMinor, incomeSource, date: today(now) },
    now,
  );
}

/**
 * «Изменить баланс»: records the difference as a correction, so history stays intact (FR-004).
 * Reads the balance and writes the correction in one transaction.
 */
export function setBalance(
  db: Db,
  walletId: string,
  targetMinor: number,
  now: Date = new Date(),
): void {
  db.transaction((tx) => {
    const delta = targetMinor - readWalletBalance(tx, walletId);
    if (delta === 0) return;
    insertOperation(
      tx,
      { walletId, kind: 'adjustment', amountMinor: delta, date: today(now) },
      now,
    );
  });
}

export interface ExpenseInput {
  walletId: string;
  categoryId: string;
  amountMinor: number;
  date: IsoDate;
  note: string | null;
  /** The receipt amount when paid in another currency than the wallet's; null otherwise. */
  paid?: { amountMinor: number; currency: CurrencyCode } | null;
}

function paidColumns(input: ExpenseInput) {
  const paid = input.paid ?? null;
  if (paid) assertPositive(paid.amountMinor);
  return { paidAmountMinor: paid?.amountMinor ?? null, paidCurrency: paid?.currency ?? null };
}

function assertPositive(amountMinor: number) {
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) {
    throw new Error('Expense amount must be a positive integer of minor units');
  }
}

/** Records an expense; the wallet's balance drops because balances are derived (FR-006, FR-007). */
export function addExpense(db: DbOrTx, input: ExpenseInput, now: Date = new Date()): string {
  assertPositive(input.amountMinor);
  const id = newId();
  const stamp = now.toISOString();
  db.insert(operations)
    .values({
      id,
      kind: 'expense',
      walletId: input.walletId,
      categoryId: input.categoryId,
      amountMinor: input.amountMinor,
      date: input.date,
      note: input.note?.trim() || null,
      ...paidColumns(input),
      createdAt: stamp,
      updatedAt: stamp,
    })
    .run();
  return id;
}

/**
 * Edits an expense. Moving it to another wallet is allowed only when that wallet is live and
 * has the same currency: the amount is stored in the wallet's currency (spec, edge cases).
 */
export function updateExpense(
  db: Db,
  id: string,
  input: ExpenseInput,
  now: Date = new Date(),
): void {
  assertPositive(input.amountMinor);
  db.transaction((tx) => {
    const current = tx
      .select({ walletId: operations.walletId, kind: operations.kind })
      .from(operations)
      .where(eq(operations.id, id))
      .get();
    if (!current || current.kind !== 'expense') throw new Error(`Expense ${id} not found`);

    if (current.walletId !== input.walletId) {
      const [from, to] = [current.walletId, input.walletId].map((walletId) =>
        tx
          .select({ currency: wallets.currency, deletedAt: wallets.deletedAt })
          .from(wallets)
          .where(eq(wallets.id, walletId))
          .get(),
      );
      if (!to || to.deletedAt !== null || to.currency !== from?.currency) {
        throw new Error('An expense can only move to a live wallet with the same currency');
      }
    }

    tx.update(operations)
      .set({
        walletId: input.walletId,
        categoryId: input.categoryId,
        amountMinor: input.amountMinor,
        date: input.date,
        note: input.note?.trim() || null,
        ...paidColumns(input),
        updatedAt: now.toISOString(),
      })
      .where(eq(operations.id, id))
      .run();
  });
}

/** Deleting an expense gives the money back to its wallet, since balances are derived (FR-009). */
export function deleteExpense(db: Db, id: string): void {
  db.delete(operations).where(eq(operations.id, id)).run();
}

/**
 * Deletes a top-up or a balance correction from a wallet's history; the balance follows.
 * Expenses and transfers have their own delete functions.
 */
export function deleteBalanceOperation(db: Db, id: string): void {
  db.delete(operations)
    .where(and(eq(operations.id, id), inArray(operations.kind, ['topup', 'adjustment'])))
    .run();
}
