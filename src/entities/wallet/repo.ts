import { count, eq, isNull } from 'drizzle-orm';

import type { Db, DbOrTx } from '@/shared/db/client';
import { operations, wallets, type Wallet } from '@/shared/db/schema';
import { newId } from '@/shared/lib/id';

export type NewWallet = Pick<Wallet, 'name' | 'currency' | 'initialMinor' | 'color' | 'quickPick'>;
export type WalletPatch = Partial<
  Pick<Wallet, 'name' | 'currency' | 'color' | 'quickPick' | 'fxFeeBp'>
>;

export function liveWalletCount(db: Db): number {
  return db.select({ n: count() }).from(wallets).where(isNull(wallets.deletedAt)).get()?.n ?? 0;
}

export function walletHasOperations(db: DbOrTx, walletId: string): boolean {
  const row = db
    .select({ n: count() })
    .from(operations)
    .where(eq(operations.walletId, walletId))
    .get();
  return (row?.n ?? 0) > 0;
}

export function createWallet(db: Db, input: NewWallet, now: Date = new Date()): string {
  const id = newId();
  db.insert(wallets)
    .values({ id, ...input, name: input.name.trim(), createdAt: now.toISOString() })
    .run();
  return id;
}

/**
 * Updates a wallet. Its currency is locked once it has operations (data-model.md,
 * Wallet.currency): every amount in it is stored in that currency.
 */
export function updateWallet(db: Db, id: string, patch: WalletPatch): void {
  db.transaction((tx) => {
    if (patch.currency !== undefined) {
      const current = tx.select().from(wallets).where(eq(wallets.id, id)).get();
      if (current && current.currency !== patch.currency && walletHasOperations(tx, id)) {
        throw new Error('Wallet currency is locked: it already has operations');
      }
    }
    tx.update(wallets)
      .set({ ...patch, ...(patch.name !== undefined && { name: patch.name.trim() }) })
      .where(eq(wallets.id, id))
      .run();
  });
}

/** Soft delete: the wallet disappears, its past expenses stay in history and totals. */
export function softDeleteWallet(db: Db, id: string, now: Date = new Date()): void {
  db.update(wallets).set({ deletedAt: now.toISOString() }).where(eq(wallets.id, id)).run();
}
