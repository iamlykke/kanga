import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { useSettings } from '@/entities/settings/store';
import { createWalletFromForm } from '@/entities/wallet/create';
import { initialMinorFromForm } from '@/entities/wallet/model';
import { WalletForm } from '@/entities/wallet/ui/WalletForm';
import { db } from '@/shared/db/client';
import { Screen } from '@/shared/ui/Screen';

export default function NewWalletScreen() {
  const { t } = useTranslation();
  const baseCurrency = useSettings((s) => s.baseCurrency);

  return (
    <Screen edges={['bottom']} sheet>
      <WalletForm
        mode="create"
        defaultValues={{
          name: '',
          amount: '',
          currency: baseCurrency,
          color: 'violet',
          quickPick: true,
          fee: '',
        }}
        submitLabel={t('wallet.create')}
        onSubmit={(values) => {
          createWalletFromForm(db, {
            name: values.name,
            currency: values.currency,
            initialMinor: initialMinorFromForm(values),
            color: values.color,
            quickPick: values.quickPick,
          });
          router.back();
        }}
      />
    </Screen>
  );
}
