import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { categoriesQuery } from '@/entities/category/queries';
import { walletsQuery } from '@/entities/wallet/queries';

import { recurringByIdQuery } from '@/entities/recurring/queries';
import {
  recurringFieldsFromForm,
  removeRecurring,
  updateRecurring,
} from '@/entities/recurring/repo';
import {
  cancelRecurringReminders,
  debitIfDue,
  rescheduleRecurring,
} from '@/entities/recurring/schedule';
import { RecurringForm } from '@/entities/recurring/ui/RecurringForm';
import type { RemindDaysBefore } from '@/entities/settings/model';
import { db } from '@/shared/db/client';
import { fromMinor } from '@/shared/lib/money';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Screen } from '@/shared/ui/Screen';
import { useConfirm } from '@/shared/ui/ConfirmDialog';

export default function RecurringScreen() {
  const { t } = useTranslation();
  const { alert, dialog } = useConfirm();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, updatedAt } = useLiveQuery(recurringByIdQuery(db, id), [id]);
  const { data: wallets } = useLiveQuery(walletsQuery(db));
  const { data: categories } = useLiveQuery(categoriesQuery(db));
  if (updatedAt === undefined) return null;

  const payment = data[0];
  if (!payment) {
    return (
      <Screen edges={['bottom']} sheet>
        <EmptyState icon="calendar-sync-outline" title={t('recurring.notFound')} />
      </Screen>
    );
  }

  const confirmDelete = () =>
    alert(t('recurring.deleteTitle', { name: payment.name }), t('recurring.deleteBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => {
          void cancelRecurringReminders(payment);
          removeRecurring(db, payment.id);
          router.back();
        },
      },
    ]);

  return (
    <Screen edges={['bottom']} sheet>
      <Stack.Screen options={{ title: payment.name }} />
      <RecurringForm
        wallets={wallets}
        categories={categories}
        mode="edit"
        defaultValues={{
          name: payment.name,
          color: payment.color,
          amount: String(fromMinor(payment.amountMinor, payment.currency)).replace('.', ','),
          currency: payment.currency,
          period: payment.period,
          nextDate: payment.nextDate,
          remindDaysBefore: payment.remindDaysBefore as RemindDaysBefore,
          autoDebit: payment.autoDebit,
          walletId: payment.walletId,
          categoryId: payment.categoryId,
        }}
        submitLabel={t('common.save')}
        onSubmit={(values) => {
          updateRecurring(db, payment.id, recurringFieldsFromForm(values));
          debitIfDue(db, payment.id);
          router.back();
          const updated = recurringByIdQuery(db, payment.id).get();
          if (updated) {
            rescheduleRecurring(db, updated).catch((e: unknown) =>
              console.warn('[recurring] schedule failed', e),
            );
          }
        }}
      />
      <Button
        label={t('recurring.delete')}
        variant="danger"
        icon="delete-outline"
        onPress={confirmDelete}
      />
      {dialog}
    </Screen>
  );
}
