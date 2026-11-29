import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, SectionList, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { groupByDay, type DaySection } from '@/entities/operation/aggregate';
import { walletHistoryQuery, type WalletHistoryRow } from '@/entities/operation/queries';
import { addTopup, deleteBalanceOperation, setBalance } from '@/entities/operation/repo';
import { HistoryRow } from '@/entities/operation/ui/HistoryRow';
import { deleteTransfer } from '@/entities/transfer/repo';
import { useWallets } from '@/entities/wallet/useWallets';
import { db } from '@/shared/db/client';
import { formatDayMonth } from '@/shared/i18n';
import { today, type DayLabel } from '@/shared/lib/dates';
import { formatMoney, fromMinor } from '@/shared/lib/money';
import { makeStyles, useTheme } from '@/shared/theme';
import { AmountPromptSheet } from '@/shared/ui/AmountPromptSheet';
import { AppText } from '@/shared/ui/AppText';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Icon } from '@/shared/ui/Icon';
import { Screen } from '@/shared/ui/Screen';
import { TotalCard } from '@/shared/ui/TotalCard';

type Sheet = 'topup' | 'balance' | null;

/** A wallet: balance, «Пополнить» / «Изменить баланс», and everything that moved its money. */
export default function WalletScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { wallets } = useWallets();
  const wallet = wallets.find((w) => w.id === id);
  const { data: history } = useLiveQuery(walletHistoryQuery(db, id), [id]);
  const [sheet, setSheet] = useState<Sheet>(null);

  const todayDate = today();
  const sections = useMemo(() => groupByDay(history, todayDate), [history, todayDate]);

  const confirmDelete = useCallback(
    (title: string, body: string, remove: () => void) =>
      Alert.alert(title, body, [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('common.delete'), style: 'destructive', onPress: remove },
      ]),
    [t],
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
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Stack.Screen
        options={{
          title: wallet.name,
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
          <AppText variant="footnote" tone="secondary" weight="medium" style={styles.day}>
            {dayTitle(section.label)}
          </AppText>
        )}
        renderItem={({ item, index, section }) => (
          <HistoryRow
            row={item}
            isFirst={index === 0}
            isLast={index === section.data.length - 1}
            onPress={openRow}
          />
        )}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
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
    </SafeAreaView>
  );
}

const useStyles = makeStyles((t) => ({
  safe: { flex: 1, backgroundColor: t.colors.background },
  content: { paddingHorizontal: t.spacing.lg, paddingBottom: t.spacing.xxl },
  header: { gap: t.spacing.lg, paddingTop: t.spacing.lg },
  actions: { flexDirection: 'row', gap: t.spacing.sm },
  action: { flex: 1 },
  day: { paddingTop: t.spacing.xl, paddingBottom: t.spacing.sm, paddingHorizontal: t.spacing.xs },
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
