import { beforeEach, expect, it, jest } from '@jest/globals';
import { render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import WalletAmountScreen from '@/app/wallet/amount/[id]';
import '@/shared/i18n';
import { pressAtOnce } from '@/shared/testing/pressAtOnce';
import { ThemeProvider } from '@/shared/theme';

const mockParams = { id: 'w', kind: 'topup' };
const mockAddTopup = jest.fn();
const mockSetBalance = jest.fn();

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), replace: jest.fn(), setParams: jest.fn() },
  Stack: { Screen: () => null },
  useLocalSearchParams: () => mockParams,
}));
jest.mock('expo-haptics', () => ({
  selectionAsync: async () => {},
  notificationAsync: async () => {},
  NotificationFeedbackType: { Success: 'success' },
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/shared/db/client', () => ({ db: {} }));
jest.mock('@/entities/operation/repo', () => ({
  addTopup: (...args: unknown[]) => mockAddTopup(...args),
  setBalance: (...args: unknown[]) => mockSetBalance(...args),
}));
jest.mock('@/entities/wallet/reconcileSchedule', () => ({ syncReconcileReminder: async () => {} }));
jest.mock('@/shared/notifications/permissions', () => ({
  ensureNotificationPermission: async () => true,
}));
jest.mock('@/shared/ui/Screen', () => ({ Screen: () => null }));
jest.mock('@/entities/wallet/useWallets', () => ({
  useWallets: () => ({
    wallets: [{ id: 'w', name: 'Личный', currency: 'RSD', color: 'violet', balanceMinor: 12345 }],
  }),
}));

const metrics = {
  frame: { x: 0, y: 0, width: 360, height: 640 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

async function open(kind: 'topup' | 'balance') {
  mockParams.kind = kind;
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider>
        <WalletAmountScreen />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
});

it('tops up by every digit typed, once, however fast «Сохранить» follows', async () => {
  await open('topup');
  await pressAtOnce('4', '5', '0', 'Сохранить', 'Сохранить');
  expect(mockAddTopup.mock.calls).toEqual([[{}, 'w', 450, null]]);
});

it('reconciles to every digit typed, replacing the current balance', async () => {
  await open('balance');
  await pressAtOnce('4', '5', '0', 'Сохранить');
  expect(mockSetBalance.mock.calls).toEqual([[{}, 'w', 450]]);
});

it('backspace edits the current balance', async () => {
  await open('balance');
  await pressAtOnce('Стереть', 'Стереть', 'Сохранить');
  expect(mockSetBalance.mock.calls).toEqual([[{}, 'w', 123]]);
});
