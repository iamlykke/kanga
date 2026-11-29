import type { Db } from '@/shared/db/client';
import type { RecurringPayment } from '@/shared/db/schema';
import { i18n } from '@/shared/i18n';
import { today } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import { rollForward } from '@/shared/lib/period';
import { getNotificationPermission } from '@/shared/notifications/permissions';
import { cancelReminders, scheduleReminders } from '@/shared/notifications/scheduler';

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

/**
 * Replaces a payment's scheduled reminders with fresh ones for its next three occurrences.
 * Without permission nothing is scheduled; the ids are cleared so nothing stale is kept.
 */
export async function rescheduleRecurring(
  db: Db,
  payment: RecurringPayment,
  now: Date = new Date(),
): Promise<void> {
  await cancelReminders(payment.notificationIds);
  if ((await getNotificationPermission()) !== 'granted') {
    setNotificationIds(db, payment.id, []);
    return;
  }
  const body = formatMoney(payment.amountMinor, payment.currency);
  const ids = await scheduleReminders(
    upcomingReminders(payment, now).map((r) => ({
      fireAt: r.fireAt,
      title: reminderTitle(payment),
      body,
    })),
  );
  setNotificationIds(db, payment.id, ids);
}

/**
 * On start and on return to the foreground: moves past dates forward by whole periods (FR-023,
 * even after months away) and tops reminders back up to three per payment.
 */
export async function syncRecurring(db: Db, now: Date = new Date()): Promise<void> {
  const todayDate = today(now);
  for (const payment of allRecurring(db)) {
    const nextDate = rollForward(payment.nextDate, payment.period, payment.anchorDay, todayDate);
    if (nextDate !== payment.nextDate) setNextDate(db, payment.id, nextDate);
    await rescheduleRecurring(db, { ...payment, nextDate }, now);
  }
}

/** Cancels a payment's reminders before it is deleted. */
export async function cancelRecurringReminders(payment: RecurringPayment): Promise<void> {
  await cancelReminders(payment.notificationIds);
}
