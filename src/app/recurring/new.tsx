import { router } from 'expo-router';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useTranslation } from 'react-i18next';

import { categoriesQuery } from '@/entities/category/queries';
import { walletsQuery } from '@/entities/wallet/queries';

import { createRecurring, recurringFieldsFromForm } from '@/entities/recurring/repo';
import { recurringByIdQuery } from '@/entities/recurring/queries';
import { debitIfDue, rescheduleRecurring } from '@/entities/recurring/schedule';
import { RecurringForm } from '@/entities/recurring/ui/RecurringForm';
import { useSettings } from '@/entities/settings/store';
import { db } from '@/shared/db/client';
import { addDays, today } from '@/shared/lib/dates';
import { ensureNotificationPermission } from '@/shared/notifications/permissions';
import { Screen } from '@/shared/ui/Screen';

export default function NewRecurringScreen() {
  const { t } = useTranslation();
  const baseCurrency = useSettings((s) => s.baseCurrency);
  const remindDaysBefore = useSettings((s) => s.defaultRemindDaysBefore);
  const { data: wallets } = useLiveQuery(walletsQuery(db));
  const { data: categories } = useLiveQuery(categoriesQuery(db));

  return (
    <Screen edges={['bottom']} sheet>
      <RecurringForm
        wallets={wallets}
        categories={categories}
        mode="create"
        defaultValues={{
          name: '',
          color: 'violet',
          amount: '',
          currency: baseCurrency,
          period: 'month',
          nextDate: addDays(today(), 1),
          remindDaysBefore,
          autoDebit: false,
          walletId: null,
          categoryId: null,
        }}
        submitLabel={t('recurring.create')}
        onSubmit={(values) => {
          const id = createRecurring(db, recurringFieldsFromForm(values));
          // A charge dated today or earlier is recorded right away, not at the next launch.
          debitIfDue(db, id);
          router.back();
          // The first payment is when reminders start to matter, so that's when we ask.
          void ensureNotificationPermission()
            .then(() => {
              const payment = recurringByIdQuery(db, id).get();
              return payment ? rescheduleRecurring(db, payment) : undefined;
            })
            .catch((e: unknown) => console.warn('[recurring] schedule failed', e));
        }}
      />
    </Screen>
  );
}
