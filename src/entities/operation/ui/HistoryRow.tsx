import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { makeStyles, useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui/AppText';
import { Icon, type IconName } from '@/shared/ui/Icon';
import { Money } from '@/shared/ui/Money';

import { incomeIcon } from '../income';
import type { WalletHistoryRow } from '../queries';
import { PressableSurface } from '@/shared/ui/PressableSurface';

interface HistoryRowProps {
  row: WalletHistoryRow;
  onPress: (row: WalletHistoryRow) => void;
}

interface RowLook {
  icon: IconName;
  /** Pale tile colour and its icon colour, like expense rows on Home. */
  tint: string;
  onTint: string;
  title: string;
  subtitle: string | null;
  sign?: '+' | '−';
}

/**
 * One operation in a wallet's history, drawn like an expense row on Home: a pale tile, a title,
 * and one amount in the wallet's currency with «−» for money going out and «+» for money coming
 * in.
 */
export const HistoryRow = memo(function HistoryRow({ row, onPress }: HistoryRowProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();
  const gray = theme.colors.user.gray;

  const look = ((): RowLook => {
    switch (row.kind) {
      case 'expense': {
        const tokens = theme.colors.user[row.categoryColor ?? 'gray'];
        const category = row.categoryName ?? '';
        return {
          icon: row.categoryIcon ?? 'tag-outline',
          tint: tokens.tint,
          onTint: tokens.onTint,
          title: row.note ?? category,
          subtitle: row.note ? category : null,
          sign: '−',
        };
      }
      case 'topup':
        // Income is named by its source: «Зарплата +120 000».
        return {
          icon: row.incomeSource ? incomeIcon(row.incomeSource) : 'plus',
          tint: row.incomeSource ? theme.colors.successTint : theme.colors.accentTint,
          onTint: row.incomeSource ? theme.colors.success : theme.colors.accent,
          title: row.incomeSource ? t(`income.sources.${row.incomeSource}`) : t('wallet.topupRow'),
          subtitle: null,
          sign: '+',
        };
      case 'adjustment':
        return {
          icon: 'pencil-outline',
          tint: gray.tint,
          onTint: gray.onTint,
          title: t('wallet.adjustmentRow'),
          subtitle: null,
          sign: row.amountMinor > 0 ? '+' : '−',
        };
      case 'transfer_out':
      case 'transfer_in':
        return {
          icon: 'swap-horizontal',
          tint: gray.tint,
          onTint: gray.onTint,
          title: row.peerWalletName ?? '',
          subtitle: t(
            row.kind === 'transfer_out' ? 'wallet.transferOutRow' : 'wallet.transferInRow',
          ),
          sign: row.kind === 'transfer_in' ? '+' : '−',
        };
    }
  })();

  return (
    <PressableSurface
      onPress={() => onPress(row)}
      accessibilityRole="button"
      tone="screen"
      style={styles.row}
    >
      <View style={[styles.tile, { backgroundColor: look.tint }]}>
        <Icon name={look.icon} size={20} color={look.onTint} />
      </View>
      <View style={styles.text}>
        <AppText variant="bodyLarge" weight="medium" numberOfLines={1}>
          {look.title}
        </AppText>
        {look.subtitle ? (
          <AppText variant="footnote" tone="secondary" numberOfLines={1}>
            {look.subtitle}
          </AppText>
        ) : null}
      </View>
      <Money
        amountMinor={Math.abs(row.amountMinor)}
        currency={row.currency}
        size="body"
        sign={look.sign}
      />
    </PressableSurface>
  );
});

// Same sizes as ExpenseRow (kanga-redesign.pen, «Expenses»).
const useStyles = makeStyles((t) => ({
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
