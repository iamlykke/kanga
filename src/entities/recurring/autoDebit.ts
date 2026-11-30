import type { RecurringPayment, Wallet } from '@/shared/db/schema';
import { convert, type Rates } from '@/shared/lib/convert';
import type { CurrencyCode } from '@/shared/lib/currency';
import type { IsoDate } from '@/shared/lib/dates';
import { addPeriod } from '@/shared/lib/period';

export interface PlannedDebit {
  date: IsoDate;
  /** What leaves the wallet, in the wallet's currency (with its fee when converted). */
  amountMinor: number;
  /** The payment's own amount when its currency differs from the wallet's. */
  paid: { amountMinor: number; currency: CurrencyCode } | null;
}

export interface DebitPlan {
  debits: PlannedDebit[];
  /** The first date after today: where the payment moves once the debits are recorded. */
  nextDate: IsoDate;
}

/**
 * Expenses an auto-debited payment owes up to and including today: one per occurrence, so a
 * month away still records every Spotify charge on its own date. Null when there is nothing due,
 * or when the amount can't be converted into the wallet's currency yet (no rate): the payment
 * then waits for the next sync instead of skipping a charge.
 */
export function planAutoDebits(
  payment: Pick<RecurringPayment, 'amountMinor' | 'currency' | 'period' | 'anchorDay' | 'nextDate'>,
  wallet: Pick<Wallet, 'currency' | 'fxFeeBp'>,
  todayDate: IsoDate,
  rates: Rates | null,
): DebitPlan | null {
  if (payment.nextDate > todayDate) return null;

  let amountMinor = payment.amountMinor;
  let paid: PlannedDebit['paid'] = null;
  if (payment.currency !== wallet.currency) {
    const converted = convert(
      { amountMinor: payment.amountMinor, currency: payment.currency },
      wallet.currency,
      rates,
    );
    if (converted === null) return null;
    // The bank's fee on payments in another currency, like a hand-entered trip expense.
    amountMinor = Math.max(1, Math.round((converted * (10000 + wallet.fxFeeBp)) / 10000));
    paid = { amountMinor: payment.amountMinor, currency: payment.currency };
  }

  const debits: PlannedDebit[] = [];
  let date = payment.nextDate;
  while (date <= todayDate) {
    debits.push({ date, amountMinor, paid });
    date = addPeriod(date, payment.period, payment.anchorDay);
  }
  return { debits, nextDate: date };
}
