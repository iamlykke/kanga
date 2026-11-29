import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { debtsQuery } from '@/entities/debt/queries';
import { settleDebt } from '@/entities/debt/repo';
import { splitAndSortDebts } from '@/entities/debt/sort';
import { DebtCard } from '@/entities/debt/ui/DebtCard';
import { db } from '@/shared/db/client';
import type { Debt } from '@/shared/db/schema';
import { today, type IsoDate } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import { makeStyles } from '@/shared/theme';
import { AddRow } from '@/shared/ui/AddRow';
import { AppText } from '@/shared/ui/AppText';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Screen } from '@/shared/ui/Screen';
import { TabHeader } from '@/shared/ui/TabHeader';
import { useConfirm } from '@/shared/ui/ConfirmDialog';

export default function DebtsScreen() {
  const { t } = useTranslation();
  const { alert, dialog } = useConfirm();
  const styles = useStyles();
  const { data } = useLiveQuery(debtsQuery(db));
  const { iOwe, owedToMe } = useMemo(() => splitAndSortDebts(data), [data]);
  const todayDate = today();

  const addDebt = () => router.push('/debt/new');
  const open = useCallback((id: string) => router.push(`/debt/${id}`), []);
  const settle = useCallback(
    (debt: Debt) =>
      alert(
        t('debt.settleTitle'),
        t('debt.settleBody', {
          person: debt.person,
          amount: formatMoney(debt.amountMinor, debt.currency),
        }),
        [
          { text: t('common.cancel'), style: 'cancel' },
          { text: t('debt.settleConfirm'), onPress: () => settleDebt(db, debt.id) },
        ],
      ),
    [alert, t],
  );

  return (
    <Screen>
      <TabHeader title={t('screens.debts')} />
      {data.length === 0 ? (
        <EmptyState
          icon="handshake-outline"
          title={t('debt.emptyTitle')}
          body={t('debt.emptyBody')}
          action={{ label: t('debt.add'), onPress: addDebt }}
        />
      ) : (
        <>
          <Section
            title={t('debt.iOwe')}
            debts={iOwe}
            today={todayDate}
            onOpen={open}
            onSettle={settle}
          />
          <Section
            title={t('debt.owedToMe')}
            debts={owedToMe}
            today={todayDate}
            onOpen={open}
            onSettle={settle}
          />
          <View style={styles.add}>
            <AddRow label={t('debt.add')} onPress={addDebt} />
          </View>
        </>
      )}
      {dialog}
    </Screen>
  );
}

function Section({
  title,
  debts,
  today: todayDate,
  onOpen,
  onSettle,
}: {
  title: string;
  debts: Debt[];
  today: IsoDate;
  onOpen: (id: string) => void;
  onSettle: (debt: Debt) => void;
}) {
  const styles = useStyles();
  if (debts.length === 0) return null;
  return (
    <View style={styles.section}>
      <AppText
        variant="footnote"
        tone="secondary"
        weight="medium"
        accessibilityRole="header"
        style={styles.title}
      >
        {title}
      </AppText>
      {debts.map((debt) => (
        <DebtCard key={debt.id} debt={debt} today={todayDate} onOpen={onOpen} onSettle={onSettle} />
      ))}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  section: { gap: t.spacing.sm },
  title: { paddingHorizontal: t.spacing.xs, paddingTop: t.spacing.sm },
  add: { marginTop: t.spacing.xs },
}));
