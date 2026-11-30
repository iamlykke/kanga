import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { useSettings } from '@/entities/settings/store';
import { softDeleteWallet, updateWallet, walletHasOperations } from '@/entities/wallet/repo';
import { formatFeeInput, parseFeeBp } from '@/entities/wallet/model';
import { WalletForm } from '@/entities/wallet/ui/WalletForm';
import { useWallets } from '@/entities/wallet/useWallets';
import { db } from '@/shared/db/client';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Screen } from '@/shared/ui/Screen';
import { useConfirm } from '@/shared/ui/ConfirmDialog';

/** «Настройки кошелька»: name, currency, colour, quick pick, delete. Opened from the wallet's header. */
export default function WalletSettingsScreen() {
  const { t } = useTranslation();
  const { alert, dialog } = useConfirm();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { wallets } = useWallets();
  const wallet = wallets.find((w) => w.id === id);

  if (!wallet) {
    return (
      <Screen edges={['bottom']} sheet>
        <EmptyState icon="wallet-outline" title={t('wallet.notFound')} />
      </Screen>
    );
  }

  const confirmDelete = () =>
    alert(t('wallet.deleteTitle', { name: wallet.name }), t('wallet.deleteBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => {
          softDeleteWallet(db, wallet.id);
          const settings = useSettings.getState();
          if (settings.lastUsedWalletId === wallet.id) settings.setLastUsedWallet(null);
          // The wallet screen underneath is gone too, so close both.
          router.dismissTo('/wallets');
        },
      },
    ]);

  return (
    <Screen edges={['bottom']} sheet>
      <WalletForm
        // Remount when the wallet changes so the form shows the saved values.
        key={`${wallet.id}:${wallet.name}:${wallet.color}:${wallet.quickPick}:${wallet.currency}:${wallet.fxFeeBp}`}
        mode="edit"
        currencyLocked={walletHasOperations(db, wallet.id)}
        defaultValues={{
          name: wallet.name,
          amount: '',
          currency: wallet.currency,
          color: wallet.color,
          quickPick: wallet.quickPick,
          fee: formatFeeInput(wallet.fxFeeBp),
        }}
        submitLabel={t('common.save')}
        onSubmit={(values) => {
          updateWallet(db, wallet.id, {
            name: values.name,
            currency: values.currency,
            color: values.color,
            quickPick: values.quickPick,
            fxFeeBp: parseFeeBp(values.fee) ?? 0,
          });
          router.back();
        }}
      />

      <Button
        label={t('wallet.delete')}
        variant="danger"
        icon="delete-outline"
        onPress={confirmDelete}
      />
      {dialog}
    </Screen>
  );
}
