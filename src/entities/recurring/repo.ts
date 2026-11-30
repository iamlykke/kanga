import { eq } from 'drizzle-orm';

import type { Db } from '@/shared/db/client';
import { recurringPayments, type RecurringPayment } from '@/shared/db/schema';
import { parseIsoDate, type IsoDate } from '@/shared/lib/dates';
import { newId } from '@/shared/lib/id';
import { parseAmountInput } from '@/shared/lib/money';

import type { RecurringFormValues } from './model';

type RecurringFields = Pick<
  RecurringPayment,
  | 'name'
  | 'color'
  | 'amountMinor'
  | 'currency'
  | 'period'
  | 'anchorDay'
  | 'nextDate'
  | 'remindDaysBefore'
  | 'autoDebit'
  | 'walletId'
  | 'categoryId'
>;

/**
 * Form values to stored fields; call only with values that passed `recurringFormSchema`. The
 * anchor day is the day of the chosen date, so a payment on the 31st keeps returning to the 31st.
 */
export function recurringFieldsFromForm(values: RecurringFormValues): RecurringFields {
  const amountMinor = parseAmountInput(values.amount, values.currency);
  if (amountMinor === null || amountMinor <= 0) throw new Error('Invalid recurring amount');
  return {
    name: values.name.trim(),
    color: values.color,
    amountMinor,
    currency: values.currency,
    period: values.period,
    anchorDay: parseIsoDate(values.nextDate).getDate(),
    nextDate: values.nextDate,
    remindDaysBefore: values.remindDaysBefore,
    autoDebit: values.autoDebit,
    // A manual payment keeps no wallet or category, so switching it off leaves nothing stale.
    walletId: values.autoDebit ? values.walletId : null,
    categoryId: values.autoDebit ? values.categoryId : null,
  };
}

export function createRecurring(db: Db, fields: RecurringFields, now: Date = new Date()): string {
  const id = newId();
  db.insert(recurringPayments)
    .values({ id, ...fields, createdAt: now.toISOString() })
    .run();
  return id;
}

export function updateRecurring(db: Db, id: string, fields: RecurringFields): void {
  db.update(recurringPayments).set(fields).where(eq(recurringPayments.id, id)).run();
}

export function removeRecurring(db: Db, id: string): void {
  db.delete(recurringPayments).where(eq(recurringPayments.id, id)).run();
}

export function setNextDate(db: Db, id: string, nextDate: IsoDate): void {
  db.update(recurringPayments).set({ nextDate }).where(eq(recurringPayments.id, id)).run();
}

export function setNotificationIds(db: Db, id: string, notificationIds: string[]): void {
  db.update(recurringPayments).set({ notificationIds }).where(eq(recurringPayments.id, id)).run();
}

export function allRecurring(db: Db): RecurringPayment[] {
  return db.select().from(recurringPayments).all();
}
