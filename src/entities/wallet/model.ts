import { z } from 'zod';

import { formatDecimalInput, parseAmountInput } from '@/shared/lib/money';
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
    /** «Комиссия за покупки в другой валюте», percent as typed; empty means 0. */
    fee: z.string(),
  })
  .superRefine((value, ctx) => {
    if (parseFeeBp(value.fee) === null) {
      ctx.addIssue({ code: 'custom', path: ['fee'], message: 'errors.feeInvalid' });
    }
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

/** Highest fee the form accepts, in basis points (10 %). */
export const MAX_FEE_BP = 1000;

/** «1,5» → 150 basis points; empty → 0; null if not a percent from 0 to 10 with ≤ 2 decimals. */
export function parseFeeBp(text: string): number | null {
  const normalized = text.replace(/\s/g, '').replace(',', '.');
  if (normalized === '') return 0;
  if (!/^\d+(\.\d{0,2})?$/.test(normalized)) return null;
  const bp = Math.round(Number(normalized) * 100);
  return bp <= MAX_FEE_BP ? bp : null;
}

/** 150 → «1,5»; 0 → empty, so the field shows its «0» placeholder. */
export function formatFeeInput(bp: number): string {
  return bp === 0 ? '' : formatDecimalInput(bp / 100);
}
