import { eq } from 'drizzle-orm';

import { addExpense } from '@/entities/operation/repo';
import { useRates } from '@/entities/rates/store';
import type { Db } from '@/shared/db/client';
import { recurringPayments, wallets } from '@/shared/db/schema';
import type { RecurringPayment } from '@/shared/db/schema';
import { i18n } from '@/shared/i18n';
import { today } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import { rollForward } from '@/shared/lib/period';
import { getNotificationPermission } from '@/shared/notifications/permissions';
import { cancelReminders, scheduledIds, scheduleReminders } from '@/shared/notifications/scheduler';

import { planAutoDebits } from './autoDebit';
import { upcomingReminders } from './model';
import { allRecurring, setNextDate, setNotificationIds } from './repo';

function reminderTitle(payment: RecurringPayment): string {
  const days = payment.remindDaysBefore;
  const when =
    days === 0
      ? i18n.t('recurring.whenToday')
      : days === 1
        ? i18n.t('recurring.whenTomorrow')
        : i18n.t('recurring.whenInDays', { count: days });
  return i18n.t('recurring.reminderTitle', { name: payment.name, when });
}

/** «recurring:<payment id>:» — every reminder of one payment starts with it. */
function reminderPrefix(paymentId: string): string {
  return `recurring:${paymentId}:`;
}

/**
 * Replaces a payment's scheduled reminders with fresh ones for its next three occurrences.
 * Without permission nothing is scheduled; the ids are cleared so nothing stale is kept.
 */
export async function rescheduleRecurring(
  db: Db,
  payment: RecurringPayment,
  now: Date = new Date(),
): Promise<void> {
  // Everything scheduled for this payment, by id prefix: also catches reminders whose ids were
  // lost by an earlier, overlapping sync, not only the ones stored on the payment.
  const prefix = reminderPrefix(payment.id);
  const scheduled = (await scheduledIds()).filter((id) => id.startsWith(prefix));
  if ((await getNotificationPermission()) !== 'granted') {
    await cancelReminders([...scheduled, ...payment.notificationIds]);
    setNotificationIds(db, payment.id, []);
    return;
  }
  const body = formatMoney(payment.amountMinor, payment.currency);
  const reminders = upcomingReminders(payment, now).map((r) => ({
    identifier: `${prefix}${r.paymentDate}`,
    fireAt: r.fireAt,
    title: reminderTitle(payment),
    body,
  }));
  const keep = new Set(reminders.map((r) => r.identifier));
  await cancelReminders([...scheduled, ...payment.notificationIds].filter((id) => !keep.has(id)));
  // Same ids replace what is already scheduled, so this never adds a duplicate.
  const ids = await scheduleReminders(reminders);
  setNotificationIds(db, payment.id, ids);
}

/**
 * «Списывается сам»: records every charge that has come due as an expense on its own date and
 * moves the payment on. Re-reads the payment inside the transaction, so two overlapping syncs
 * can't record the same charge twice. Returns false when it couldn't debit (no rate yet, or the
 * wallet is gone), so the date is left alone.
 */
export function debitIfDue(db: Db, paymentId: string, now: Date = new Date()): boolean {
  const todayDate = today(now);
  const rates = useRates.getState().cache;
  return db.transaction((tx) => {
    const payment = tx
      .select()
      .from(recurringPayments)
      .where(eq(recurringPayments.id, paymentId))
      .get();
    if (!payment?.autoDebit || !payment.walletId || !payment.categoryId) return false;
    const wallet = tx.select().from(wallets).where(eq(wallets.id, payment.walletId)).get();
    if (!wallet || wallet.deletedAt !== null) return false;

    const plan = planAutoDebits(payment, wallet, todayDate, rates);
    if (!plan) return payment.nextDate > todayDate;
    for (const debit of plan.debits) {
      addExpense(
        tx,
        {
          walletId: wallet.id,
          categoryId: payment.categoryId,
          amountMinor: debit.amountMinor,
          date: debit.date,
          note: payment.name,
          paid: debit.paid,
        },
        now,
      );
    }
    tx.update(recurringPayments)
      .set({ nextDate: plan.nextDate })
      .where(eq(recurringPayments.id, payment.id))
      .run();
    return true;
  });
}

let running: Promise<void> | null = null;

/**
 * On start and on return to the foreground: records due auto-debits, moves past dates of
 * reminder-only payments forward by whole periods (FR-023, even after months away) and tops
 * reminders back up to three per payment. Runs one at a time: start and «app became active»
 * often fire together, and two parallel runs used to schedule reminders twice.
 */
export function syncRecurring(db: Db, now: Date = new Date()): Promise<void> {
  running ??= runSync(db, now).finally(() => {
    running = null;
  });
  return running;
}

async function runSync(db: Db, now: Date): Promise<void> {
  const todayDate = today(now);
  const payments = allRecurring(db);

  // Reminders of payments that no longer exist, or left over with random ids by older versions.
  const known = payments.map((p) => reminderPrefix(p.id));
  await cancelReminders(
    (await scheduledIds()).filter((id) => !known.some((prefix) => id.startsWith(prefix))),
  );

  for (const listed of payments) {
    // Due but not debited (no rate yet, wallet deleted): the date stays, so the charge isn't lost.
    const debited = !listed.autoDebit || debitIfDue(db, listed.id, now);
    const payment = allRecurring(db).find((p) => p.id === listed.id);
    if (!payment) continue;
    const nextDate = debited
      ? rollForward(payment.nextDate, payment.period, payment.anchorDay, todayDate)
      : payment.nextDate;
    if (nextDate !== payment.nextDate) setNextDate(db, payment.id, nextDate);
    await rescheduleRecurring(db, { ...payment, nextDate }, now);
  }
}

/** Cancels a payment's reminders before it is deleted. */
export async function cancelRecurringReminders(payment: RecurringPayment): Promise<void> {
  const prefix = reminderPrefix(payment.id);
  const scheduled = (await scheduledIds()).filter((id) => id.startsWith(prefix));
  await cancelReminders([...scheduled, ...payment.notificationIds]);
}
