import { eq, sql } from 'drizzle-orm';

import type { Db, DbOrTx } from '@/shared/db/client';
import { operations, wallets, type OperationKind } from '@/shared/db/schema';
import { today, type IsoDate } from '@/shared/lib/dates';
import { newId } from '@/shared/lib/id';

import { walletBalance } from '../wallet/balance';

function insertOperation(
  db: DbOrTx,
  values: { walletId: string; kind: OperationKind; amountMinor: number; date: IsoDate },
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

/** «Пополнить»: adds money to a wallet (FR-003). */
export function addTopup(
  db: Db,
  walletId: string,
  amountMinor: number,
  now: Date = new Date(),
): string {
  if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) {
    throw new Error('Top-up amount must be a positive integer of minor units');
  }
  return insertOperation(db, { walletId, kind: 'topup', amountMinor, date: today(now) }, now);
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
