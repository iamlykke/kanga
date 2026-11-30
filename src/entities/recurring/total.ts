import type { RecurringPayment } from '@/shared/db/schema';
import { sumInBase, type Rates, type Total } from '@/shared/lib/convert';
import type { CurrencyCode } from '@/shared/lib/currency';

/** How many of a period fit in a month on average: 52 weeks or 1/12 of a year per month. */
const PER_MONTH = { week: 52 / 12, month: 1, year: 1 / 12 } as const;

/**
 * «В месяц на регулярные»: every payment brought to a monthly amount and summed in the base
 * currency. A weekly 1 000 counts as 4 333, a yearly 12 000 as 1 000.
 */
export function monthlyCost(
  payments: readonly Pick<RecurringPayment, 'amountMinor' | 'currency' | 'period'>[],
  base: CurrencyCode,
  rates: Rates | null,
): Total {
  return sumInBase(
    payments.map((p) => ({
      amountMinor: Math.round(p.amountMinor * PER_MONTH[p.period]),
      currency: p.currency,
    })),
    base,
    rates,
  );
}
