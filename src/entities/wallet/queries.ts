import { and, asc, eq, isNull, sql } from 'drizzle-orm';

import type { Db } from '@/shared/db/client';
import { operations, wallets } from '@/shared/db/schema';

/** Live wallets (not deleted), oldest first; use with `useLiveQuery`. */
export const walletsQuery = (db: Db) =>
  db.select().from(wallets).where(isNull(wallets.deletedAt)).orderBy(asc(wallets.createdAt));

export const walletQuery = (db: Db, id: string) =>
  db
    .select()
    .from(wallets)
    .where(and(eq(wallets.id, id), isNull(wallets.deletedAt)));

/**
 * Per-wallet, per-kind sums of operation amounts. Balances are computed from these in
 * `balancesByWallet`, so a balance can never drift from the operations behind it.
 */
export const walletTotalsQuery = (db: Db) =>
  db
    .select({
      walletId: operations.walletId,
      kind: operations.kind,
      total: sql<number>`cast(total(${operations.amountMinor}) as integer)`,
    })
    .from(operations)
    .groupBy(operations.walletId, operations.kind);

/** Every wallet, deleted ones included, so an old expense still finds its wallet. */
export const allWalletsQuery = (db: Db) =>
  db.select().from(wallets).orderBy(asc(wallets.createdAt));
