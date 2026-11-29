import { memo } from 'react';
import { Pressable, View } from 'react-native';

import { formatMoney } from '@/shared/lib/money';
import { makeStyles, useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui/AppText';
import { Icon } from '@/shared/ui/Icon';
import { Money } from '@/shared/ui/Money';

import type { MonthExpense } from '../aggregate';

interface ExpenseRowProps {
  expense: MonthExpense;
  /** Rows of one day share a white card; the first and last round its corners. */
  isFirst: boolean;
  isLast: boolean;
  onPress: (id: string) => void;
}

/**
 * One expense: category tile, the note (or the category when there is no note), and one amount
 * in its own currency. No conversions per row (CONCEPT.md, Принципы).
 */
export const ExpenseRow = memo(function ExpenseRow({
  expense,
  isFirst,
  isLast,
  onPress,
}: ExpenseRowProps) {
  const theme = useTheme();
  const styles = useStyles();
  const tokens = theme.colors.user[expense.categoryColor];
  const title = expense.note ?? expense.categoryName;
  const amount = formatMoney(expense.amountMinor, expense.currency);

  return (
    <Pressable
      onPress={() => onPress(expense.id)}
      accessibilityRole="button"
      accessibilityLabel={
        expense.note ? `${expense.note}, ${expense.categoryName}, ${amount}` : `${title}, ${amount}`
      }
      style={({ pressed }) => [
        styles.row,
        isFirst && styles.first,
        isLast && styles.last,
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.tile, { backgroundColor: tokens.tint }]}>
        <Icon name={expense.categoryIcon} size={20} color={tokens.onTint} />
      </View>
      <View style={styles.text}>
        <AppText variant="body" weight="medium" numberOfLines={1}>
          {title}
        </AppText>
        {expense.note ? (
          <AppText variant="footnote" tone="muted" numberOfLines={1}>
            {expense.categoryName}
          </AppText>
        ) : null}
      </View>
      <Money amountMinor={expense.amountMinor} currency={expense.currency} size="body" />
    </Pressable>
  );
});

const useStyles = makeStyles((t) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.spacing.md,
    minHeight: 64,
    paddingHorizontal: t.spacing.lg,
    paddingVertical: t.spacing.md,
    backgroundColor: t.colors.surface,
  },
  first: { borderTopLeftRadius: t.radius.lg, borderTopRightRadius: t.radius.lg },
  last: { borderBottomLeftRadius: t.radius.lg, borderBottomRightRadius: t.radius.lg },
  pressed: { backgroundColor: t.colors.surfacePressed },
  tile: {
    width: 40,
    height: 40,
    borderRadius: t.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, minWidth: 0, gap: 2 },
}));
