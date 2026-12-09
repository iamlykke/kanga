import { eq } from 'drizzle-orm';

import type { Db } from '@/shared/db/client';
import { operations, wallets } from '@/shared/db/schema';

/**
 * Every operation with its wallet's currency (deleted wallets included: their past money still
 * flowed). Balances at past month ends need the whole history, so the period is cut in JS.
 */
export const allBalanceOperationsQuery = (db: Db) =>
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
    .innerJoin(wallets, eq(operations.walletId, wallets.id));
