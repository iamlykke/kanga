import { z } from 'zod';

import type { OperationRow } from '@/shared/db/schema';
import type { CurrencyCode } from '@/shared/lib/currency';
import type { IsoDate } from '@/shared/lib/dates';
import { parseAmountInput } from '@/shared/lib/money';
import { isoDateSchema } from '@/shared/lib/zod';

/**
 * A wallet operation as the app sees it (data-model.md: Operation.kind, Operation.amountMinor,
 * Operation.note). The table stores all kinds in one shape; this union makes the rules explicit:
 * only expenses have a category and a note, only transfer halves have a transfer id. Currency is
 * always the wallet's.
 */
interface OperationBase {
  id: string;
  walletId: string;
  amountMinor: number;
  date: IsoDate;
  createdAt: string;
  updatedAt: string;
}

export type Operation =
  | (OperationBase & { kind: 'expense'; categoryId: string; note: string | null })
  | (OperationBase & { kind: 'topup' })
  | (OperationBase & { kind: 'adjustment' })
  | (OperationBase & { kind: 'transfer_out' | 'transfer_in'; transferId: string });

export function toOperation(row: OperationRow): Operation {
  const base: OperationBase = {
    id: row.id,
    walletId: row.walletId,
    amountMinor: row.amountMinor,
    date: row.date,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
  switch (row.kind) {
    case 'expense':
      if (row.categoryId === null) throw new Error(`Expense ${row.id} has no category`);
      return { ...base, kind: 'expense', categoryId: row.categoryId, note: row.note };
    case 'topup':
      return { ...base, kind: 'topup' };
    case 'adjustment':
      return { ...base, kind: 'adjustment' };
    case 'transfer_out':
    case 'transfer_in':
      if (row.transferId === null) throw new Error(`Transfer half ${row.id} has no transfer id`);
      return { ...base, kind: row.kind, transferId: row.transferId };
  }
}

/**
 * Expense form (data-model.md: Operation.amountMinor, Operation.note). The amount is the raw
 * text and is parsed against the selected wallet's currency, which only the caller knows, so
 * the schema is built per form with a currency lookup.
 */
export function expenseFormSchema(currencyOf: (walletId: string) => CurrencyCode | undefined) {
  return z
    .object({
      amount: z.string(),
      walletId: z.string().min(1, 'errors.walletRequired'),
      categoryId: z.string().min(1, 'errors.categoryRequired'),
      date: isoDateSchema,
      note: z.string().trim().max(80, 'errors.noteTooLong'),
    })
    .superRefine((value, ctx) => {
      const currency = currencyOf(value.walletId);
      if (!currency) return; // reported by walletId
      if (value.amount.trim() === '') {
        ctx.addIssue({ code: 'custom', path: ['amount'], message: 'errors.amountRequired' });
        return;
      }
      const minor = parseAmountInput(value.amount, currency);
      if (minor === null) {
        ctx.addIssue({ code: 'custom', path: ['amount'], message: 'errors.amountInvalid' });
      } else if (minor === 0) {
        ctx.addIssue({ code: 'custom', path: ['amount'], message: 'errors.amountPositive' });
      }
    });
}

export type ExpenseFormValues = z.infer<ReturnType<typeof expenseFormSchema>>;
