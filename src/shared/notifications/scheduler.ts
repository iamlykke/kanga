import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { i18n } from '@/shared/i18n';

export const REMINDERS_CHANNEL_ID = 'reminders';

/** Resolves to whether our own Android channel exists; on iOS there are no channels. */
let channelReady: Promise<boolean> = Promise.resolve(false);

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
    channelReady = createRemindersChannel();
    // The channel is created before settings load, while texts are still in Russian. Creating it
    // again with the same id renames it, so the name in system settings follows the app language.
    i18n.on('languageChanged', () => {
      channelReady = createRemindersChannel();
    });
  }
}

function createRemindersChannel(): Promise<boolean> {
  return Notifications.setNotificationChannelAsync(REMINDERS_CHANNEL_ID, {
    name: i18n.t('recurring.channelName'),
    importance: AndroidImportance.DEFAULT,
  })
    .then(() => true)
    .catch((e: unknown) => {
      // Expo Go on some Android versions rejects channel creation (a native NullPointerException).
      // Reminders still go out on the default channel, so this must not crash startup.
      console.warn('[notifications] reminders channel unavailable, using the default one', e);
      return false;
    });
}

export interface ScheduledReminder {
  /**
   * Stable id, e.g. «recurring:<payment>:<date>». Scheduling the same id again replaces the
   * notification instead of adding a second one, so repeated syncs can't stack duplicates.
   */
  identifier: string;
  fireAt: Date;
  title: string;
  body: string;
}

/** Ids of everything currently scheduled by the app. */
export async function scheduledIds(): Promise<string[]> {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  return all.map((n) => n.identifier);
}

/** Schedules local notifications and returns their ids, in order. */
export async function scheduleReminders(
  reminders: readonly ScheduledReminder[],
): Promise<string[]> {
  const ids: string[] = [];
  const channelId = (await channelReady) ? REMINDERS_CHANNEL_ID : undefined;
  for (const reminder of reminders) {
    ids.push(
      await Notifications.scheduleNotificationAsync({
        identifier: reminder.identifier,
        content: { title: reminder.title, body: reminder.body },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: reminder.fireAt,
          channelId,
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
