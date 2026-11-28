import { router } from 'expo-router';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useSettings } from '@/entities/settings/store';
import { WalletCard } from '@/entities/wallet/ui/WalletCard';
import { useWallets } from '@/entities/wallet/useWallets';
import { formatMoney } from '@/shared/lib/money';
import { makeStyles } from '@/shared/theme';
import { AddRow } from '@/shared/ui/AddRow';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Screen } from '@/shared/ui/Screen';
import { TabHeader } from '@/shared/ui/TabHeader';
import { TotalCard } from '@/shared/ui/TotalCard';

export default function WalletsScreen() {
  const { t } = useTranslation();
  const styles = useStyles();
  const { wallets, total } = useWallets();
  const baseCurrency = useSettings((s) => s.baseCurrency);
  const openWallet = useCallback((id: string) => router.push(`/wallet/${id}`), []);
  const addWallet = () => router.push('/wallet/new');

  return (
    <Screen>
      <TabHeader title={t('screens.wallets')} />
      {wallets.length === 0 ? (
        <EmptyState
          icon="wallet-outline"
          title={t('wallet.emptyTitle')}
          body={t('wallet.emptyBody')}
          action={{ label: t('wallet.add'), onPress: addWallet }}
        />
      ) : (
        <>
          <TotalCard
            label={t('wallet.totalMoney')}
            value={formatMoney(total.totalMinor, baseCurrency)}
            approx={total.approx}
            partial={total.partial}
          />
          <View style={styles.list}>
            {wallets.map((wallet) => (
              <WalletCard key={wallet.id} wallet={wallet} onPress={openWallet} />
            ))}
            <View style={styles.add}>
              <AddRow label={t('wallet.add')} onPress={addWallet} />
            </View>
          </View>
        </>
      )}
    </Screen>
  );
}

const useStyles = makeStyles((t) => ({
  // Cards sit close together (8 px), as approved for the Wallets tab.
  list: { gap: t.spacing.sm },
  add: { marginTop: t.spacing.xs },
}));
