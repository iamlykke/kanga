import type { Debt } from '@/shared/db/schema';
import { sumInBase, type Rates, type Total } from '@/shared/lib/convert';
import type { CurrencyCode } from '@/shared/lib/currency';

/** Open debts each way, summed in the base currency, for the card on top of «Долги». */
export function debtTotals(
  debts: readonly Pick<Debt, 'direction' | 'amountMinor' | 'currency'>[],
  base: CurrencyCode,
  rates: Rates | null,
): { iOwe: Total; owedToMe: Total } {
  const sum = (direction: Debt['direction']) =>
    sumInBase(
      debts.filter((d) => d.direction === direction),
      base,
      rates,
    );
  return { iOwe: sum('i_owe'), owedToMe: sum('owed_to_me') };
}
