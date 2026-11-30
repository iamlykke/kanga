import { memo } from 'react';
import { View } from 'react-native';

import { formatMoney } from '@/shared/lib/money';
import { makeStyles, useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui/AppText';
import { Icon } from '@/shared/ui/Icon';
import { Money } from '@/shared/ui/Money';
import { PressableSurface } from '@/shared/ui/PressableSurface';

import type { MonthExpense } from '../aggregate';

interface ExpenseRowProps {
  expense: MonthExpense;
  onPress: (id: string) => void;
}

/**
 * One expense, straight on the screen without a card (kanga-redesign.pen): a pale category
 * tile, the note (or the category), «Категория · Кошелёк» under it, and the amount in its own
 * currency. No conversions per row (CONCEPT.md, Принципы).
 */
export const ExpenseRow = memo(function ExpenseRow({ expense, onPress }: ExpenseRowProps) {
  const theme = useTheme();
  const styles = useStyles();
  const tokens = theme.colors.user[expense.categoryColor];
  const title = expense.note ?? expense.categoryName;
  const meta = expense.note
    ? `${expense.categoryName} · ${expense.walletName}`
    : expense.walletName;
  // A trip expense shows what the receipt said; the wallet debit is inside the expense.
  const shown =
    expense.paidAmountMinor !== null && expense.paidCurrency !== null
      ? { amountMinor: expense.paidAmountMinor, currency: expense.paidCurrency }
      : { amountMinor: expense.amountMinor, currency: expense.currency };
  const amount = formatMoney(shown.amountMinor, shown.currency);

  return (
    <PressableSurface
      onPress={() => onPress(expense.id)}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${meta}, ${amount}`}
      tone="screen"
      style={styles.row}
    >
      <View style={[styles.tile, { backgroundColor: tokens.tint }]}>
        <Icon name={expense.categoryIcon} size={20} color={tokens.onTint} />
      </View>
      <View style={styles.text}>
        <AppText variant="bodyLarge" weight="medium" numberOfLines={1}>
          {title}
        </AppText>
        <AppText variant="footnote" tone="secondary" numberOfLines={1}>
          {meta}
        </AppText>
      </View>
      <Money amountMinor={shown.amountMinor} currency={shown.currency} size="body" sign="−" />
    </PressableSurface>
  );
});

const useStyles = makeStyles((t) => ({
  // The pressed highlight reaches a little past the content, so it reads as a rounded pill.
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 6,
    paddingHorizontal: t.spacing.sm,
    marginHorizontal: -t.spacing.sm,
    borderRadius: t.radius.md,
  },
  tile: {
    width: 46,
    height: 46,
    borderRadius: t.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, minWidth: 0, gap: 3 },
}));
