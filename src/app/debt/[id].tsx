import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { debtQuery } from '@/entities/debt/queries';
import { debtFieldsFromForm, settleDebt, updateDebt } from '@/entities/debt/repo';
import { DebtForm } from '@/entities/debt/ui/DebtForm';
import { db } from '@/shared/db/client';
import { fromMinor } from '@/shared/lib/money';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Screen } from '@/shared/ui/Screen';
import { useConfirm } from '@/shared/ui/ConfirmDialog';

export default function DebtScreen() {
  const { t } = useTranslation();
  const { alert, dialog } = useConfirm();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, updatedAt } = useLiveQuery(debtQuery(db, id), [id]);
  if (updatedAt === undefined) return null;

  const debt = data[0];
  if (!debt) {
    return (
      <Screen edges={['bottom']} sheet>
        <EmptyState icon="handshake-outline" title={t('debt.notFound')} />
      </Screen>
    );
  }

  const confirmDelete = () =>
    alert(t('debt.deleteTitle'), t('debt.deleteBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => {
          settleDebt(db, debt.id);
          router.back();
        },
      },
    ]);

  return (
    <Screen edges={['bottom']} sheet>
      <DebtForm
        mode="edit"
        defaultValues={{
          direction: debt.direction,
          person: debt.person,
          amount: String(fromMinor(debt.amountMinor, debt.currency)).replace('.', ','),
          currency: debt.currency,
          dueDate: debt.dueDate,
          note: debt.note ?? '',
        }}
        submitLabel={t('common.save')}
        onSubmit={(values) => {
          updateDebt(db, debt.id, debtFieldsFromForm(values));
          router.back();
        }}
      />
      <Button
        label={t('debt.delete')}
        variant="danger"
        icon="delete-outline"
        onPress={confirmDelete}
      />
      {dialog}
    </Screen>
  );
}
