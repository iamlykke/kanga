import { z } from 'zod';

import type { DebtDirection } from '@/shared/db/schema';
import { parseAmountInput } from '@/shared/lib/money';
import { currencyCodeSchema, isoDateSchema } from '@/shared/lib/zod';

/**
 * Debt form (data-model.md: Debt.direction, Debt.person, Debt.amountMinor, Debt.dueDate,
 * Debt.note). The amount stays the raw text and is parsed against the chosen currency.
 */
export const debtFormSchema = z
  .object({
    direction: z.enum(['i_owe', 'owed_to_me'] as const satisfies readonly DebtDirection[]),
    person: z.string().trim().min(1, 'errors.personRequired').max(40, 'errors.nameTooLong'),
    amount: z.string(),
    currency: currencyCodeSchema,
    dueDate: isoDateSchema.nullable(),
    note: z.string().trim().max(120, 'errors.debtNoteTooLong'),
  })
  .superRefine((value, ctx) => {
    if (value.amount.trim() === '') {
      ctx.addIssue({ code: 'custom', path: ['amount'], message: 'errors.amountRequired' });
      return;
    }
    const minor = parseAmountInput(value.amount, value.currency);
    if (minor === null) {
      ctx.addIssue({ code: 'custom', path: ['amount'], message: 'errors.amountInvalid' });
    } else if (minor === 0) {
      ctx.addIssue({ code: 'custom', path: ['amount'], message: 'errors.amountPositive' });
    }
  });

export type DebtFormValues = z.infer<typeof debtFormSchema>;
