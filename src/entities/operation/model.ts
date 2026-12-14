import { z } from 'zod';

import type { OperationRow } from '@/shared/db/schema';
import type { CurrencyCode } from '@/shared/lib/currency';
import type { IsoDate } from '@/shared/lib/dates';
import { convert, type Rates } from '@/shared/lib/convert';
import { formatAmountInput, parseAmountInput } from '@/shared/lib/money';
import { currencyCodeSchema, isoDateSchema } from '@/shared/lib/zod';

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
  | (OperationBase & {
      kind: 'expense';
      categoryId: string;
      note: string | null;
      /** Set when paid in another currency: what the receipt said. */
      paid: { amountMinor: number; currency: CurrencyCode } | null;
    })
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
      return {
        ...base,
        kind: 'expense',
        categoryId: row.categoryId,
        note: row.note,
        paid:
          row.paidAmountMinor !== null && row.paidCurrency !== null
            ? { amountMinor: row.paidAmountMinor, currency: row.paidCurrency }
            : null,
      };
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

type AmountIssue = 'errors.amountRequired' | 'errors.amountInvalid' | 'errors.amountPositive';

function amountIssue(text: string, currency: CurrencyCode): AmountIssue | null {
  if (text.trim() === '') return 'errors.amountRequired';
  const minor = parseAmountInput(text, currency);
  if (minor === null) return 'errors.amountInvalid';
  return minor === 0 ? 'errors.amountPositive' : null;
}

/**
 * Expense form (data-model.md: Operation.amountMinor, Operation.note). `amount` is what was paid,
 * in `currency`; when that isn't the wallet's currency, `debit` is what left the wallet, in the
 * wallet's currency. Amounts stay raw text; the wallet's currency is looked up per form.
 */
export function expenseFormSchema(
  currencyOf: (walletId: string) => CurrencyCode | undefined,
  /** «Другое»: an expense saved without a category goes there. Without one, a category is required. */
  fallbackCategoryId?: string,
) {
  return z
    .object({
      amount: z.string(),
      currency: currencyCodeSchema,
      debit: z.string(),
      walletId: z.string().min(1, 'errors.walletRequired'),
      categoryId: z.string(),
      date: isoDateSchema,
      note: z.string().trim().max(80, 'errors.noteTooLong'),
    })
    .superRefine((value, ctx) => {
      if (value.categoryId === '' && !fallbackCategoryId) {
        ctx.addIssue({ code: 'custom', path: ['categoryId'], message: 'errors.categoryRequired' });
      }
      const walletCurrency = currencyOf(value.walletId);
      if (!walletCurrency) return; // reported by walletId
      const paid = amountIssue(value.amount, value.currency);
      if (paid) ctx.addIssue({ code: 'custom', path: ['amount'], message: paid });
      if (value.currency !== walletCurrency) {
        const debit = amountIssue(value.debit, walletCurrency);
        if (debit) ctx.addIssue({ code: 'custom', path: ['debit'], message: debit });
      }
    });
}

export type ExpenseFormValues = z.infer<ReturnType<typeof expenseFormSchema>>;

/** What the form saves: the wallet debit, plus the receipt amount when it was another currency. */
export interface ExpenseAmounts {
  amountMinor: number;
  paid: { amountMinor: number; currency: CurrencyCode } | null;
}

/** Turns valid form values into minor units; null if they don't parse. */
export function expenseAmounts(
  values: Pick<ExpenseFormValues, 'amount' | 'currency' | 'debit'>,
  walletCurrency: CurrencyCode,
): ExpenseAmounts | null {
  const paidMinor = parseAmountInput(values.amount, values.currency);
  if (paidMinor === null) return null;
  if (values.currency === walletCurrency) return { amountMinor: paidMinor, paid: null };
  const debitMinor = parseAmountInput(values.debit, walletCurrency);
  if (debitMinor === null) return null;
  return { amountMinor: debitMinor, paid: { amountMinor: paidMinor, currency: values.currency } };
}

/**
 * «Спишется с кошелька» to prefill: the paid amount converted at the cached rate, plus the
 * wallet's fee on foreign-currency payments (basis points). Empty without a number or a rate.
 */
export function suggestDebitText(
  paidText: string,
  paidCurrency: CurrencyCode,
  walletCurrency: CurrencyCode,
  feeBp: number,
  rates: Rates | null,
): string {
  const paidMinor = parseAmountInput(paidText, paidCurrency);
  if (paidMinor === null || paidMinor === 0) return '';
  const converted = convert(
    { amountMinor: paidMinor, currency: paidCurrency },
    walletCurrency,
    rates,
  );
  if (converted === null) return '';
  return formatAmountInput(Math.round((converted * (10000 + feeBp)) / 10000), walletCurrency);
}
