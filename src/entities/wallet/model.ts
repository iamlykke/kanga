import { z } from 'zod';

import { parseAmountInput } from '@/shared/lib/money';
import { currencyCodeSchema } from '@/shared/lib/zod';
import { USER_COLORS, type UserColor } from '@/shared/theme/tokens';

/**
 * Wallet form (data-model.md: Wallet.name, Wallet.currency, Wallet.initialMinor, Wallet.color,
 * Wallet.quickPick). Error messages are i18n keys under `errors.*`. The amount stays the raw
 * text the user typed and is parsed against the chosen currency.
 */
export const walletFormSchema = z
  .object({
    name: z.string().trim().min(1, 'errors.nameRequired').max(40, 'errors.nameTooLong'),
    amount: z.string(),
    currency: currencyCodeSchema,
    color: z.enum(USER_COLORS as [UserColor, ...UserColor[]]),
    quickPick: z.boolean(),
  })
  .superRefine((value, ctx) => {
    if (value.amount.trim() === '') return; // an empty starting amount means 0
    if (parseAmountInput(value.amount, value.currency) === null) {
      ctx.addIssue({ code: 'custom', path: ['amount'], message: 'errors.amountInvalid' });
    }
  });

export type WalletFormValues = z.infer<typeof walletFormSchema>;

/** Minor units of the form's starting amount; empty input is 0. */
export function initialMinorFromForm(values: WalletFormValues): number {
  return values.amount.trim() === '' ? 0 : (parseAmountInput(values.amount, values.currency) ?? 0);
}
