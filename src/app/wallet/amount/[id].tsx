import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { addTopup, setBalance } from '@/entities/operation/repo';
import { useWallets } from '@/entities/wallet/useWallets';
import { db } from '@/shared/db/client';
import { errorText } from '@/shared/i18n';
import { formatAmountInput, parseAmountInput } from '@/shared/lib/money';
import { makeStyles } from '@/shared/theme';
import { AmountInput } from '@/shared/ui/AmountInput';
import { AppText } from '@/shared/ui/AppText';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Screen } from '@/shared/ui/Screen';

type Kind = 'topup' | 'balance';

/**
 * «Пополнить» and «Изменить баланс». A screen, not a sheet: inside a `Modal` on edge-to-edge
 * Android the keyboard covered the amount, while `Screen` keeps the focused field above it.
 */
export default function WalletAmountScreen() {
  const { t } = useTranslation();
  const styles = useStyles();
  const { id, kind } = useLocalSearchParams<{ id: string; kind: Kind }>();
  const { wallets } = useWallets();
  const wallet = wallets.find((w) => w.id === id);
  const isBalance = kind === 'balance';
  const [text, setText] = useState<string | null>(null);
  const [error, setError] = useState<string>();

  if (!wallet) {
    return (
      <Screen edges={['bottom']}>
        <EmptyState icon="wallet-outline" title={t('wallet.notFound')} />
      </Screen>
    );
  }

  // Correcting starts from the current balance; a top-up starts empty.
  const value =
    text ?? (isBalance ? formatAmountInput(Math.max(0, wallet.balanceMinor), wallet.currency) : '');
  const title = isBalance ? t('wallet.setBalanceTitle') : t('wallet.topUpTitle');

  const submit = () => {
    if (value.trim() === '') return setError('errors.amountRequired');
    const minor = parseAmountInput(value, wallet.currency);
    if (minor === null) return setError('errors.amountInvalid');
    if (minor === 0 && !isBalance) return setError('errors.amountPositive');
    if (isBalance) setBalance(db, wallet.id, minor);
    else addTopup(db, wallet.id, minor);
    router.back();
  };

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ title: isBalance ? t('wallet.setBalance') : t('wallet.topUp') }} />
      <View style={styles.amount}>
        <AppText variant="body" tone="secondary">
          {title}
        </AppText>
        <AmountInput
          value={value}
          onChangeText={(next) => {
            setText(next);
            setError(undefined);
          }}
          currency={wallet.currency}
          size="hero"
          autoFocus
          invalid={error !== undefined}
          accessibilityLabel={title}
        />
        {error && (
          <AppText variant="footnote" tone="danger" accessibilityLiveRegion="polite">
            {errorText(error)}
          </AppText>
        )}
      </View>
      <Button label={t('common.save')} onPress={submit} />
    </Screen>
  );
}

const useStyles = makeStyles((t) => ({
  amount: { alignItems: 'center', gap: t.spacing.sm, paddingVertical: t.spacing.lg },
}));
