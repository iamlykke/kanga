import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CategoryGrid } from '@/entities/category/ui/CategoryGrid';
import { WalletChips } from '@/entities/wallet/ui/WalletChips';
import type { Category, Wallet } from '@/shared/db/schema';
import { errorText } from '@/shared/i18n';
import type { Rates } from '@/shared/lib/convert';
import type { CurrencyCode } from '@/shared/lib/currency';
import { formatDecimalInput } from '@/shared/lib/money';
import { makeStyles } from '@/shared/theme';
import { AmountInput } from '@/shared/ui/AmountInput';
import { AppText } from '@/shared/ui/AppText';
import { Button } from '@/shared/ui/Button';
import { CurrencyChips } from '@/shared/ui/CurrencyChips';
import { DateRow } from '@/shared/ui/DateRow';
import { FormRow } from '@/shared/ui/FormRow';
import { TextField } from '@/shared/ui/TextField';

import {
  expenseAmounts,
  expenseFormSchema,
  suggestDebitText,
  type ExpenseAmounts,
  type ExpenseFormValues,
} from '../model';

export type ExpenseSubmit = ExpenseFormValues & ExpenseAmounts;

interface ExpenseFormProps {
  /** Wallets the expense may use; when editing, only those with the expense's currency. */
  wallets: readonly Wallet[];
  categories: readonly Category[];
  defaultValues: ExpenseFormValues;
  /** «Мои валюты» for the chips under the amount. */
  myCurrencies: readonly CurrencyCode[];
  /** Cached rates for prefilling «Спишется с кошелька». */
  rates: Rates | null;
  autoFocusAmount?: boolean;
  onSubmit: (values: ExpenseSubmit) => void;
}

/**
 * «Добавить трату». The amount is in the wallet's currency by default; picking another one under
 * it (a trip) adds «Спишется с кошелька», prefilled at the rate plus the wallet's fee. Wallets,
 * categories, currencies and rates come in as props, so the form is testable without SQLite.
 */
export function ExpenseForm({
  wallets,
  categories,
  defaultValues,
  myCurrencies,
  rates,
  autoFocusAmount = false,
  onSubmit,
}: ExpenseFormProps) {
  const { t } = useTranslation();
  const styles = useStyles();

  const schema = useMemo(
    () => expenseFormSchema((id) => wallets.find((w) => w.id === id)?.currency),
    [wallets],
  );
  const { control, handleSubmit, formState, setValue } = useForm<ExpenseFormValues>({
    resolver: zodResolver(schema),
    defaultValues,
  });
  const [walletId, amount, currency] = useWatch({
    control,
    name: ['walletId', 'amount', 'currency'],
  });
  const wallet = wallets.find((w) => w.id === walletId);
  const foreign = wallet !== undefined && currency !== wallet.currency;
  const { errors } = formState;

  // «Спишется с кошелька» follows the paid amount at the rate (plus the wallet's fee) until the
  // user types their own figure; a saved foreign expense keeps its figure until something changes.
  const [debitEdited, setDebitEdited] = useState(defaultValues.debit !== '');
  const suggestion =
    wallet && foreign
      ? suggestDebitText(amount, currency, wallet.currency, wallet.fxFeeBp, rates)
      : '';
  useEffect(() => {
    if (!debitEdited) setValue('debit', suggestion);
  }, [debitEdited, suggestion, setValue]);

  const pickWallet = (id: string) => {
    const next = wallets.find((w) => w.id === id);
    // Paying in the wallet's own currency is the default, so it moves with the wallet.
    if (next && wallet && currency === wallet.currency) setValue('currency', next.currency);
    setValue('walletId', id, { shouldValidate: formState.isSubmitted });
    setDebitEdited(false);
  };

  const submit = handleSubmit((values) => {
    const target = wallets.find((w) => w.id === values.walletId);
    const amounts = target ? expenseAmounts(values, target.currency) : null;
    if (amounts) onSubmit({ ...values, ...amounts });
  });

  const debitHint =
    wallet && wallet.fxFeeBp > 0
      ? t('expense.debitHintFee', { fee: formatFee(wallet.fxFeeBp) })
      : t('expense.debitHint');

  return (
    <View style={styles.form}>
      <View style={styles.amount}>
        <Controller
          control={control}
          name="amount"
          render={({ field }) => (
            <AmountInput
              value={field.value}
              onChangeText={(text) => {
                field.onChange(text);
                setDebitEdited(false);
              }}
              currency={currency}
              size="hero"
              autoFocus={autoFocusAmount}
              invalid={errors.amount !== undefined}
              accessibilityLabel={t('expense.amount')}
            />
          )}
        />
        {errors.amount && (
          <AppText variant="footnote" tone="danger" accessibilityLiveRegion="polite">
            {errorText(errors.amount.message)}
          </AppText>
        )}
        <Controller
          control={control}
          name="currency"
          render={({ field }) => (
            <CurrencyChips
              myCurrencies={myCurrencies}
              value={field.value}
              onChange={(code) => {
                field.onChange(code);
                setDebitEdited(false);
              }}
              centered
            />
          )}
        />
      </View>

      <FormRow label={t('expense.wallet')} error={errorText(errors.walletId?.message)}>
        <Controller
          control={control}
          name="walletId"
          render={({ field }) => (
            <WalletChips wallets={wallets} value={field.value} onChange={pickWallet} />
          )}
        />
      </FormRow>

      {foreign && wallet && (
        <FormRow label={t('expense.debit')} error={errorText(errors.debit?.message)}>
          <Controller
            control={control}
            name="debit"
            render={({ field }) => (
              <AmountInput
                value={field.value}
                onChangeText={(text) => {
                  setDebitEdited(true);
                  field.onChange(text);
                }}
                currency={wallet.currency}
                prefix={debitEdited ? undefined : '≈'}
                invalid={errors.debit !== undefined}
                accessibilityLabel={t('expense.debit')}
              />
            )}
          />
          {!debitEdited && suggestion !== '' && !errors.debit && (
            <AppText variant="footnote" tone="muted">
              {debitHint}
            </AppText>
          )}
        </FormRow>
      )}

      <FormRow label={t('expense.category')} error={errorText(errors.categoryId?.message)}>
        <Controller
          control={control}
          name="categoryId"
          render={({ field }) => (
            <CategoryGrid categories={categories} value={field.value} onChange={field.onChange} />
          )}
        />
      </FormRow>

      <View style={styles.rows}>
        <Controller
          control={control}
          name="date"
          render={({ field }) => (
            <DateRow
              value={field.value}
              onChange={field.onChange}
              accessibilityLabel={t('expense.date')}
            />
          )}
        />
        <Controller
          control={control}
          name="note"
          render={({ field }) => (
            <TextField
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              icon="pencil-outline"
              placeholder={t('expense.notePlaceholder')}
              maxLength={80}
              invalid={errors.note !== undefined}
              accessibilityLabel={t('expense.note')}
            />
          )}
        />
      </View>

      <Button label={t('common.save')} onPress={submit} />
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  form: { gap: t.spacing.xl, paddingTop: t.spacing.sm },
  // The currency chips belong to the amount, so they sit closer to it (16) than the next block (24).
  amount: { alignItems: 'center', gap: t.spacing.lg },
  rows: { gap: t.spacing.sm },
}));

/** 100 basis points → «1», 150 → «1,5». */
function formatFee(bp: number): string {
  return formatDecimalInput(bp / 100);
}
