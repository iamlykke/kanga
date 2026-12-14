import { eq, gte } from 'drizzle-orm';

import type { Db } from '@/shared/db/client';
import { operations, wallets } from '@/shared/db/schema';
import type { IsoDate } from '@/shared/lib/dates';

/**
 * Operations from `start` on, with their wallet's currency (deleted wallets included: their past
 * money still flowed). Older history comes summed per wallet from `walletTotalsBeforeQuery`, so the
 * screen never loads years of operations to draw a few months.
 */
export const periodBalanceOperationsQuery = (db: Db, start: IsoDate) =>
  db
    .select({
      walletId: operations.walletId,
      kind: operations.kind,
      amountMinor: operations.amountMinor,
      date: operations.date,
      currency: wallets.currency,
      incomeSource: operations.incomeSource,
    })
    .from(operations)
    .innerJoin(wallets, eq(operations.walletId, wallets.id))
    .where(gte(operations.date, start));
