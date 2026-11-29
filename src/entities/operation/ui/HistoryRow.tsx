import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { makeStyles, useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui/AppText';
import { Icon, type IconName } from '@/shared/ui/Icon';
import { Money } from '@/shared/ui/Money';

import type { WalletHistoryRow } from '../queries';
import { PressableSurface } from '@/shared/ui/PressableSurface';

interface HistoryRowProps {
  row: WalletHistoryRow;
  /** Rows of one day share a white card; the first and last round its corners. */
  isFirst: boolean;
  isLast: boolean;
  onPress: (row: WalletHistoryRow) => void;
}

interface RowLook {
  icon: IconName;
  /** Solid tile colour, like wallet tiles; the icon on it is white. */
  tint: string;
  onTint: string;
  title: string;
  subtitle: string | null;
  sign?: '+' | '−';
}

/**
 * One operation in a wallet's history, drawn like an expense row on Home: a tile, a title, and
 * one amount in the wallet's currency. Money coming in gets «+», so spending stays unsigned as
 * everywhere else in the app.
 */
export const HistoryRow = memo(function HistoryRow({
  row,
  isFirst,
  isLast,
  onPress,
}: HistoryRowProps) {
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
          tint: tokens.solid,
          onTint: theme.colors.onAccent,
          title: row.note ?? category,
          subtitle: row.note ? category : null,
        };
      }
      case 'topup':
        return {
          icon: 'plus',
          tint: theme.colors.accent,
          onTint: theme.colors.onAccent,
          title: t('wallet.topupRow'),
          subtitle: null,
          sign: '+',
        };
      case 'adjustment':
        return {
          icon: 'pencil-outline',
          tint: gray.solid,
          onTint: theme.colors.onAccent,
          title: t('wallet.adjustmentRow'),
          subtitle: null,
          sign: row.amountMinor > 0 ? '+' : '−',
        };
      case 'transfer_out':
      case 'transfer_in':
        return {
          icon: 'swap-horizontal',
          tint: gray.solid,
          onTint: theme.colors.onAccent,
          title: row.peerWalletName ?? '',
          subtitle: t(
            row.kind === 'transfer_out' ? 'wallet.transferOutRow' : 'wallet.transferInRow',
          ),
          sign: row.kind === 'transfer_in' ? '+' : undefined,
        };
    }
  })();

  return (
    <PressableSurface
      onPress={() => onPress(row)}
      accessibilityRole="button"
      style={[styles.row, isFirst && styles.first, isLast && styles.last]}
    >
      <View style={[styles.tile, { backgroundColor: look.tint }]}>
        <Icon name={look.icon} size={20} color={look.onTint} />
      </View>
      <View style={styles.text}>
        <AppText variant="body" weight="medium" numberOfLines={1}>
          {look.title}
        </AppText>
        {look.subtitle ? (
          <AppText variant="footnote" tone="muted" numberOfLines={1}>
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
  tile: {
    width: 40,
    height: 40,
    borderRadius: t.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, minWidth: 0, gap: 2 },
}));
