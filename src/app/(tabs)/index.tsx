import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { SectionList, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CategoryBar } from '@/entities/category/ui/CategoryBar';
import {
  categoryShares,
  groupByDay,
  monthSpent,
  type DaySection,
  type MonthExpense,
} from '@/entities/operation/aggregate';
import { monthExpensesQuery } from '@/entities/operation/queries';
import { ExpenseRow } from '@/entities/operation/ui/ExpenseRow';
import { useRates } from '@/entities/rates/store';
import { useSettings } from '@/entities/settings/store';
import { db } from '@/shared/db/client';
import { formatDayMonth, monthPrepositional } from '@/shared/i18n';
import { today, type DayLabel } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import { makeStyles } from '@/shared/theme';
import { AppText } from '@/shared/ui/AppText';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Fab } from '@/shared/ui/Fab';
import { TabHeader } from '@/shared/ui/TabHeader';
import { TotalCard } from '@/shared/ui/TotalCard';

export default function HomeScreen() {
  const { t } = useTranslation();
  const styles = useStyles();
  const todayDate = today();
  const { data } = useLiveQuery(monthExpensesQuery(db, todayDate), [todayDate.slice(0, 7)]);
  const rows: MonthExpense[] = data;
  const baseCurrency = useSettings((s) => s.baseCurrency);
  const rates = useRates((s) => s.cache);

  const { total, shares, sections } = useMemo(
    () => ({
      total: monthSpent(rows, baseCurrency, rates),
      shares: categoryShares(rows, baseCurrency, rates),
      sections: groupByDay(rows, todayDate),
    }),
    [rows, baseCurrency, rates, todayDate],
  );

  const addExpense = useCallback(() => router.push('/expense/new'), []);
  const openExpense = useCallback((id: string) => router.push(`/expense/${id}`), []);

  const dayTitle = (label: DayLabel) => {
    if (label.kind === 'today') return t('date.today');
    if (label.kind === 'yesterday') return t('date.yesterday');
    return formatDayMonth(label.date);
  };

  const header = (
    <View style={styles.header}>
      <TabHeader title={t('screens.home')} />
      <TotalCard
        label={t('home.spentIn', { month: monthPrepositional(todayDate) })}
        value={formatMoney(total.totalMinor, baseCurrency)}
        approx={total.approx}
        partial={total.partial}
      />
      <CategoryBar shares={shares} />
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <SectionList<MonthExpense, DaySection>
        sections={sections}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <EmptyState
            icon="receipt-text-outline"
            title={t('home.emptyTitle')}
            body={t('home.emptyBody')}
            action={{ label: t('expense.add'), onPress: addExpense }}
          />
        }
        renderSectionHeader={({ section }) => (
          <AppText variant="footnote" tone="secondary" weight="medium" style={styles.day}>
            {dayTitle(section.label)}
          </AppText>
        )}
        renderItem={({ item, index, section }) => (
          <ExpenseRow
            expense={item}
            isFirst={index === 0}
            isLast={index === section.data.length - 1}
            onPress={openExpense}
          />
        )}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      />
      <Fab accessibilityLabel={t('expense.add')} onPress={addExpense} />
    </SafeAreaView>
  );
}

const useStyles = makeStyles((t) => ({
  safe: { flex: 1, backgroundColor: t.colors.background },
  // Bottom padding clears the «+» button (56) plus its offset, so the last row stays tappable.
  content: { paddingHorizontal: t.spacing.lg, paddingBottom: 56 + t.spacing.lg * 2 },
  header: { gap: t.spacing.lg },
  day: { paddingTop: t.spacing.xl, paddingBottom: t.spacing.sm, paddingHorizontal: t.spacing.xs },
}));
