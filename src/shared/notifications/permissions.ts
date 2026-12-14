import * as Notifications from 'expo-notifications';

export type NotificationPermission = 'granted' | 'denied' | 'undetermined';

/**
 * «undetermined» while the system can still show its dialog. Android 13+ reports a permission
 * that was never asked for as «denied» with `canAskAgain`, so status alone would skip the
 * dialog and send the user to the system settings straight away.
 */
export async function getNotificationPermission(): Promise<NotificationPermission> {
  const { status, canAskAgain } = await Notifications.getPermissionsAsync();
  if (status === 'granted') return 'granted';
  return canAskAgain ? 'undetermined' : 'denied';
}

/**
 * Asks once, at the moment it matters (the first recurring payment), not at startup. After a
 * refusal the system won't ask again; the Recurring tab then links to the system settings.
 */
export async function ensureNotificationPermission(): Promise<NotificationPermission> {
  const current = await getNotificationPermission();
  if (current !== 'undetermined') return current;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted' ? 'granted' : 'denied';
}
