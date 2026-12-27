import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SectionList, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AdBanner } from '@/entities/ads/ui/AdBanner';
import { AdChoiceSheet } from '@/entities/ads/ui/AdChoiceSheet';
import { StatsChoiceSheet } from '@/entities/analytics/ui/StatsChoiceSheet';
import { categoriesQuery } from '@/entities/category/queries';
import { TopCategories } from '@/entities/category/ui/TopCategories';
import {
  categoryShares,
  groupByDay,
  monthDelta,
  monthSpent,
  type DaySection,
  type MonthExpense,
} from '@/entities/operation/aggregate';
import {
  firstExpenseDateQuery,
  monthExpensesQuery,
  monthDecreasesQuery,
  monthIncreasesQuery,
  monthIncomeQuery,
} from '@/entities/operation/queries';
import { ExpenseRow } from '@/entities/operation/ui/ExpenseRow';
import { useRates } from '@/entities/rates/store';
import { useSettings } from '@/entities/settings/store';
import { HAS_ADS, IS_RUSTORE } from '@/shared/config/store';
import { db } from '@/shared/db/client';
import type { Category } from '@/shared/db/schema';
import { formatDayMonth, monthPrepositional, monthTitle } from '@/shared/i18n';
import { sumInBase } from '@/shared/lib/convert';
import { formatMoney } from '@/shared/lib/money';
import {
  monthRange,
  sameDayLastMonth,
  today,
  type DayLabel,
  type IsoDate,
} from '@/shared/lib/dates';
import { makeStyles } from '@/shared/theme';
import { AppText } from '@/shared/ui/AppText';
import { DeltaChip } from '@/shared/ui/DeltaChip';
import { EmptyState } from '@/shared/ui/EmptyState';
import { MonthPicker } from '@/shared/ui/MonthPicker';
import { TabHeader } from '@/shared/ui/TabHeader';
import { TotalCard } from '@/shared/ui/TotalCard';

/** The share of money that left wallets by reconciliations («Без записи»). */
const UNRECORDED_ID = '__unrecorded';

export default function HomeScreen() {
  const { t } = useTranslation();
  const styles = useStyles();
  const todayDate = today();
  // The month on screen: any day in it; the current month by default.
  const [month, setMonth] = useState<IsoDate>(todayDate);
  const [pickerOpen, setPickerOpen] = useState(false);
  const isCurrent = month.slice(0, 7) === todayDate.slice(0, 7);
  const { end: monthEnd } = monthRange(month);
  // The current month runs up to today; a past one is shown whole.
  const upTo = isCurrent ? todayDate : monthEnd;
  const { data } = useLiveQuery(monthExpensesQuery(db, month), [month.slice(0, 7)]);
  const rows: MonthExpense[] = data;
  // The month before up to the same day, so the comparison is fair early in the month too.
  const lastMonthDay = sameDayLastMonth(upTo);
  const { data: lastData } = useLiveQuery(monthExpensesQuery(db, lastMonthDay), [
    lastMonthDay.slice(0, 7),
  ]);
  const lastRows: MonthExpense[] = lastData;
  const { data: incomeRows } = useLiveQuery(monthIncomeQuery(db, month), [month.slice(0, 7)]);
  const { data: categories } = useLiveQuery(categoriesQuery(db));
  const { data: firstExpense } = useLiveQuery(firstExpenseDateQuery(db));
  const firstYear = Number((firstExpense[0]?.date ?? todayDate).slice(0, 4));
  const icons = useMemo(
    () =>
      new Map<string, Category['icon']>([
        ...categories.map((c) => [c.id, c.icon] as const),
        [UNRECORDED_ID, 'scale-balance'],
      ]),
    [categories],
  );
  const baseCurrency = useSettings((s) => s.baseCurrency);
  const rates = useRates((s) => s.cache);
  const countDecreases = useSettings((s) => s.countDecreases);
  const { data: decreases } = useLiveQuery(monthDecreasesQuery(db, month), [month.slice(0, 7)]);
  const { data: lastDecreases } = useLiveQuery(monthDecreasesQuery(db, lastMonthDay), [
    lastMonthDay.slice(0, 7),
  ]);
  const uncategorized = t('home.uncategorized');

  const { total, shares, sections, delta } = useMemo(() => {
    // «Сверки как траты»: money that left a wallet by a reconciliation counts as spent, under
    // its own «Без записи» share. It never shows in the list of expenses: there is none.
    const asSpending = (list: typeof decreases): MonthExpense[] =>
      countDecreases
        ? list.map((d) => ({
            id: d.id,
            amountMinor: -d.amountMinor,
            date: d.date,
            note: null,
            currency: d.currency,
            walletName: '',
            paidAmountMinor: null,
            paidCurrency: null,
            categoryId: UNRECORDED_ID,
            categoryName: uncategorized,
            categoryIcon: 'scale-balance',
            categoryColor: 'gray',
            categoryIsFallback: false,
          }))
        : [];
    const spending = [...rows, ...asSpending(decreases)];
    const spent = monthSpent(spending, baseCurrency, rates);
    const lastSpent = monthSpent(
      [...lastRows, ...asSpending(lastDecreases)].filter((r) => r.date <= lastMonthDay),
      baseCurrency,
      rates,
    );
    return {
      total: spent,
      shares: categoryShares(spending, baseCurrency, rates),
      sections: groupByDay(rows, todayDate),
      // Nothing spent yet: «на 100 % меньше» says nothing useful, so no comparison.
      delta: spent.totalMinor > 0 ? monthDelta(spent.totalMinor, lastSpent.totalMinor) : null,
    };
  }, [
    rows,
    lastRows,
    decreases,
    lastDecreases,
    countDecreases,
    uncategorized,
    baseCurrency,
    rates,
    todayDate,
    lastMonthDay,
  ]);

  const { data: increases } = useLiveQuery(monthIncreasesQuery(db, month), [month.slice(0, 7)]);
  // «Учитывать сверки»: a balance that went up at a reconciliation counts as money that came in.
  const income = useMemo(
    () =>
      sumInBase(countDecreases ? [...incomeRows, ...increases] : incomeRows, baseCurrency, rates),
    [incomeRows, increases, countDecreases, baseCurrency, rates],
  );
  const incomeText = `+${formatMoney(income.totalMinor, baseCurrency)}`;

  const lastMonth = monthPrepositional(lastMonthDay);
  const deltaLabel =
    delta === null
      ? null
      : delta === 0
        ? t('home.deltaSame', { month: lastMonth })
        : t(delta < 0 ? 'home.deltaLess' : 'home.deltaMore', {
            value: Math.abs(delta),
            month: lastMonth,
          });

  const addExpense = useCallback(() => router.push('/expense/new'), []);
  const openExpense = useCallback((id: string) => router.push(`/expense/${id}`), []);

  const dayTitle = (label: DayLabel) => {
    if (label.kind === 'today') return t('date.today');
    if (label.kind === 'yesterday') return t('date.yesterday');
    return formatDayMonth(label.date);
  };

  const header = (
    <View style={styles.header}>
      <TabHeader
        title={monthTitle(month, todayDate)}
        onTitlePress={() => setPickerOpen(true)}
        titleHint={t('home.monthPickerHint')}
      />
      <TotalCard
        label={t('home.spentIn', { month: monthPrepositional(month) })}
        amountMinor={total.totalMinor}
        currency={baseCurrency}
        approx={total.approx}
        partial={total.partial}
        badge={
          delta !== null && deltaLabel ? <DeltaChip change={delta} label={deltaLabel} /> : null
        }
      >
        {income.totalMinor > 0 ? (
          <View style={styles.income}>
            <AppText variant="footnote" tone="onInkMuted">
              {t('income.cameIn')}
            </AppText>
            <AppText variant="body" weight="semibold" style={styles.incomeValue}>
              {income.approx ? t('common.approx', { value: incomeText }) : incomeText}
            </AppText>
          </View>
        ) : null}
      </TotalCard>
      <TopCategories shares={shares} icons={icons} base={baseCurrency} />
      {/* RuStore only, and not on an empty month (design/screens/ads.png, option Б). */}
      {shares.length > 0 && <AdBanner />}
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <SectionList<MonthExpense, DaySection>
        sections={sections}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={header}
        ListEmptyComponent={
          // Reconciliations alone fill the card above; no need to invite a first expense then.
          total.totalMinor > 0 ? undefined : (
            <EmptyState
              icon="receipt-text-outline"
              title={t('home.emptyTitle')}
              body={t('home.emptyBody')}
              action={{ label: t('expense.add'), onPress: addExpense }}
            />
          )
        }
        renderSectionHeader={({ section }) => {
          const spent = monthSpent(section.data, baseCurrency, rates);
          const sum = `−${formatMoney(spent.totalMinor, baseCurrency)}`;
          return (
            <View style={styles.day}>
              <AppText variant="footnote" tone="secondary" weight="semibold">
                {dayTitle(section.label)}
              </AppText>
              <AppText variant="footnote" tone="secondary">
                {spent.approx ? t('common.approx', { value: sum }) : sum}
              </AppText>
            </View>
          );
        }}
        renderItem={({ item }) => <ExpenseRow expense={item} onPress={openExpense} />}
        ItemSeparatorComponent={RowGap}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      />
      <MonthPicker
        key={pickerOpen ? `open-${month}` : 'closed'}
        visible={pickerOpen}
        title={t('home.monthPicker')}
        value={month}
        today={todayDate}
        firstYear={firstYear}
        onChange={(m) => {
          // The current month shows up to today; a past one is picked by its first day.
          setMonth(m.slice(0, 7) === todayDate.slice(0, 7) ? todayDate : m);
          setPickerOpen(false);
        }}
        onClose={() => setPickerOpen(false)}
      />
      {/* Asked once there is spending: the user has seen what the app does. */}
      {IS_RUSTORE && shares.length > 0 && !pickerOpen && <StatsChoiceSheet />}
      {HAS_ADS && shares.length > 0 && !pickerOpen && <AdChoiceSheet />}
    </SafeAreaView>
  );
}

/** 8 between expense rows, as in the mockup. */
function RowGap() {
  const styles = useStyles();
  return <View style={styles.rowGap} />;
}

const useStyles = makeStyles((t) => ({
  safe: { flex: 1, backgroundColor: t.colors.background },
  content: {
    flexGrow: 1,
    paddingHorizontal: t.spacing.lg + t.spacing.xs,
    paddingBottom: t.spacing.xl,
  },
  header: { gap: t.spacing.xl },
  // Day header and rows from «Expenses» in kanga-redesign.pen.
  day: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 20,
    paddingBottom: t.spacing.md,
  },
  rowGap: { height: t.spacing.sm },
  // «Пришло за месяц» under a line, like «Мои долги» on Debts.
  income: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: t.spacing.md,
    borderTopWidth: 1,
    borderTopColor: t.colors.inkRaised,
  },
  incomeValue: { color: t.colors.onInkSuccess },
}));
