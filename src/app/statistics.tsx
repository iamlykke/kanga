import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { categoryShares, type MonthExpense } from '@/entities/operation/aggregate';
import { rangeExpensesQuery } from '@/entities/operation/queries';
import { usePro } from '@/entities/pro/usePro';
import { useRates } from '@/entities/rates/store';
import { useSettings } from '@/entities/settings/store';
import {
  flowByMonth,
  netWorthSeries,
  periodAverages,
  periodMonths,
} from '@/entities/stats/compute';
import { periodBalanceOperationsQuery } from '@/entities/stats/queries';
import { Donut, LineChart, PairBars } from '@/entities/stats/ui/charts';
import { balancesByWallet } from '@/entities/wallet/balance';
import { walletsQuery, walletTotalsBeforeQuery } from '@/entities/wallet/queries';
import { AdBanner } from '@/entities/ads/ui/AdBanner';
import { db } from '@/shared/db/client';
import { i18n } from '@/shared/i18n';
import { today, type IsoDate } from '@/shared/lib/dates';
import { formatMoney } from '@/shared/lib/money';
import { makeStyles, PRESSED_LIFT, useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui/AppText';
import { DeltaChip } from '@/shared/ui/DeltaChip';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Icon } from '@/shared/ui/Icon';
import { Screen } from '@/shared/ui/Screen';
import { Segmented } from '@/shared/ui/Segmented';
import { TotalCard } from '@/shared/ui/TotalCard';

type Period = '3' | '6' | '12';
const PERIODS: readonly Period[] = ['3', '6', '12'];
const UNRECORDED_ID = '__unrecorded';

/** «Янв», «Фев»: a short month label for chart axes. */
function shortMonth(month: IsoDate): string {
  const name = i18n.t(`months.nominative.${String(Number(month.slice(5, 7)) - 1) as '0'}`);
  return name.slice(0, 3).toLocaleLowerCase();
}

/**
 * «Статистика» (spec 002): total money over months, money in and out per month, where it went,
 * and averages. Everything is derived from operations; nothing new is stored.
 */
export default function StatisticsScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();
  const pro = usePro();
  // Free statistics cover 3 months; «Полгода» and «Год» come with Pro.
  const [chosen, setPeriod] = useState<Period>(pro ? '6' : '3');
  const period: Period = pro ? chosen : '3';
  const todayDate = today();
  const base = useSettings((s) => s.baseCurrency);
  const rates = useRates((s) => s.cache);
  const countRecon = useSettings((s) => s.countDecreases);

  const count = Number(period);
  // One extra month in front: the line starts where the period starts, not after its first month.
  const allMonths = periodMonths(todayDate, count + 1);
  const months = allMonths.slice(1);
  const start = months[0] ?? todayDate;
  const first = allMonths[0] ?? todayDate;

  const { data: wallets } = useLiveQuery(walletsQuery(db));
  // Only the period's operations; everything before it arrives summed per wallet.
  const { data: ops } = useLiveQuery(periodBalanceOperationsQuery(db, first), [first]);
  const { data: before } = useLiveQuery(walletTotalsBeforeQuery(db, first), [first]);
  const { data: expenses } = useLiveQuery(rangeExpensesQuery(db, start, todayDate), [start]);

  const stats = useMemo(() => {
    const opening = balancesByWallet(
      wallets.map((w) => ({ id: w.id, initialMinor: 0 })),
      before,
    );
    const worth = netWorthSeries(wallets, ops, allMonths, todayDate, base, rates, opening);
    const flow = flowByMonth(ops, months, base, rates, countRecon);
    const income = flow.reduce((s, m) => s + m.income.totalMinor, 0);
    const spent = flow.reduce((s, m) => s + m.spent.totalMinor, 0);
    // «Без записи»: money that left by reconciliations, as its own share when they count.
    const unrecorded: MonthExpense[] = countRecon
      ? ops
          .filter((o) => o.kind === 'adjustment' && o.amountMinor < 0 && o.date >= start)
          .map((o, i) => ({
            id: `adj${i}`,
            amountMinor: -o.amountMinor,
            date: o.date,
            note: null,
            currency: o.currency,
            walletName: '',
            paidAmountMinor: null,
            paidCurrency: null,
            categoryId: UNRECORDED_ID,
            categoryName: t('home.uncategorized'),
            categoryIcon: 'scale-balance',
            categoryColor: 'gray',
            categoryIsFallback: false,
          }))
      : [];
    const shares = categoryShares([...expenses, ...unrecorded], base, rates);
    const averages = periodAverages(
      flow.map((m) => m.spent.totalMinor),
      months,
      todayDate,
    );
    return { worth, flow, income, spent, shares, averages };
    // allMonths and months derive from period and today.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wallets, ops, before, expenses, period, todayDate, base, rates, countRecon, t]);

  const { worth, flow, income, spent, shares, averages } = stats;
  const now = worth.at(-1)?.totalMinor ?? 0;
  const change = now - (worth[0]?.totalMinor ?? 0);
  const money = (v: number, sign = false) =>
    `${sign && v > 0 ? '+' : v < 0 ? '−' : ''}${formatMoney(Math.abs(v), base)}`;
  const shareTotal = shares.reduce((s, x) => s + x.amountMinor, 0);
  const empty = wallets.length === 0 && ops.length === 0 && before.length === 0;

  return (
    <Screen edges={['top', 'bottom']} gap={24}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          hitSlop={4}
          style={({ pressed }) => [styles.back, pressed && PRESSED_LIFT]}
        >
          <Icon name="chevron-left" size={24} color={theme.colors.textPrimary} />
        </Pressable>
        <AppText variant="screenTitle" accessibilityRole="header">
          {t('stats.title')}
        </AppText>
      </View>

      {empty ? (
        <EmptyState icon="chart-line" title={t('stats.emptyTitle')} body={t('stats.emptyBody')} />
      ) : (
        <>
          <Segmented
            options={PERIODS.map((p) => ({
              value: p,
              label: t(`stats.periods.${p}`),
              locked: !pro && p !== '3',
            }))}
            lockedHint={t('pro.locked')}
            value={period}
            onChange={(p) => (pro || p === '3' ? setPeriod(p) : router.push('/pro'))}
          />

          <TotalCard
            label={t('stats.money')}
            amountMinor={now}
            currency={base}
            approx={worth.at(-1)?.approx}
            badge={
              change !== 0 ? (
                <DeltaChip
                  change={change}
                  goodWhen="up"
                  arrow={false}
                  label={t('stats.change', {
                    amount: money(change, true),
                    period: t(`stats.periodWord.${period}`),
                  })}
                />
              ) : null
            }
          >
            <View
              accessible
              accessibilityLabel={t('stats.chartA11y', {
                values: worth
                  .slice(1)
                  .map((w, i) => `${shortMonth(months[i] ?? start)} ${money(w.totalMinor)}`)
                  .join(', '),
              })}
            >
              {/* One point per month of the period; the month before only anchors the change. */}
              <LineChart
                values={worth.slice(1).map((w) => w.totalMinor)}
                labels={months.map(shortMonth)}
              />
            </View>
          </TotalCard>

          <View style={styles.card}>
            <AppText variant="bodyLarge" weight="semibold" style={styles.cardTitle}>
              {t('stats.byMonth')}
            </AppText>
            <PairBars
              pairs={flow.map((m) => ({ income: m.income.totalMinor, spent: m.spent.totalMinor }))}
              labels={months.map(shortMonth)}
            />
            <View style={styles.totals}>
              <Total
                label={t('stats.cameIn')}
                value={money(income, true)}
                dot={theme.colors.success}
                good
              />
              <Total label={t('stats.wentOut')} value={money(-spent)} dot={theme.colors.accent} />
              <Total
                label={t('stats.saved')}
                value={money(income - spent, true)}
                good={income - spent >= 0}
                bad={income - spent < 0}
              />
            </View>
          </View>

          {shares.length > 0 && (
            <View style={styles.card}>
              <AppText variant="bodyLarge" weight="semibold" style={styles.cardTitle}>
                {t('stats.where')}
              </AppText>
              <View style={styles.donutRow}>
                <Donut
                  slices={shares.map((s) => ({
                    value: s.amountMinor,
                    color: theme.colors.user[s.category?.categoryColor ?? 'gray'].solid,
                  }))}
                >
                  <AppText variant="body" weight="bold" numberOfLines={1} adjustsFontSizeToFit>
                    {formatMoney(shareTotal, base).replace(/\s?\S+$/, '')}
                  </AppText>
                  <AppText variant="caption" tone="secondary">
                    {base}
                  </AppText>
                </Donut>
                <View style={styles.legend}>
                  {shares.map((s) => (
                    <View key={s.category?.categoryId ?? 'other'} style={styles.legendRow}>
                      <View
                        style={[
                          styles.dot,
                          {
                            backgroundColor:
                              theme.colors.user[s.category?.categoryColor ?? 'gray'].solid,
                          },
                        ]}
                      />
                      <AppText variant="footnote" numberOfLines={1} style={styles.legendName}>
                        {s.category?.categoryName ?? t('categories.starter.other')}
                      </AppText>
                      <AppText variant="footnote" weight="semibold">
                        {s.percent === 0
                          ? t('home.lessThanPercent')
                          : t('home.percent', { value: s.percent })}
                      </AppText>
                    </View>
                  ))}
                </View>
              </View>
            </View>
          )}

          <View style={styles.averages}>
            <View style={styles.tile}>
              <AppText variant="caption" tone="secondary">
                {t('stats.perMonth')}
              </AppText>
              <AppText variant="bodyLarge" weight="bold">
                {money(averages.perMonth)}
              </AppText>
            </View>
            <View style={styles.tile}>
              <AppText variant="caption" tone="secondary">
                {t('stats.perDay')}
              </AppText>
              <AppText variant="bodyLarge" weight="bold">
                {money(averages.perDay)}
              </AppText>
            </View>
          </View>

          {/* RuStore only (design/screens/ads.png). */}
          <AdBanner />
        </>
      )}
    </Screen>
  );
}

function Total({
  label,
  value,
  dot,
  good = false,
  bad = false,
}: {
  label: string;
  value: string;
  dot?: string;
  good?: boolean;
  bad?: boolean;
}) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.total}>
      <View style={styles.totalLabel}>
        {dot && <View style={[styles.dot, { backgroundColor: dot }]} />}
        <AppText variant="body" tone="secondary">
          {label}
        </AppText>
      </View>
      <AppText
        variant="bodyLarge"
        weight="bold"
        numberOfLines={1}
        style={{
          color: good ? theme.colors.success : bad ? theme.colors.danger : theme.colors.textPrimary,
        }}
      >
        {value}
      </AppText>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.spacing.md,
    paddingTop: t.spacing.xs,
  },
  back: {
    width: t.hitTarget,
    height: t.hitTarget,
    borderRadius: t.hitTarget / 2,
    backgroundColor: t.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: t.colors.surface,
    borderRadius: t.radius.lg,
    padding: 18,
    gap: 14,
  },
  cardTitle: { fontSize: 17 },
  // One row per total: label on the left, amount on the right — three amounts don't fit side by side.
  totals: {
    gap: t.spacing.sm,
    paddingTop: t.spacing.md,
    borderTopWidth: 1,
    borderTopColor: t.colors.border,
  },
  total: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  totalLabel: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  // The legend starts at the top of the ring, so a single category doesn't float in the middle.
  donutRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 18 },
  legend: { flex: 1, gap: t.spacing.sm, paddingTop: t.spacing.xs },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm },
  legendName: { flex: 1 },
  averages: { flexDirection: 'row', gap: 10 },
  tile: {
    flex: 1,
    backgroundColor: t.colors.surface,
    borderRadius: 20,
    padding: 14,
    gap: 4,
  },
}));
