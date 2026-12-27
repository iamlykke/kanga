import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import '@/shared/i18n';
import type { Category, Wallet } from '@/shared/db/schema';
import { asCurrencyCode } from '@/shared/lib/currency';
import { asIsoDate } from '@/shared/lib/dates';
import { ThemeProvider } from '@/shared/theme';
import { pressAtOnce } from '@/shared/testing/pressAtOnce';

import { ExpenseForm, type ExpenseSubmit } from './ExpenseForm';

jest.mock('react-native-keyboard-controller', () => {
  const { ScrollView } = jest.requireActual<typeof import('react-native')>('react-native');
  return { KeyboardAwareScrollView: ScrollView };
});

jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(),
  impactAsync: jest.fn(),
  ImpactFeedbackStyle: { Medium: 'medium' },
}));

/** Types an amount on the in-app keypad, one key at a time. */
async function typeAmount(digits: string) {
  for (const digit of digits) {
    await fireEvent.press(screen.getByRole('keyboardkey', { name: digit }));
  }
}

const wallet = (id: string, name: string, quickPick = true): Wallet => ({
  id,
  name,
  currency: asCurrencyCode('RSD'),
  initialMinor: 0,
  color: 'violet',
  quickPick,
  fxFeeBp: 100,
  createdAt: '2026-11-01T00:00:00.000Z',
  deletedAt: null,
});

const food: Category = {
  id: 'food',
  name: 'Еда',
  icon: 'cart-outline',
  color: 'teal',
  isStarter: true,
  isFavorite: true,
  isFallback: false,
  sortOrder: 0,
};

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

async function renderForm(onSubmit: (values: ExpenseSubmit) => void) {
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider>
        <ExpenseForm
          wallets={[wallet('personal', 'Личный'), wallet('business', 'Бизнес')]}
          categories={[food]}
          myCurrencies={[asCurrencyCode('RSD'), asCurrencyCode('EUR')]}
          rates={{ base: asCurrencyCode('EUR'), rates: { EUR: 1, RSD: 117 } }}
          defaultValues={{
            amount: '',
            currency: asCurrencyCode('RSD'),
            debit: '',
            walletId: 'business',
            categoryId: '',
            date: asIsoDate('2026-11-29'),
            note: '',
          }}
          onClose={() => {}}
          onSubmit={onSubmit}
        />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
}

describe('ExpenseForm', () => {
  it('keeps every digit when keys come faster than the screen redraws', async () => {
    const onSubmit = jest.fn<(values: ExpenseSubmit) => void>();
    await renderForm(onSubmit);
    await fireEvent.press(screen.getByRole('radio', { name: 'Еда' }));
    await pressAtOnce('4', '5', '0', 'Сохранить', 'Сохранить');
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());

    expect(screen.getByLabelText('Сумма')).toHaveTextContent(/450/);
    expect(onSubmit).toHaveBeenCalledTimes(1); // the second tap adds nothing
    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({ amountMinor: 450 });
  });

  it('debits the wallet for the whole amount when saved right after the last digit', async () => {
    const onSubmit = jest.fn<(values: ExpenseSubmit) => void>();
    await renderForm(onSubmit);
    await typeAmount('1');
    await fireEvent.press(screen.getByText('Платёж в другой валюте'));
    await fireEvent.press(screen.getByRole('button', { name: 'EUR' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'Еда' }));
    await pressAtOnce('0', 'Сохранить');
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());

    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({
      amountMinor: 1182,
      paid: { amountMinor: 1000, currency: 'EUR' },
    });
  });

  it('preselects the default wallet', async () => {
    await renderForm(jest.fn());
    expect(screen.getByRole('button', { name: /Бизнес/, selected: true })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Личный/, selected: false })).toBeTruthy();
  });

  it('shows an error next to a zero amount and does not save', async () => {
    const onSubmit = jest.fn();
    await renderForm(onSubmit);
    await typeAmount('0');
    await fireEvent.press(screen.getByRole('radio', { name: 'Еда' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Сохранить' }));

    expect(await screen.findByText('Сумма должна быть больше нуля')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('saves the amount in minor units with the chosen wallet and category', async () => {
    const onSubmit = jest.fn<(values: ExpenseSubmit) => void>();
    await renderForm(onSubmit);
    await typeAmount('150');
    await fireEvent.press(screen.getByRole('radio', { name: 'Еда' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Сохранить' }));

    await screen.findByLabelText('Сумма'); // let the async submit settle
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({
      amountMinor: 150,
      walletId: 'business',
      categoryId: 'food',
    });
  });

  it('pays in another currency: debits the wallet at the rate plus its fee', async () => {
    const onSubmit = jest.fn<(values: ExpenseSubmit) => void>();
    await renderForm(onSubmit);
    await typeAmount('10');
    await fireEvent.press(screen.getByText('Платёж в другой валюте'));
    await fireEvent.press(screen.getByRole('button', { name: 'EUR' }));
    // 10 EUR × 117 = 1 170 RSD, +1 % fee = 1 181,7, rounded to whole dinars.
    expect(await screen.findByDisplayValue('1182')).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: 'Еда' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Сохранить' }));

    await screen.findByLabelText('Сумма');
    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({
      amountMinor: 1182,
      paid: { amountMinor: 1000, currency: 'EUR' },
    });
  });
});
