import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useMemo } from 'react';

import { useRates } from '@/entities/rates/store';
import { useSettings } from '@/entities/settings/store';
import { db } from '@/shared/db/client';
import type { Wallet } from '@/shared/db/schema';
import type { Total } from '@/shared/lib/convert';

import { balancesByWallet, totalMoney } from './balance';
import { walletsQuery, walletTotalsQuery } from './queries';

export type WalletWithBalance = Wallet & { balanceMinor: number };

/**
 * Live wallets with their derived balances and «Всего денег» in the base currency. Re-renders
 * whenever a wallet or an operation is written.
 */
export function useWallets(): { wallets: WalletWithBalance[]; total: Total } {
  const { data: wallets } = useLiveQuery(walletsQuery(db));
  const { data: totals } = useLiveQuery(walletTotalsQuery(db));
  const baseCurrency = useSettings((s) => s.baseCurrency);
  const rates = useRates((s) => s.cache);

  return useMemo(() => {
    const balances = balancesByWallet(wallets, totals);
    return {
      wallets: wallets.map((w) => ({ ...w, balanceMinor: balances.get(w.id) ?? w.initialMinor })),
      total: totalMoney(wallets, balances, baseCurrency, rates),
    };
  }, [wallets, totals, baseCurrency, rates]);
}
