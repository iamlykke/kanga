import { View } from 'react-native';

import type { CurrencyCode } from '@/shared/lib/currency';
import { formatMoney } from '@/shared/lib/money';
import { makeStyles, useTheme } from '@/shared/theme';
import type { UserColor } from '@/shared/theme/tokens';
import { AppText } from '@/shared/ui/AppText';
import { Icon } from '@/shared/ui/Icon';

interface WalletPreviewProps {
  name: string;
  currency: CurrencyCode;
  color: UserColor;
  /** The starting balance; left out when editing, where the balance isn't set from the form. */
  balanceMinor?: number;
}

/** Live preview of the wallet's card on Wallets, at the top of a wallet form. */
export function WalletPreview({ name, currency, color, balanceMinor }: WalletPreviewProps) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <View
      style={styles.preview}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={[styles.tile, { backgroundColor: theme.colors.user[color].solid }]}>
        <Icon name="wallet-outline" size={20} color={theme.colors.onAccent} />
      </View>
      <View style={styles.text}>
        <AppText variant="bodyLarge" weight="semibold" numberOfLines={1}>
          {name}
        </AppText>
        <AppText variant="footnote" tone="secondary">
          {currency}
        </AppText>
      </View>
      {balanceMinor !== undefined && (
        <AppText variant="amount" weight="bold">
          {formatMoney(balanceMinor, currency)}
        </AppText>
      )}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: t.spacing.lg,
    borderRadius: t.radius.lg,
    backgroundColor: t.colors.background,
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
