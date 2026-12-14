import type { Href } from 'expo-router';

import { useSettings } from '@/entities/settings/store';
import type { Db } from '@/shared/db/client';
import { i18n } from '@/shared/i18n';
import { getNotificationPermission } from '@/shared/notifications/permissions';
import { cancelReminders, scheduleReminders } from '@/shared/notifications/scheduler';

import { reconcileReminderAt } from './reconcileReminder';
import { liveWalletCount } from './repo';

/** One reminder at a time: scheduling it again under this id replaces the previous one. */
export const RECONCILE_REMINDER_ID = 'reconcile';

/** «Сверить все»: one wallet after another, each asking «Сколько сейчас». */
export function reconcileAllHref(walletIds: readonly string[]): Href | null {
  const [first] = walletIds;
  return first ? `/wallet/amount/${first}?kind=balance&queue=${walletIds.join(',')}` : null;
}

/**
 * Puts the «Пора сверить кошельки» reminder where it belongs now, or takes it away: no wallets,
 * the setting is off, or notifications aren't allowed. Wallets that existed before the reminder
 * did have no reconciliation on record; their count starts today instead of never.
 */
export async function syncReconcileReminder(db: Db, now: Date = new Date()): Promise<void> {
  const hasWallets = liveWalletCount(db) > 0;
  if (hasWallets && useSettings.getState().lastReconciledAt === null) {
    useSettings.getState().markReconciled(now);
  }
  const { lastReconciledAt, reconcileRemindDays } = useSettings.getState();
  const fireAt = hasWallets
    ? reconcileReminderAt(
        lastReconciledAt ? new Date(lastReconciledAt) : null,
        reconcileRemindDays,
        now,
      )
    : null;
  if (fireAt === null || (await getNotificationPermission()) !== 'granted') {
    await cancelReminders([RECONCILE_REMINDER_ID]);
    return;
  }
  await scheduleReminders([
    {
      identifier: RECONCILE_REMINDER_ID,
      fireAt,
      title: i18n.t('wallet.reconcileReminderTitle'),
      body: i18n.t('wallet.reconcileReminderBody'),
    },
  ]);
}
