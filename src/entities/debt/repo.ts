import { eq } from 'drizzle-orm';

import type { Db } from '@/shared/db/client';
import { debts, type Debt } from '@/shared/db/schema';
import { newId } from '@/shared/lib/id';
import { parseAmountInput } from '@/shared/lib/money';

import type { DebtFormValues } from './model';

type DebtFields = Pick<
  Debt,
  'direction' | 'person' | 'amountMinor' | 'currency' | 'dueDate' | 'note'
>;

/** Form values to stored fields; call only with values that passed `debtFormSchema`. */
export function debtFieldsFromForm(values: DebtFormValues): DebtFields {
  const amountMinor = parseAmountInput(values.amount, values.currency);
  if (amountMinor === null || amountMinor <= 0) throw new Error('Invalid debt amount');
  const note = values.note.trim();
  return {
    direction: values.direction,
    person: values.person.trim(),
    amountMinor,
    currency: values.currency,
    dueDate: values.dueDate,
    note: note === '' ? null : note,
  };
}

export function createDebt(db: Db, fields: DebtFields, now: Date = new Date()): string {
  const id = newId();
  db.insert(debts)
    .values({ id, ...fields, createdAt: now.toISOString() })
    .run();
  return id;
}

export function updateDebt(db: Db, id: string, fields: DebtFields): void {
  db.update(debts).set(fields).where(eq(debts.id, id)).run();
}

/** «Долг отдан» / «Долг вернули»: the debt is gone, with no history (data-model.md, Debt). Wallets stay. */
export function settleDebt(db: Db, id: string): void {
  db.delete(debts).where(eq(debts.id, id)).run();
}
