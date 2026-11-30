import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import type { CategoryShare } from '@/entities/operation/aggregate';
import type { Category } from '@/shared/db/schema';
import type { CurrencyCode } from '@/shared/lib/currency';
import { formatMoney } from '@/shared/lib/money';
import { makeStyles, useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui/AppText';
import { BottomSheet } from '@/shared/ui/BottomSheet';
import { Icon, type IconName } from '@/shared/ui/Icon';

import { CategoryBar } from './CategoryBar';

interface TopCategoriesProps {
  shares: readonly CategoryShare[];
  /** Icons by category id; shares carry only the name and colour. */
  icons: ReadonlyMap<string, Category['icon']>;
  base: CurrencyCode;
}

const SHOWN = 3;

/**
 * «Куда ушли деньги»: the three biggest categories as rows of one card, the full breakdown
 * under «Все».
 */
export function TopCategories({ shares, icons, base }: TopCategoriesProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();
  const [allOpen, setAllOpen] = useState(false);
  if (shares.length === 0) return null;

  const percent = (share: CategoryShare) =>
    share.percent === 0 ? t('home.lessThanPercent') : t('home.percent', { value: share.percent });

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <AppText variant="bodyLarge" weight="semibold" style={styles.title}>
          {t('home.whereTitle')}
        </AppText>
        <Pressable
          onPress={() => setAllOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={t('home.whereAllTitle')}
          hitSlop={12}
        >
          <AppText variant="body" weight="medium" tone="accent">
            {t('home.whereAll')}
          </AppText>
        </Pressable>
      </View>
      {/* One card, a row per category; the share sits in a pill of the category's colour. */}
      <View style={styles.card}>
        {shares.slice(0, SHOWN).map((share, index) => {
          const color = theme.colors.user[share.category?.categoryColor ?? 'gray'];
          const name = share.category?.categoryName ?? t('categories.starter.other');
          const icon: IconName =
            (share.category && icons.get(share.category.categoryId)) ?? 'dots-horizontal';
          const sum = formatMoney(share.amountMinor, base);
          const last = index === Math.min(SHOWN, shares.length) - 1;
          return (
            <View
              key={share.category?.categoryId ?? 'other'}
              style={[styles.row, !last && styles.divider]}
              accessible
              accessibilityLabel={`${name}, ${percent(share)}, ${sum}`}
            >
              <View style={[styles.badge, { backgroundColor: color.tint }]}>
                <Icon name={icon} size={18} color={color.onTint} />
              </View>
              <View style={styles.rowText}>
                <AppText variant="body" weight="medium" numberOfLines={1}>
                  {name}
                </AppText>
                <AppText variant="caption" tone="secondary" numberOfLines={1}>
                  {sum}
                </AppText>
              </View>
              <View style={[styles.pill, { backgroundColor: color.tint }]}>
                <AppText variant="footnote" weight="bold" style={{ color: color.onTint }}>
                  {percent(share)}
                </AppText>
              </View>
            </View>
          );
        })}
      </View>
      <BottomSheet
        visible={allOpen}
        title={t('home.whereAllTitle')}
        onClose={() => setAllOpen(false)}
      >
        <CategoryBar shares={shares} />
      </BottomSheet>
    </View>
  );
}

// Sizes from «Categories» in kanga-redesign.pen.
const useStyles = makeStyles((t) => ({
  section: { gap: t.spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 17 },
  card: {
    backgroundColor: t.colors.surface,
    borderRadius: t.radius.lg,
    paddingHorizontal: t.spacing.lg,
    paddingVertical: 6,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md, paddingVertical: 10 },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: t.colors.border },
  rowText: { flex: 1, minWidth: 0, gap: 1 },
  pill: { borderRadius: t.radius.pill, paddingVertical: 4, paddingHorizontal: 10 },
  // Round, like the badges in the category chips of the expense form.
  badge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
