import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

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
  /** Tapping the balance: «Сколько сейчас» for this wallet, without opening it. */
  onReconcile: (id: string) => void;
}

/** White card; the wallet's color lives only on the icon tile (CONCEPT.md, Кошельки). */
export const WalletCard = memo(function WalletCard({
  wallet,
  onPress,
  onReconcile,
}: WalletCardProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();
  // Quick pick is on for almost every wallet, so only the exception gets a line.
  const hiddenNote = wallet.quickPick ? null : t('wallet.quickPickOff');
  const color = theme.colors.user[wallet.color].solid;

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
        <View style={[styles.tile, { backgroundColor: color }]}>
          <Icon name="wallet-outline" size={20} color={theme.colors.onAccent} />
        </View>
        <View style={styles.text}>
          <AppText variant="bodyLarge" weight="semibold" numberOfLines={1}>
            {wallet.name}
          </AppText>
          <AppText variant="footnote" tone="muted" numberOfLines={1}>
            {hiddenNote ? `${wallet.currency} · ${hiddenNote}` : wallet.currency}
          </AppText>
        </View>
        <Pressable
          onPress={() => onReconcile(wallet.id)}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={formatMoney(wallet.balanceMinor, wallet.currency)}
          accessibilityHint={t('wallet.tapToReconcile')}
          style={({ pressed }) => [styles.balance, pressed && styles.balancePressed]}
        >
          <Money amountMinor={wallet.balanceMinor} currency={wallet.currency} />
          <Icon name="pencil-outline" size={14} color={theme.colors.textMuted} />
        </Pressable>
      </View>
    </Card>
  );
});

const useStyles = makeStyles((t) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  tile: {
    width: 46,
    height: 46,
    borderRadius: t.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, minWidth: 0, gap: 3 },
  // The balance is its own button: a quiet pencil says it can be corrected in place.
  balance: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    marginRight: -10,
    borderRadius: t.radius.pill,
  },
  balancePressed: { backgroundColor: t.colors.surfaceMuted },
}));
