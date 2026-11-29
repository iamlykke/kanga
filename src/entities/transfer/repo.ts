import { and, eq, inArray } from 'drizzle-orm';

import type { Db } from '@/shared/db/client';
import { operations, wallets } from '@/shared/db/schema';
import { today } from '@/shared/lib/dates';
import { newId } from '@/shared/lib/id';

import type { TransferInput } from './model';

/**
 * Moves money between two wallets: a `transfer_out` row on the source and a `transfer_in` row on
 * the destination, written together. Balances follow because they are derived. Returns the
 * transfer id shared by both rows.
 */
export function addTransfer(db: Db, input: TransferInput, now: Date = new Date()): string {
  const { fromWalletId, toWalletId, fromMinor, toMinor } = input;
  if (fromWalletId === toWalletId) throw new Error('A transfer needs two different wallets');
  for (const amount of [fromMinor, toMinor]) {
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      throw new Error('Transfer amounts must be positive integers of minor units');
    }
  }

  const transferId = newId();
  const stamp = now.toISOString();
  const date = today(now);

  db.transaction((tx) => {
    const live = tx
      .select({ id: wallets.id, currency: wallets.currency, deletedAt: wallets.deletedAt })
      .from(wallets)
      .where(inArray(wallets.id, [fromWalletId, toWalletId]))
      .all();
    const from = live.find((w) => w.id === fromWalletId);
    const to = live.find((w) => w.id === toWalletId);
    if (!from || !to || from.deletedAt !== null || to.deletedAt !== null) {
      throw new Error('Both wallets of a transfer must exist and not be deleted');
    }
    if (from.currency === to.currency && fromMinor !== toMinor) {
      throw new Error('A transfer within one currency credits exactly what it debits');
    }

    const half = {
      transferId,
      date,
      categoryId: null,
      note: null,
      createdAt: stamp,
      updatedAt: stamp,
    };
    tx.insert(operations)
      .values([
        {
          ...half,
          id: newId(),
          walletId: fromWalletId,
          kind: 'transfer_out',
          amountMinor: fromMinor,
        },
        { ...half, id: newId(), walletId: toWalletId, kind: 'transfer_in', amountMinor: toMinor },
      ])
      .run();
  });

  return transferId;
}

/** Deletes both halves, so each wallet gets its balance back. */
export function deleteTransfer(db: Db, transferId: string): void {
  db.delete(operations)
    .where(
      and(
        eq(operations.transferId, transferId),
        inArray(operations.kind, ['transfer_out', 'transfer_in']),
      ),
    )
    .run();
}
