import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { WalletChips } from '@/entities/wallet/ui/WalletChips';
import type { Wallet } from '@/shared/db/schema';
import type { Rates } from '@/shared/lib/convert';
import { makeStyles } from '@/shared/theme';
import { AmountInput } from '@/shared/ui/AmountInput';
import { AppText } from '@/shared/ui/AppText';
import { Button } from '@/shared/ui/Button';
import { FormRow } from '@/shared/ui/FormRow';

import { parseTransfer, suggestCreditText, type TransferInput } from '../model';

interface TransferFormProps {
  /** Live wallets, at least two. */
  wallets: readonly Wallet[];
  defaultFromId: string;
  defaultToId: string;
  rates: Rates | null;
  onSubmit: (input: TransferInput) => void;
}

/**
 * «Перевод» between two wallets. Picking the same wallet on both sides swaps them instead of
 * blocking the choice. Across currencies «Зачислить» follows «Списать» at the cached rate until
 * the user edits it, because the real rate is whatever the bank or exchange office gave.
 */
export function TransferForm({
  wallets,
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

  const from = wallets.find((w) => w.id === fromId);
  const to = wallets.find((w) => w.id === toId);
  if (!from || !to) return null;

  const crossCurrency = from.currency !== to.currency;
  const suggested = crossCurrency
    ? suggestCreditText(fromText, from.currency, to.currency, rates)
    : '';
  const creditText = creditOverride ?? suggested;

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

  const submit = () => {
    setSubmitted(true);
    if (result.ok) onSubmit(result.value);
  };

  return (
    <View style={styles.form}>
      <FormRow label={t('transfer.from')}>
        <WalletChips wallets={wallets} value={fromId} onChange={(id) => pick('from', id)} />
      </FormRow>
      <FormRow label={t('transfer.to')}>
        <WalletChips wallets={wallets} value={toId} onChange={(id) => pick('to', id)} />
      </FormRow>

      <FormRow
        label={crossCurrency ? t('transfer.debit') : t('transfer.amount')}
        error={errors.from && t(errors.from)}
      >
        <AmountInput
          value={fromText}
          onChangeText={setFromText}
          currency={from.currency}
          autoFocus
          invalid={errors.from !== undefined}
          accessibilityLabel={crossCurrency ? t('transfer.debit') : t('transfer.amount')}
        />
      </FormRow>

      {crossCurrency && (
        <FormRow label={t('transfer.credit')} error={errors.to && t(errors.to)}>
          <AmountInput
            value={creditText}
            onChangeText={setCreditOverride}
            currency={to.currency}
            invalid={errors.to !== undefined}
            accessibilityLabel={t('transfer.credit')}
          />
          {creditOverride === null && suggested !== '' && !errors.to && (
            <AppText variant="footnote" tone="muted">
              {t('transfer.creditHint')}
            </AppText>
          )}
        </FormRow>
      )}

      <Button label={t('transfer.submit')} onPress={submit} />
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  form: { gap: t.spacing.xl, paddingTop: t.spacing.sm },
}));
