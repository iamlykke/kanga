import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { categoriesQuery } from '@/entities/category/queries';
import { addExpense } from '@/entities/operation/repo';
import { ExpenseForm } from '@/entities/operation/ui/ExpenseForm';
import { useRates } from '@/entities/rates/store';
import { useSettings } from '@/entities/settings/store';
import { createWalletFromForm } from '@/entities/wallet/create';
import { initialMinorFromForm } from '@/entities/wallet/model';
import { walletsQuery } from '@/entities/wallet/queries';
import { FirstWalletForm } from '@/entities/wallet/ui/FirstWalletForm';
import { db } from '@/shared/db/client';
import type { Wallet } from '@/shared/db/schema';
import { today } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import { showToast } from '@/shared/ui/Toast';

/** Last used wallet if it still exists, else the first quick-pick one (FR-010). */
function defaultWalletId(wallets: readonly Wallet[], lastUsed: string | null): string {
  return (
    wallets.find((w) => w.id === lastUsed)?.id ??
    wallets.find((w) => w.quickPick)?.id ??
    wallets[0]?.id ??
    ''
  );
}

export default function NewExpenseScreen() {
  const { t } = useTranslation();
  const { data: wallets, updatedAt } = useLiveQuery(walletsQuery(db));
  const { data: categories } = useLiveQuery(categoriesQuery(db));
  const lastUsedWalletId = useSettings((s) => s.lastUsedWalletId);
  const myCurrencies = useSettings((s) => s.myCurrencies);
  const baseCurrency = useSettings((s) => s.baseCurrency);
  const rates = useRates((s) => s.cache);

  if (updatedAt === undefined) return null; // first read not done yet

  // No wallet yet: add the first one here, then the same screen becomes the expense form.
  if (wallets.length === 0) {
    return (
      <FirstWalletForm
        currency={baseCurrency}
        onClose={() => router.back()}
        onSubmit={(values) => {
          const id = createWalletFromForm(db, {
            name: values.name,
            currency: values.currency,
            initialMinor: initialMinorFromForm(values),
            color: values.color,
            quickPick: values.quickPick,
          });
          useSettings.getState().setLastUsedWallet(id);
        }}
      />
    );
  }

  const walletId = defaultWalletId(wallets, lastUsedWalletId);
  const walletCurrency = wallets.find((w) => w.id === walletId)?.currency ?? wallets[0]!.currency;

  return (
    <ExpenseForm
      wallets={wallets}
      categories={categories}
      submitLabel={t('expense.add')}
      myCurrencies={myCurrencies}
      rates={rates}
      defaultValues={{
        amount: '',
        currency: walletCurrency,
        debit: '',
        walletId,
        categoryId: '',
        date: today(),
        note: '',
      }}
      onClose={() => router.back()}
      onSubmit={(values) => {
        addExpense(db, {
          walletId: values.walletId,
          categoryId: values.categoryId,
          amountMinor: values.amountMinor,
          date: values.date,
          note: values.note,
          paid: values.paid,
        });
        useSettings.getState().setLastUsedWallet(values.walletId);
        const category = categories.find((c) => c.id === values.categoryId);
        const wallet = wallets.find((w) => w.id === values.walletId);
        if (wallet) {
          const shown = values.paid ?? {
            amountMinor: values.amountMinor,
            currency: wallet.currency,
          };
          showToast(
            t('toast.expenseAdded'),
            `−${formatMoney(shown.amountMinor, shown.currency)}${category ? ` · ${category.name}` : ''}`,
          );
        }
        router.back();
      }}
    />
  );
}
