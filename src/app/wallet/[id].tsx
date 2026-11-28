import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, View } from 'react-native';

import { addTopup, setBalance } from '@/entities/operation/repo';
import { useSettings } from '@/entities/settings/store';
import { softDeleteWallet, updateWallet, walletHasOperations } from '@/entities/wallet/repo';
import { WalletForm } from '@/entities/wallet/ui/WalletForm';
import { useWallets } from '@/entities/wallet/useWallets';
import { db } from '@/shared/db/client';
import { formatMoney, fromMinor } from '@/shared/lib/money';
import { makeStyles } from '@/shared/theme';
import { AmountPromptSheet } from '@/shared/ui/AmountPromptSheet';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Screen } from '@/shared/ui/Screen';
import { TotalCard } from '@/shared/ui/TotalCard';

type Sheet = 'topup' | 'balance' | null;

export default function WalletScreen() {
  const { t } = useTranslation();
  const styles = useStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { wallets } = useWallets();
  const wallet = wallets.find((w) => w.id === id);
  const [sheet, setSheet] = useState<Sheet>(null);

  if (!wallet) {
    return (
      <Screen edges={['bottom']}>
        <EmptyState icon="wallet-outline" title={t('wallet.notFound')} />
      </Screen>
    );
  }

  const confirmDelete = () =>
    Alert.alert(t('wallet.deleteTitle', { name: wallet.name }), t('wallet.deleteBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => {
          softDeleteWallet(db, wallet.id);
          const settings = useSettings.getState();
          if (settings.lastUsedWalletId === wallet.id) settings.setLastUsedWallet(null);
          router.back();
        },
      },
    ]);

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ title: wallet.name }} />
      <TotalCard
        label={t('wallet.balance')}
        value={formatMoney(wallet.balanceMinor, wallet.currency)}
      />
      <View style={styles.actions}>
        <View style={styles.action}>
          <Button label={t('wallet.topUp')} icon="plus" onPress={() => setSheet('topup')} />
        </View>
        <View style={styles.action}>
          <Button
            label={t('wallet.setBalance')}
            variant="secondary"
            onPress={() => setSheet('balance')}
          />
        </View>
      </View>

      <WalletForm
        // Remount when the wallet changes so the form shows the saved values.
        key={`${wallet.id}:${wallet.name}:${wallet.color}:${wallet.quickPick}:${wallet.currency}`}
        mode="edit"
        currencyLocked={walletHasOperations(db, wallet.id)}
        defaultValues={{
          name: wallet.name,
          amount: '',
          currency: wallet.currency,
          color: wallet.color,
          quickPick: wallet.quickPick,
        }}
        submitLabel={t('common.save')}
        submitVariant="secondary"
        onSubmit={(values) => {
          updateWallet(db, wallet.id, {
            name: values.name,
            currency: values.currency,
            color: values.color,
            quickPick: values.quickPick,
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

      {sheet === 'topup' && (
        <AmountPromptSheet
          visible
          title={t('wallet.topUpTitle')}
          currency={wallet.currency}
          onSubmit={(minor) => addTopup(db, wallet.id, minor)}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === 'balance' && (
        <AmountPromptSheet
          visible
          title={t('wallet.setBalanceTitle')}
          currency={wallet.currency}
          initialText={String(Math.max(0, fromMinor(wallet.balanceMinor, wallet.currency)))}
          allowZero
          onSubmit={(minor) => setBalance(db, wallet.id, minor)}
          onClose={() => setSheet(null)}
        />
      )}
    </Screen>
  );
}

const useStyles = makeStyles((t) => ({
  actions: { flexDirection: 'row', gap: t.spacing.sm },
  action: { flex: 1 },
}));
