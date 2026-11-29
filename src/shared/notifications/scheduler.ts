import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { i18n } from '@/shared/i18n';

export const REMINDERS_CHANNEL_ID = 'reminders';

/** Show reminders even while the app is open. Call once at startup. */
export function configureNotifications(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    void Notifications.setNotificationChannelAsync(REMINDERS_CHANNEL_ID, {
      name: i18n.t('recurring.channelName'),
      importance: AndroidImportance.DEFAULT,
    });
  }
}

export interface ScheduledReminder {
  fireAt: Date;
  title: string;
  body: string;
}

/** Schedules local notifications and returns their ids, in order. */
export async function scheduleReminders(
  reminders: readonly ScheduledReminder[],
): Promise<string[]> {
  const ids: string[] = [];
  for (const reminder of reminders) {
    ids.push(
      await Notifications.scheduleNotificationAsync({
        content: { title: reminder.title, body: reminder.body },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: reminder.fireAt,
          channelId: REMINDERS_CHANNEL_ID,
        },
      }),
    );
  }
  return ids;
}

/** Cancels by stored ids; ids that already fired or are unknown are ignored. */
export async function cancelReminders(ids: readonly string[]): Promise<void> {
  await Promise.all(
    ids.map((id) => Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined)),
  );
}
