import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, TextInput, View } from 'react-native';

import type { Wallet } from '@/shared/db/schema';
import type { Rates } from '@/shared/lib/convert';
import { formatMoney } from '@/shared/lib/money';
import { makeStyles, useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui/AppText';
import { BottomSheet } from '@/shared/ui/BottomSheet';
import { Button } from '@/shared/ui/Button';
import { Icon } from '@/shared/ui/Icon';

import { parseTransfer, suggestCreditText, type TransferInput } from '../model';

interface TransferFormProps {
  /** Live wallets, at least two. */
  wallets: readonly Wallet[];
  /** Balances by wallet id, for «На счёте …» under the debit. */
  balances: ReadonlyMap<string, number>;
  defaultFromId: string;
  defaultToId: string;
  rates: Rates | null;
  onSubmit: (input: TransferInput) => void;
}

/**
 * «Перевод» (Transfer v2 in kanga-redesign.pen): a «Списать» card and a «Зачислить» card with a
 * swap button between them. Picking the same wallet on both sides swaps them. Across currencies
 * «Зачислить» follows «Списать» at the cached rate until the user edits it, because the real rate
 * is whatever the bank or exchange office gave.
 */
export function TransferForm({
  wallets,
  balances,
  defaultFromId,
  defaultToId,
  rates,
  onSubmit,
}: TransferFormProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const [fromId, setFromId] = useState(defaultFromId);
  const [toId, setToId] = useState(defaultToId);
  const [fromText, setFromText] = useState('');
  // Null while «Зачислить» follows the rate; the user's own text once they edit it.
  const [creditOverride, setCreditOverride] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [picking, setPicking] = useState<'from' | 'to' | null>(null);

  const from = wallets.find((w) => w.id === fromId);
  const to = wallets.find((w) => w.id === toId);
  if (!from || !to) return null;

  const crossCurrency = from.currency !== to.currency;
  const suggested = crossCurrency
    ? suggestCreditText(fromText, from.currency, to.currency, rates)
    : '';
  const creditText = crossCurrency ? (creditOverride ?? suggested) : fromText;

  const result = parseTransfer(
    { fromWalletId: fromId, toWalletId: toId, fromText, toText: creditText },
    from.currency,
    to.currency,
  );
  const errors = submitted && !result.ok ? result.errors : {};

  const pick = (side: 'from' | 'to', id: string) => {
    const [current, other] = side === 'from' ? [fromId, toId] : [toId, fromId];
    if (id === current) return;
    const nextFrom = side === 'from' ? id : id === other ? current : fromId;
    const nextTo = side === 'to' ? id : id === other ? current : toId;
    setFromId(nextFrom);
    setToId(nextTo);
    // A new pair of currencies makes a hand-typed credit meaningless.
    setCreditOverride(null);
  };

  const swap = () => {
    setFromId(toId);
    setToId(fromId);
    setCreditOverride(null);
  };

  const submit = () => {
    setSubmitted(true);
    if (result.ok) onSubmit(result.value);
  };

  const fromBalance = balances.get(from.id);

  return (
    <View style={styles.form}>
      <Side
        label={t('transfer.debit')}
        wallet={from}
        value={fromText}
        onChangeText={setFromText}
        onPickWallet={() => setPicking('from')}
        caption={
          fromBalance === undefined
            ? undefined
            : t('transfer.balance', { amount: formatMoney(fromBalance, from.currency) })
        }
        error={errors.from && t(errors.from)}
        active
        autoFocus
      />
      <View style={styles.swapRow}>
        <Pressable
          onPress={swap}
          accessibilityRole="button"
          accessibilityLabel={t('transfer.swap')}
          hitSlop={6}
          style={({ pressed }) => [styles.swap, pressed && styles.swapPressed]}
        >
          <SwapIcon />
        </Pressable>
      </View>
      <Side
        label={t('transfer.credit')}
        wallet={to}
        value={creditText}
        // Same currency: the credit is the debit, nothing to type.
        onChangeText={crossCurrency ? setCreditOverride : undefined}
        onPickWallet={() => setPicking('to')}
        caption={
          crossCurrency && creditOverride === null && suggested !== ''
            ? t('transfer.creditHint')
            : undefined
        }
        error={errors.to && t(errors.to)}
      />

      <View style={styles.spacer} />
      <Button label={t('transfer.submit')} onPress={submit} />

      <BottomSheet
        visible={picking !== null}
        title={picking === 'to' ? t('transfer.pickTo') : t('transfer.pickFrom')}
        onClose={() => setPicking(null)}
      >
        {wallets.map((wallet) => (
          <WalletOption
            key={wallet.id}
            wallet={wallet}
            balance={balances.get(wallet.id)}
            selected={wallet.id === (picking === 'to' ? toId : fromId)}
            onPress={() => {
              if (picking) pick(picking, wallet.id);
              setPicking(null);
            }}
          />
        ))}
      </BottomSheet>
    </View>
  );
}

function SwapIcon() {
  const theme = useTheme();
  return <Icon name="swap-vertical" size={20} color={theme.colors.textPrimary} />;
}

interface SideProps {
  label: string;
  wallet: Wallet;
  value: string;
  /** Without it the amount is read-only, e.g. a same-currency credit. */
  onChangeText?: (text: string) => void;
  onPickWallet: () => void;
  caption?: string;
  error?: string;
  /** The side being typed into gets a dark outline. */
  active?: boolean;
  autoFocus?: boolean;
}

/** One card of the transfer: label and wallet on top, a big amount, a caption under it. */
function Side({
  label,
  wallet,
  value,
  onChangeText,
  onPickWallet,
  caption,
  error,
  active = false,
  autoFocus,
}: SideProps) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <View style={[styles.card, active && styles.cardActive, error && styles.cardInvalid]}>
      <View style={styles.cardTop}>
        <AppText variant="footnote" tone="secondary" weight="medium">
          {label}
        </AppText>
        <Pressable
          onPress={onPickWallet}
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${wallet.name}`}
          hitSlop={8}
          style={styles.walletButton}
        >
          <View style={[styles.dot, { backgroundColor: theme.colors.user[wallet.color].solid }]} />
          <AppText variant="body" weight="semibold" numberOfLines={1} style={styles.walletName}>
            {wallet.name}
          </AppText>
          <Icon name="chevron-down" size={18} color={theme.colors.textSecondary} />
        </Pressable>
      </View>
      <View style={styles.amountRow}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          editable={onChangeText !== undefined}
          keyboardType="decimal-pad"
          placeholder="0"
          placeholderTextColor={theme.colors.borderStrong}
          selectionColor={theme.colors.accent}
          autoFocus={autoFocus}
          accessibilityLabel={label}
          style={styles.amount}
        />
        <AppText variant="bodyLarge" weight="semibold" tone="secondary">
          {wallet.currency}
        </AppText>
      </View>
      {error ? (
        <AppText variant="caption" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : caption ? (
        <AppText variant="caption" tone="secondary">
          {caption}
        </AppText>
      ) : null}
    </View>
  );
}

function WalletOption({
  wallet,
  balance,
  selected,
  onPress,
}: {
  wallet: Wallet;
  balance: number | undefined;
  selected: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => [styles.option, pressed && styles.optionPressed]}
    >
      <View style={[styles.dot, { backgroundColor: theme.colors.user[wallet.color].solid }]} />
      <AppText variant="bodyLarge" style={styles.optionName} numberOfLines={1}>
        {wallet.name}
      </AppText>
      <AppText variant="footnote" tone="secondary">
        {balance === undefined ? wallet.currency : formatMoney(balance, wallet.currency)}
      </AppText>
      {selected && <Icon name="check" color={theme.colors.accent} />}
    </Pressable>
  );
}

const useStyles = makeStyles((t) => ({
  form: { gap: t.spacing.md, paddingTop: t.spacing.sm },
  card: {
    backgroundColor: t.colors.background,
    borderRadius: t.radius.lg,
    padding: t.spacing.lg,
    gap: t.spacing.md,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  cardActive: { borderColor: t.colors.ink },
  cardInvalid: { borderColor: t.colors.danger },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  walletButton: { flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '70%' },
  walletName: { flexShrink: 1 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  amountRow: { flexDirection: 'row', alignItems: 'baseline', gap: t.spacing.sm },
  amount: {
    flex: 1,
    padding: 0,
    fontSize: 36,
    fontFamily: t.font.family['700'],
    letterSpacing: -1,
    color: t.colors.textPrimary,
  },
  swapRow: { alignItems: 'center', marginVertical: -t.spacing.sm, zIndex: 1 },
  swap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: t.colors.surface,
    borderWidth: 1,
    borderColor: t.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swapPressed: { backgroundColor: t.colors.surfacePressed },
  spacer: { height: t.spacing.sm },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.spacing.md,
    minHeight: 52,
    paddingHorizontal: t.spacing.sm,
    borderRadius: t.radius.sm,
  },
  optionPressed: { backgroundColor: t.colors.surfacePressed },
  optionName: { flex: 1 },
}));
