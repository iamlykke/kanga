import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { formatMoney } from '@/shared/lib/money';
import { makeStyles, useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui/AppText';
import { Card } from '@/shared/ui/Card';
import { Icon } from '@/shared/ui/Icon';
import { Money } from '@/shared/ui/Money';

import type { WalletWithBalance } from '../useWallets';

interface WalletCardProps {
  wallet: WalletWithBalance;
  onPress: (id: string) => void;
}

/** White card; the wallet's color lives only on the icon tile (CONCEPT.md, Кошельки). */
export const WalletCard = memo(function WalletCard({ wallet, onPress }: WalletCardProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();
  // Quick pick is on for almost every wallet, so only the exception gets a line.
  const hiddenNote = wallet.quickPick ? null : t('wallet.quickPickOff');

  return (
    <Card
      onPress={() => onPress(wallet.id)}
      accessibilityLabel={[
        wallet.name,
        formatMoney(wallet.balanceMinor, wallet.currency),
        hiddenNote,
      ]
        .filter(Boolean)
        .join(', ')}
    >
      <View style={styles.row}>
        <View style={[styles.tile, { backgroundColor: theme.colors.user[wallet.color].solid }]}>
          <Icon name="wallet-outline" color={theme.colors.onAccent} />
        </View>
        <View style={styles.text}>
          <AppText variant="bodyLarge" weight="medium" numberOfLines={1}>
            {wallet.name}
          </AppText>
          {hiddenNote ? (
            <AppText variant="footnote" tone="muted" numberOfLines={1}>
              {hiddenNote}
            </AppText>
          ) : null}
        </View>
        <Money amountMinor={wallet.balanceMinor} currency={wallet.currency} />
      </View>
    </Card>
  );
});

const useStyles = makeStyles((t) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md },
  tile: {
    width: 40,
    height: 40,
    borderRadius: t.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, minWidth: 0, gap: 2 },
}));
