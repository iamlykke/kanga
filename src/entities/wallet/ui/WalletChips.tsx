import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import type { Wallet } from '@/shared/db/schema';
import { makeStyles, useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui/AppText';
import { BottomSheet } from '@/shared/ui/BottomSheet';
import { Chip } from '@/shared/ui/Chip';
import { Icon } from '@/shared/ui/Icon';

interface WalletChipsProps {
  wallets: readonly Wallet[];
  value: string;
  onChange: (walletId: string) => void;
  /** Grey idle chips for a white sheet. */
  onSheet?: boolean;
}

/**
 * Quick-pick wallets as chips (FR-004a); hidden ones, like savings, under «Другой». The chosen
 * wallet always shows as a chip, so its currency next to the amount is never a surprise.
 */
export function WalletChips({ wallets, value, onChange, onSheet = false }: WalletChipsProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();
  const [hiddenOpen, setHiddenOpen] = useState(false);

  const hidden = wallets.filter((w) => !w.quickPick);
  const shown = wallets.filter((w) => w.quickPick || w.id === value);

  return (
    <View style={styles.row}>
      {shown.map((wallet) => (
        <Chip
          onSheet={onSheet}
          key={wallet.id}
          label={wallet.name}
          hint={wallet.currency}
          selected={wallet.id === value}
          onPress={() => onChange(wallet.id)}
          leading={
            <View
              style={[styles.dot, { backgroundColor: theme.colors.user[wallet.color].solid }]}
            />
          }
        />
      ))}
      {hidden.length > 0 && (
        <Chip
          onSheet={onSheet}
          label={t('expense.otherWallet')}
          trailingIcon="chevron-down"
          onPress={() => setHiddenOpen(true)}
        />
      )}
      <BottomSheet
        visible={hiddenOpen}
        title={t('expense.hiddenWallets')}
        onClose={() => setHiddenOpen(false)}
      >
        {hidden.map((wallet) => (
          <Pressable
            key={wallet.id}
            onPress={() => {
              onChange(wallet.id);
              setHiddenOpen(false);
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: wallet.id === value }}
            style={({ pressed }) => [styles.sheetRow, pressed && styles.sheetRowPressed]}
          >
            <View
              style={[styles.dot, { backgroundColor: theme.colors.user[wallet.color].solid }]}
            />
            <AppText variant="bodyLarge" style={styles.sheetName} numberOfLines={1}>
              {wallet.name}
            </AppText>
            <AppText variant="footnote" tone="muted">
              {wallet.currency}
            </AppText>
            {wallet.id === value && <Icon name="check" color={theme.colors.accent} />}
          </Pressable>
        ))}
      </BottomSheet>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm },
  dot: { width: 10, height: 10, borderRadius: 5 },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.spacing.md,
    minHeight: 52,
    borderRadius: t.radius.sm,
    paddingHorizontal: t.spacing.sm,
  },
  sheetRowPressed: { backgroundColor: t.colors.surfacePressed },
  sheetName: { flex: 1 },
}));
