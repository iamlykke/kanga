import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import * as Notifications from 'expo-notifications';

import { ensureNotificationPermission, getNotificationPermission } from './permissions';

jest.mock('expo-notifications', () => ({
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
}));

const get = Notifications.getPermissionsAsync as unknown as jest.Mock<
  () => Promise<{ status: string; canAskAgain: boolean }>
>;
const request = Notifications.requestPermissionsAsync as unknown as jest.Mock<
  () => Promise<{ status: string }>
>;

beforeEach(() => {
  jest.clearAllMocks();
});

describe('notification permission', () => {
  it('treats Android’s never-asked «denied» as not asked yet, and asks', async () => {
    get.mockResolvedValue({ status: 'denied', canAskAgain: true });
    request.mockResolvedValue({ status: 'granted' });
    expect(await getNotificationPermission()).toBe('undetermined');
    expect(await ensureNotificationPermission()).toBe('granted');
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('does not ask again once the system won’t show the dialog', async () => {
    get.mockResolvedValue({ status: 'denied', canAskAgain: false });
    expect(await ensureNotificationPermission()).toBe('denied');
    expect(request).not.toHaveBeenCalled();
  });

  it('does not ask when already allowed', async () => {
    get.mockResolvedValue({ status: 'granted', canAskAgain: true });
    expect(await ensureNotificationPermission()).toBe('granted');
    expect(request).not.toHaveBeenCalled();
  });
});
