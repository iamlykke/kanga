import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, View } from 'react-native';

import type { CurrencyCode } from '@/shared/lib/currency';
import { formatMoney, formatMoneyHero } from '@/shared/lib/money';
import { makeStyles } from '@/shared/theme';

import { AppText } from './AppText';
import { useCountUp } from './useCountUp';

interface TotalCardProps {
  /** «Потрачено в ноябре», «Всего денег». */
  label: string;
  amountMinor: number;
  currency: CurrencyCode;
  /** The total includes converted amounts, so it is prefixed with «≈». */
  approx?: boolean;
  /** Some currencies had no rate and were left out. */
  partial?: boolean;
  /** Right under the number, as part of it: e.g. the comparison with last month. */
  badge?: ReactNode;
  /** Separate blocks under the number: a chart, actions. */
  children?: ReactNode;
}

/**
 * The one dark card on a screen, holding exactly one number. The cents and a trailing currency
 * are set smaller and muted, so the whole part reads first.
 */
export function TotalCard({
  label,
  amountMinor,
  currency,
  approx = false,
  partial = false,
  badge,
  children,
}: TotalCardProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const full = formatMoney(amountMinor, currency);
  const shown = approx ? t('common.approx', { value: full }) : full;
  // Screen readers get the real total; only the drawn number rolls.
  const rolling = useCountUp(amountMinor);
  const { main, tail } = formatMoneyHero(rolling, currency);

  return (
    <View style={styles.card}>
      <View style={styles.top} accessible accessibilityLabel={`${label}: ${shown}`}>
        <AppText variant="footnote" tone="onInkMuted">
          {label}
        </AppText>
        <AppText
          variant="display"
          tone="onInk"
          adjustsFontSizeToFit
          numberOfLines={1}
          style={styles.amount}
        >
          {approx ? '≈ ' : ''}
          {main}
          <AppText variant="title" tone="onInkMuted" style={styles.tail}>
            {tail}
          </AppText>
        </AppText>
        {partial && (
          <AppText variant="caption" tone="onInkMuted">
            {t('common.withoutOtherCurrencies')}
          </AppText>
        )}
        {badge}
      </View>
      {children}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  // Spacing from the «Spend Hero» frame in kanga-redesign.pen: 22 / 22 / 18, blocks 18 apart.
  card: {
    backgroundColor: t.colors.ink,
    borderRadius: t.radius.xl,
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 18,
    gap: 18,
  },
  top: { gap: 6 },
  // iOS sets the digits high in their line box and keeps room for descenders digits don't have.
  // Measured against the mockup at 3×: with a line box of 1.2× (so iOS doesn't clip the digits),
  // 4 less above and 8 less under give the 13 / 14 of «Spend Hero». Android lays text out differently and isn't adjusted blind.
  amount: Platform.select({ ios: { marginTop: -4, marginBottom: -8 }, default: {} }),
  // Same line box as the amount, or the smaller run would add its own spacing under the row.
  tail: { fontSize: 24, lineHeight: 62, letterSpacing: 0 },
}));
