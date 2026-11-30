import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { categoriesQuery } from '@/entities/category/queries';
import { expenseQuery } from '@/entities/operation/queries';
import { deleteExpense, updateExpense } from '@/entities/operation/repo';
import { ExpenseForm } from '@/entities/operation/ui/ExpenseForm';
import { useRates } from '@/entities/rates/store';
import { useSettings } from '@/entities/settings/store';
import { allWalletsQuery } from '@/entities/wallet/queries';
import { db } from '@/shared/db/client';
import { formatAmountInput } from '@/shared/lib/money';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Screen } from '@/shared/ui/Screen';
import { useConfirm } from '@/shared/ui/ConfirmDialog';

export default function EditExpenseScreen() {
  const { t } = useTranslation();
  const { alert, dialog } = useConfirm();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: rows, updatedAt } = useLiveQuery(expenseQuery(db, id), [id]);
  const { data: allWallets } = useLiveQuery(allWalletsQuery(db));
  const { data: categories } = useLiveQuery(categoriesQuery(db));
  const myCurrencies = useSettings((s) => s.myCurrencies);
  const rates = useRates((s) => s.cache);

  if (updatedAt === undefined) return null;
  const expense = rows[0];
  const current = allWallets.find((w) => w.id === expense?.walletId);

  if (!expense || !current) {
    return (
      <Screen edges={['bottom']}>
        <EmptyState icon="cart-outline" title={t('expense.notFound')} />
      </Screen>
    );
  }

  // The expense keeps its currency: it may move only to a live wallet with the same one.
  const wallets = allWallets.filter(
    (w) => w.id === current.id || (w.deletedAt === null && w.currency === current.currency),
  );

  const paid =
    expense.paidAmountMinor !== null && expense.paidCurrency !== null
      ? { amountMinor: expense.paidAmountMinor, currency: expense.paidCurrency }
      : null;

  const confirmDelete = () =>
    alert(t('expense.deleteTitle'), t('expense.deleteBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => {
          deleteExpense(db, expense.id);
          router.back();
        },
      },
    ]);

  return (
    <>
      <ExpenseForm
        wallets={wallets}
        categories={categories}
        myCurrencies={myCurrencies}
        rates={rates}
        defaultValues={{
          // A foreign expense opens in the currency it was paid in, with the debit beside it.
          amount: formatAmountInput(
            paid?.amountMinor ?? expense.amountMinor,
            paid?.currency ?? current.currency,
          ),
          currency: paid?.currency ?? current.currency,
          debit: paid ? formatAmountInput(expense.amountMinor, current.currency) : '',
          walletId: expense.walletId,
          categoryId: expense.categoryId ?? '',
          date: expense.date,
          note: expense.note ?? '',
        }}
        onClose={() => router.back()}
        onSubmit={(values) => {
          updateExpense(db, expense.id, {
            walletId: values.walletId,
            categoryId: values.categoryId,
            amountMinor: values.amountMinor,
            date: values.date,
            note: values.note,
            paid: values.paid,
          });
          router.back();
        }}
        footer={
          <Button
            label={t('expense.delete')}
            variant="danger"
            icon="delete-outline"
            onPress={confirmDelete}
          />
        }
      />
      {dialog}
    </>
  );
}
