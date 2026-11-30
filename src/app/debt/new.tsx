import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { createDebt, debtFieldsFromForm } from '@/entities/debt/repo';
import { DebtForm } from '@/entities/debt/ui/DebtForm';
import { useSettings } from '@/entities/settings/store';
import { db } from '@/shared/db/client';
import { Screen } from '@/shared/ui/Screen';

export default function NewDebtScreen() {
  const { t } = useTranslation();
  const baseCurrency = useSettings((s) => s.baseCurrency);
  return (
    <Screen edges={['bottom']} sheet>
      <DebtForm
        mode="create"
        defaultValues={{
          direction: 'i_owe',
          person: '',
          amount: '',
          currency: baseCurrency,
          dueDate: null,
          note: '',
        }}
        submitLabel={t('debt.create')}
        onSubmit={(values) => {
          createDebt(db, debtFieldsFromForm(values));
          router.back();
        }}
      />
    </Screen>
  );
}
