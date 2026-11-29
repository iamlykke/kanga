import type { OperationKind, Wallet } from '@/shared/db/schema';
import { sumInBase, type Rates, type Total } from '@/shared/lib/convert';
import type { CurrencyCode } from '@/shared/lib/currency';

/** Sum of one kind of operation for one wallet, as returned by `walletTotalsQuery`. */
export interface KindTotal {
  walletId: string;
  kind: OperationKind;
  total: number;
}

/**
 * A wallet's balance is derived, never stored (research.md §4):
 * starting amount + top-ups + corrections + transfers in − expenses − transfers out.
 */
export function walletBalance(initialMinor: number, totals: readonly KindTotal[]): number {
  return totals.reduce((balance, { kind, total }) => {
    switch (kind) {
      case 'expense':
      case 'transfer_out':
        return balance - total;
      case 'topup':
      case 'adjustment':
      case 'transfer_in':
        return balance + total;
    }
  }, initialMinor);
}

export function balancesByWallet(
  wallets: readonly Pick<Wallet, 'id' | 'initialMinor'>[],
  totals: readonly KindTotal[],
): Map<string, number> {
  const byWallet = new Map<string, KindTotal[]>();
  for (const t of totals) {
    const list = byWallet.get(t.walletId);
    if (list) list.push(t);
    else byWallet.set(t.walletId, [t]);
  }
  return new Map(
    wallets.map((w) => [w.id, walletBalance(w.initialMinor, byWallet.get(w.id) ?? [])]),
  );
}

/** «Всего денег»: every live wallet's balance converted into the base currency. */
export function totalMoney(
  wallets: readonly Pick<Wallet, 'id' | 'currency'>[],
  balances: ReadonlyMap<string, number>,
  base: CurrencyCode,
  rates: Rates | null,
): Total {
  return sumInBase(
    wallets.map((w) => ({ amountMinor: balances.get(w.id) ?? 0, currency: w.currency })),
    base,
    rates,
  );
}
