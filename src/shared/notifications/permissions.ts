import * as Notifications from 'expo-notifications';

export type NotificationPermission = 'granted' | 'denied' | 'undetermined';

export async function getNotificationPermission(): Promise<NotificationPermission> {
  const { status } = await Notifications.getPermissionsAsync();
  return status as NotificationPermission;
}

/**
 * Asks once, at the moment it matters (the first recurring payment), not at startup. After a
 * refusal the system won't ask again; the Recurring tab then links to the system settings.
 */
export async function ensureNotificationPermission(): Promise<NotificationPermission> {
  const current = await getNotificationPermission();
  if (current !== 'undetermined') return current;
  const { status } = await Notifications.requestPermissionsAsync();
  return status as NotificationPermission;
}
