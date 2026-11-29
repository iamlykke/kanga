import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { categoriesQuery } from '@/entities/category/queries';
import { expenseQuery } from '@/entities/operation/queries';
import { deleteExpense, updateExpense } from '@/entities/operation/repo';
import { ExpenseForm } from '@/entities/operation/ui/ExpenseForm';
import { allWalletsQuery } from '@/entities/wallet/queries';
import { db } from '@/shared/db/client';
import { fromMinor } from '@/shared/lib/money';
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
    <Screen edges={['bottom']}>
      <ExpenseForm
        wallets={wallets}
        categories={categories}
        defaultValues={{
          amount: String(fromMinor(expense.amountMinor, current.currency)).replace('.', ','),
          walletId: expense.walletId,
          categoryId: expense.categoryId ?? '',
          date: expense.date,
          note: expense.note ?? '',
        }}
        onSubmit={(values) => {
          updateExpense(db, expense.id, {
            walletId: values.walletId,
            categoryId: values.categoryId,
            amountMinor: values.amountMinor,
            date: values.date,
            note: values.note,
          });
          router.back();
        }}
      />
      <Button
        label={t('expense.delete')}
        variant="danger"
        icon="delete-outline"
        onPress={confirmDelete}
      />
      {dialog}
    </Screen>
  );
}
