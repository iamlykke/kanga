import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { CategoryShare } from '@/entities/operation/aggregate';
import { makeStyles, useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui/AppText';

interface CategoryBarProps {
  shares: readonly CategoryShare[];
}

/**
 * Where the month's money went: one stacked bar and a two-column legend. The only place on Home
 * with several hues, and each hue is a category, the same one as on its icon tile.
 */
export function CategoryBar({ shares }: CategoryBarProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();
  if (shares.length === 0) return null;

  const items = shares.map((share) => ({
    key: share.category?.categoryId ?? 'other',
    name: share.category?.categoryName ?? t('categories.starter.other'),
    color: theme.colors.user[share.category?.categoryColor ?? 'gray'].solid,
    amountMinor: share.amountMinor,
    // A real but tiny share rounds to 0 %; «<1 %» keeps it from reading as nothing.
    percent:
      share.percent === 0 ? t('home.lessThanPercent') : t('home.percent', { value: share.percent }),
  }));

  return (
    <View
      style={styles.card}
      accessible
      accessibilityLabel={items.map((i) => `${i.name} ${i.percent}`).join(', ')}
    >
      <View style={styles.bar}>
        {items.map((item) => (
          <View
            key={item.key}
            // flexGrow by amount keeps the widths exact; the 2 px gaps come out of every segment.
            style={[styles.segment, { flexGrow: item.amountMinor, backgroundColor: item.color }]}
          />
        ))}
      </View>
      <View style={styles.legend}>
        {items.map((item, index) => (
          <View
            key={item.key}
            // The gap between the columns is split, so both reach the bar's edges.
            style={[styles.legendItem, index % 2 === 0 ? styles.leftColumn : styles.rightColumn]}
          >
            <View style={[styles.dot, { backgroundColor: item.color }]} />
            <AppText variant="footnote" tone="secondary" numberOfLines={1} style={styles.name}>
              {item.name}
            </AppText>
            <AppText variant="footnote" weight="medium" style={styles.percent}>
              {item.percent}
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  card: {
    backgroundColor: t.colors.surface,
    borderRadius: t.radius.lg,
    padding: t.spacing.lg,
    gap: t.spacing.lg,
  },
  bar: { flexDirection: 'row', height: 12, gap: 2, borderRadius: 6, overflow: 'hidden' },
  segment: { flexBasis: 0, minWidth: 4 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', rowGap: t.spacing.sm },
  legendItem: {
    width: '50%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.spacing.sm,
  },
  leftColumn: { paddingRight: t.spacing.md },
  rightColumn: { paddingLeft: t.spacing.md },
  dot: { width: 8, height: 8, borderRadius: 4 },
  name: { flex: 1, minWidth: 0 },
  percent: { fontVariant: ['tabular-nums'] },
}));
