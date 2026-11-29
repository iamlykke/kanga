import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CategoryGrid } from '@/entities/category/ui/CategoryGrid';
import { WalletChips } from '@/entities/wallet/ui/WalletChips';
import type { Category, Wallet } from '@/shared/db/schema';
import { errorText } from '@/shared/i18n';
import { parseAmountInput } from '@/shared/lib/money';
import { makeStyles } from '@/shared/theme';
import { AmountInput } from '@/shared/ui/AmountInput';
import { AppText } from '@/shared/ui/AppText';
import { Button } from '@/shared/ui/Button';
import { DateRow } from '@/shared/ui/DateRow';
import { FormRow } from '@/shared/ui/FormRow';
import { TextField } from '@/shared/ui/TextField';

import { expenseFormSchema, type ExpenseFormValues } from '../model';

export type ExpenseSubmit = ExpenseFormValues & { amountMinor: number };

interface ExpenseFormProps {
  /** Wallets the expense may use; when editing, only those with the expense's currency. */
  wallets: readonly Wallet[];
  categories: readonly Category[];
  defaultValues: ExpenseFormValues;
  autoFocusAmount?: boolean;
  onSubmit: (values: ExpenseSubmit) => void;
}

/**
 * «Добавить трату». The currency next to the amount is the selected wallet's and changes with
 * it (FR-008). Wallets and categories come in as props, so the form is testable without SQLite.
 */
export function ExpenseForm({
  wallets,
  categories,
  defaultValues,
  autoFocusAmount = false,
  onSubmit,
}: ExpenseFormProps) {
  const { t } = useTranslation();
  const styles = useStyles();

  const schema = useMemo(
    () => expenseFormSchema((id) => wallets.find((w) => w.id === id)?.currency),
    [wallets],
  );
  const { control, handleSubmit, formState } = useForm<ExpenseFormValues>({
    resolver: zodResolver(schema),
    defaultValues,
  });
  const walletId = useWatch({ control, name: 'walletId' });
  const currency = wallets.find((w) => w.id === walletId)?.currency;
  const { errors } = formState;

  const submit = handleSubmit((values) => {
    const wallet = wallets.find((w) => w.id === values.walletId);
    const amountMinor = wallet ? parseAmountInput(values.amount, wallet.currency) : null;
    if (amountMinor !== null) onSubmit({ ...values, amountMinor });
  });

  return (
    <View style={styles.form}>
      <View style={styles.amount}>
        <Controller
          control={control}
          name="amount"
          render={({ field }) => (
            <AmountInput
              value={field.value}
              onChangeText={field.onChange}
              currency={currency ?? ''}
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
      </View>

      <FormRow label={t('expense.wallet')} error={errorText(errors.walletId?.message)}>
        <Controller
          control={control}
          name="walletId"
          render={({ field }) => (
            <WalletChips wallets={wallets} value={field.value} onChange={field.onChange} />
          )}
        />
      </FormRow>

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
  amount: { alignItems: 'center', gap: t.spacing.xs },
  rows: { gap: t.spacing.sm },
}));
