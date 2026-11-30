import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, SectionList, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { groupByDay, type DaySection } from '@/entities/operation/aggregate';
import { walletHistoryQuery, type WalletHistoryRow } from '@/entities/operation/queries';
import { deleteBalanceOperation } from '@/entities/operation/repo';
import { HistoryRow } from '@/entities/operation/ui/HistoryRow';
import { deleteTransfer } from '@/entities/transfer/repo';
import { useWallets } from '@/entities/wallet/useWallets';
import { db } from '@/shared/db/client';
import { formatDayMonth } from '@/shared/i18n';
import { today, type DayLabel } from '@/shared/lib/dates';
import { makeStyles, useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui/AppText';
import { InkButton } from '@/shared/ui/InkButton';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Icon } from '@/shared/ui/Icon';
import { Screen } from '@/shared/ui/Screen';
import { TotalCard } from '@/shared/ui/TotalCard';
import { useConfirm } from '@/shared/ui/ConfirmDialog';

/** A wallet: balance, «Пополнить» / «Изменить баланс», and everything that moved its money. */
export default function WalletScreen() {
  const { t } = useTranslation();
  const { alert, dialog } = useConfirm();
  const theme = useTheme();
  const styles = useStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { wallets } = useWallets();
  const wallet = wallets.find((w) => w.id === id);
  const { data: history } = useLiveQuery(walletHistoryQuery(db, id), [id]);

  const todayDate = today();
  const sections = useMemo(() => groupByDay(history, todayDate), [history, todayDate]);

  const confirmDelete = useCallback(
    (title: string, body: string, remove: () => void) =>
      alert(title, body, [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('common.delete'), style: 'destructive', onPress: remove },
      ]),
    [alert, t],
  );

  const openRow = useCallback(
    (row: WalletHistoryRow) => {
      switch (row.kind) {
        case 'expense':
          router.push(`/expense/${row.id}`);
          return;
        case 'transfer_out':
        case 'transfer_in': {
          const transferId = row.transferId;
          if (transferId === null) return;
          confirmDelete(t('wallet.deleteTransferTitle'), t('wallet.deleteTransferBody'), () =>
            deleteTransfer(db, transferId),
          );
          return;
        }
        case 'topup':
        case 'adjustment':
          confirmDelete(
            t(row.kind === 'topup' ? 'wallet.deleteTopupTitle' : 'wallet.deleteAdjustmentTitle'),
            t('wallet.deleteBalanceOpBody'),
            () => deleteBalanceOperation(db, row.id),
          );
      }
    },
    [confirmDelete, t],
  );

  if (!wallet) {
    return (
      <Screen edges={['bottom']}>
        <EmptyState icon="wallet-outline" title={t('wallet.notFound')} />
      </Screen>
    );
  }

  const dayTitle = (label: DayLabel) => {
    if (label.kind === 'today') return t('date.today');
    if (label.kind === 'yesterday') return t('date.yesterday');
    return formatDayMonth(label.date);
  };

  const header = (
    <View style={styles.header}>
      <TotalCard
        label={t('wallet.balance')}
        amountMinor={wallet.balanceMinor}
        currency={wallet.currency}
      >
        <View style={styles.actions}>
          <InkButton
            label={t('wallet.topUp')}
            icon="plus"
            onPress={() => router.push(`/wallet/amount/${wallet.id}?kind=topup`)}
          />
          <InkButton
            label={t('wallet.setBalance')}
            onPress={() => router.push(`/wallet/amount/${wallet.id}?kind=balance`)}
          />
        </View>
      </TotalCard>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Stack.Screen
        options={{
          title: wallet.name,
          // The wallet page is grey, so its header is too: no separate bar on top.
          headerStyle: { backgroundColor: theme.colors.background },
          headerRight: () => (
            <Pressable
              onPress={() => router.push(`/wallet/edit/${wallet.id}`)}
              accessibilityRole="button"
              accessibilityLabel={t('wallet.settings')}
              hitSlop={8}
              style={({ pressed }) => [styles.headerButton, pressed && styles.headerPressed]}
            >
              <Icon name="cog-outline" size={24} color={theme.colors.textSecondary} />
            </Pressable>
          ),
        }}
      />
      <SectionList<WalletHistoryRow, DaySection<WalletHistoryRow>>
        sections={sections}
        keyExtractor={(row) => row.id}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <AppText variant="body" tone="muted" style={styles.empty}>
            {t('wallet.historyEmpty')}
          </AppText>
        }
        renderSectionHeader={({ section }) => (
          <AppText variant="footnote" tone="secondary" weight="semibold" style={styles.day}>
            {dayTitle(section.label)}
          </AppText>
        )}
        renderItem={({ item }) => <HistoryRow row={item} onPress={openRow} />}
        ItemSeparatorComponent={RowGap}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      />
      {dialog}
    </SafeAreaView>
  );
}

/** 8 between history rows, as on Home. */
function RowGap() {
  const styles = useStyles();
  return <View style={styles.rowGap} />;
}

const useStyles = makeStyles((t) => ({
  safe: { flex: 1, backgroundColor: t.colors.background },
  content: { paddingHorizontal: t.spacing.lg + t.spacing.xs, paddingBottom: t.spacing.xxl },
  header: { gap: t.spacing.lg, paddingTop: t.spacing.lg },
  rowGap: { height: t.spacing.sm },
  actions: { flexDirection: 'row', gap: t.spacing.sm },
  day: { paddingTop: 20, paddingBottom: t.spacing.md },
  empty: { paddingTop: t.spacing.xl, paddingHorizontal: t.spacing.xs, textAlign: 'center' },
  headerButton: {
    width: t.hitTarget,
    height: t.hitTarget,
    borderRadius: t.hitTarget / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerPressed: { backgroundColor: t.colors.surfacePressed },
}));
