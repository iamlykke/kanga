import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { useRates } from '@/entities/rates/store';
import { useNewWallet } from '@/entities/pro/useNewWallet';
import { ProPill } from '@/entities/pro/ui/ProPill';
import { useSettings } from '@/entities/settings/store';
import { balancesByWallet, totalMoney } from '@/entities/wallet/balance';
import { walletTotalsBeforeQuery } from '@/entities/wallet/queries';
import { reconcileAllHref } from '@/entities/wallet/reconcileSchedule';
import { WalletCard } from '@/entities/wallet/ui/WalletCard';
import { useWallets } from '@/entities/wallet/useWallets';
import { makeStyles, useTheme } from '@/shared/theme';
import { AddRow } from '@/shared/ui/AddRow';
import { EmptyState } from '@/shared/ui/EmptyState';
import { db } from '@/shared/db/client';
import { formatDayMonth } from '@/shared/i18n';
import { monthRange, today } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import { AppText } from '@/shared/ui/AppText';
import { DeltaChip } from '@/shared/ui/DeltaChip';
import { BottomSheet } from '@/shared/ui/BottomSheet';
import { InkButton } from '@/shared/ui/InkButton';
import { Money } from '@/shared/ui/Money';
import { Screen } from '@/shared/ui/Screen';
import { TabHeader } from '@/shared/ui/TabHeader';
import { TotalCard } from '@/shared/ui/TotalCard';

export default function WalletsScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();
  const { wallets, total } = useWallets();
  const [pickOpen, setPickOpen] = useState(false);
  const baseCurrency = useSettings((s) => s.baseCurrency);
  const rates = useRates((s) => s.cache);
  // «Всего денег» at the start of the month, to show how much it changed since.
  const monthStart = monthRange(today()).start;
  const { data: before } = useLiveQuery(walletTotalsBeforeQuery(db, monthStart), [monthStart]);
  const startTotal = totalMoney(wallets, balancesByWallet(wallets, before), baseCurrency, rates);
  const change = total.totalMinor - startTotal.totalMinor;
  const changeText = `${change > 0 ? '+' : change < 0 ? '−' : ''}${formatMoney(Math.abs(change), baseCurrency)}`;
  const reconcile = (id: string) => router.push(`/wallet/amount/${id}?kind=balance`);
  const reconcileAll = () => {
    const href = reconcileAllHref(wallets.map((w) => w.id));
    if (href) router.push(href);
  };
  const openWallet = useCallback((id: string) => router.push(`/wallet/${id}`), []);
  const newWallet = useNewWallet();
  const addWallet = newWallet.open;
  const openTransfer = () => router.push('/transfer/new');
  const topUp = (id: string) => router.push(`/wallet/amount/${id}?kind=topup`);
  // One wallet goes straight to the amount; with several, a sheet asks which one.
  const startTopUp = () => {
    const only = wallets.length === 1 ? wallets[0] : undefined;
    if (only) topUp(only.id);
    else setPickOpen(true);
  };

  return (
    <Screen gap={24}>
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
            amountMinor={total.totalMinor}
            currency={baseCurrency}
            approx={total.approx}
            partial={total.partial}
            badge={
              change !== 0 ? (
                <DeltaChip
                  change={change}
                  goodWhen="up"
                  // The sign is in the amount; the colour says good or bad. No arrow, no «≈».
                  arrow={false}
                  label={t('wallet.sinceStart', {
                    amount: changeText,
                    date: formatDayMonth(monthStart),
                  })}
                />
              ) : null
            }
          >
            {/* Reconciling is the everyday action, so it comes first. */}
            <View style={styles.actions}>
              <InkButton label={t('wallet.reconcile')} onPress={reconcileAll} />
              <InkButton label={t('wallet.topUp')} onPress={startTopUp} />
              <InkButton label={t('transfer.open')} onPress={openTransfer} />
            </View>
          </TotalCard>
          <View style={styles.list}>
            {wallets.map((wallet) => (
              <WalletCard
                key={wallet.id}
                wallet={wallet}
                onPress={openWallet}
                onReconcile={reconcile}
              />
            ))}
            <AddRow
              label={t('wallet.add')}
              onPress={addWallet}
              trailing={newWallet.locked ? <ProPill /> : undefined}
            />
          </View>
          <BottomSheet
            visible={pickOpen}
            title={t('wallet.topUpWhich')}
            onClose={() => setPickOpen(false)}
          >
            {wallets.map((wallet) => (
              <Pressable
                key={wallet.id}
                onPress={() => {
                  setPickOpen(false);
                  topUp(wallet.id);
                }}
                accessibilityRole="button"
                style={({ pressed }) => [styles.pickRow, pressed && styles.pickRowPressed]}
              >
                <View
                  style={[styles.dot, { backgroundColor: theme.colors.user[wallet.color].solid }]}
                />
                <AppText variant="bodyLarge" style={styles.pickName} numberOfLines={1}>
                  {wallet.name}
                </AppText>
                <Money amountMinor={wallet.balanceMinor} currency={wallet.currency} size="body" />
              </Pressable>
            ))}
          </BottomSheet>
        </>
      )}
    </Screen>
  );
}

const useStyles = makeStyles((t) => ({
  // 10 between cards, as in kanga-redesign.pen.
  list: { gap: 10 },
  actions: { flexDirection: 'row', gap: t.spacing.sm },
  pickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.spacing.md,
    minHeight: 52,
    borderRadius: t.radius.sm,
    paddingHorizontal: t.spacing.sm,
  },
  pickRowPressed: { backgroundColor: t.colors.surfacePressed },
  pickName: { flex: 1 },
  dot: { width: 10, height: 10, borderRadius: 5 },
}));
