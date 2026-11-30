import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CategoryGrid } from '@/entities/category/ui/CategoryGrid';
import { REMIND_DAYS_OPTIONS, type RemindDaysBefore } from '@/entities/settings/model';
import { useSettings } from '@/entities/settings/store';
import { WalletChips } from '@/entities/wallet/ui/WalletChips';
import type { Category, Wallet } from '@/shared/db/schema';
import { errorText } from '@/shared/i18n';
import { makeStyles } from '@/shared/theme';
import { AmountInput } from '@/shared/ui/AmountInput';
import { AppText } from '@/shared/ui/AppText';
import { Button } from '@/shared/ui/Button';
import { ColorPicker } from '@/shared/ui/ColorPicker';
import { CurrencyChips } from '@/shared/ui/CurrencyChips';
import { DateRow } from '@/shared/ui/DateRow';
import { FormRow } from '@/shared/ui/FormRow';
import { LetterCircle } from '@/shared/ui/LetterCircle';
import { Segmented } from '@/shared/ui/Segmented';
import { TextField } from '@/shared/ui/TextField';

import { PERIODS, recurringFormSchema, type RecurringFormValues } from '../model';

interface RecurringFormProps {
  defaultValues: RecurringFormValues;
  mode: 'create' | 'edit';
  submitLabel: string;
  /** For «Списывается сам»: the wallet it is debited from and the expense's category. */
  wallets: readonly Wallet[];
  categories: readonly Category[];
  onSubmit: (values: RecurringFormValues) => void;
}

/** «Подписки» suits most auto-debited payments, so it is the default category. */
const DEFAULT_AUTO_CATEGORY = 'subscriptions';

export function RecurringForm({
  defaultValues,
  mode,
  submitLabel,
  wallets,
  categories,
  onSubmit,
}: RecurringFormProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const myCurrencies = useSettings((s) => s.myCurrencies);
  const lastUsedWalletId = useSettings((s) => s.lastUsedWalletId);
  const { control, handleSubmit, formState, setValue, getValues } = useForm<RecurringFormValues>({
    resolver: zodResolver(recurringFormSchema),
    defaultValues,
  });
  const [name, color, currency, autoDebit] = useWatch({
    control,
    name: ['name', 'color', 'currency', 'autoDebit'],
  });

  // Switching to «Списывается сам» picks a sensible wallet and category, still changeable.
  const setMode = (auto: boolean) => {
    setValue('autoDebit', auto);
    if (!auto) return;
    if (!getValues('walletId')) {
      const wallet =
        wallets.find((w) => w.id === lastUsedWalletId) ?? wallets.find((w) => w.quickPick);
      setValue('walletId', wallet?.id ?? wallets[0]?.id ?? null);
    }
    if (!getValues('categoryId')) {
      const category =
        categories.find((c) => c.id === DEFAULT_AUTO_CATEGORY) ??
        categories.find((c) => c.isFallback);
      setValue('categoryId', category?.id ?? null);
    }
  };
  const { errors } = formState;

  return (
    <View style={styles.form}>
      <FormRow label={t('recurring.name')} error={errorText(errors.name?.message)}>
        {/* The circle previews the card as the name and color change. */}
        <View style={styles.nameRow}>
          <LetterCircle name={name} color={color} size={48} />
          <View style={styles.nameField}>
            <Controller
              control={control}
              name="name"
              render={({ field }) => (
                <TextField
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  placeholder={t('recurring.namePlaceholder')}
                  autoFocus={mode === 'create'}
                  maxLength={40}
                  invalid={errors.name !== undefined}
                  accessibilityLabel={t('recurring.name')}
                />
              )}
            />
          </View>
        </View>
      </FormRow>

      <FormRow label={t('recurring.color')}>
        <Controller
          control={control}
          name="color"
          render={({ field }) => <ColorPicker value={field.value} onChange={field.onChange} />}
        />
      </FormRow>

      <FormRow label={t('recurring.amount')} error={errorText(errors.amount?.message)}>
        <Controller
          control={control}
          name="amount"
          render={({ field }) => (
            <AmountInput
              value={field.value}
              onChangeText={field.onChange}
              currency={currency}
              invalid={errors.amount !== undefined}
              accessibilityLabel={t('recurring.amount')}
            />
          )}
        />
        <Controller
          control={control}
          name="currency"
          render={({ field }) => (
            <CurrencyChips
              style={styles.currency}
              myCurrencies={myCurrencies}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
      </FormRow>

      <FormRow label={t('recurring.payMode')}>
        <Segmented
          options={[
            { value: 'auto', label: t('recurring.auto') },
            { value: 'manual', label: t('recurring.manual') },
          ]}
          value={autoDebit ? 'auto' : 'manual'}
          onChange={(v) => setMode(v === 'auto')}
        />
        {autoDebit && (
          <AppText variant="footnote" tone="secondary">
            {t('recurring.autoHint')}
          </AppText>
        )}
      </FormRow>

      {autoDebit && (
        <>
          <FormRow label={t('recurring.fromWallet')} error={errorText(errors.walletId?.message)}>
            <Controller
              control={control}
              name="walletId"
              render={({ field }) => (
                <WalletChips
                  wallets={wallets}
                  value={field.value ?? ''}
                  onChange={field.onChange}
                />
              )}
            />
          </FormRow>
          <FormRow label={t('expense.category')} error={errorText(errors.categoryId?.message)}>
            <Controller
              control={control}
              name="categoryId"
              render={({ field }) => (
                <CategoryGrid
                  categories={categories}
                  value={field.value ?? ''}
                  onChange={field.onChange}
                />
              )}
            />
          </FormRow>
        </>
      )}

      <FormRow label={t('recurring.period')}>
        <Controller
          control={control}
          name="period"
          render={({ field }) => (
            <Segmented
              options={PERIODS.map((p) => ({ value: p, label: t(`recurring.periods.${p}`) }))}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
      </FormRow>

      <FormRow label={t('recurring.nextDate')}>
        <Controller
          control={control}
          name="nextDate"
          render={({ field }) => (
            <DateRow
              value={field.value}
              onChange={field.onChange}
              allowFuture
              accessibilityLabel={t('recurring.nextDate')}
            />
          )}
        />
      </FormRow>

      <FormRow label={t('recurring.remind')}>
        <Controller
          control={control}
          name="remindDaysBefore"
          render={({ field }) => (
            <Segmented
              options={REMIND_DAYS_OPTIONS.map((d) => ({
                value: String(d) as `${RemindDaysBefore}`,
                label: t(`recurring.remindOptions.${d}`),
              }))}
              value={String(field.value) as `${RemindDaysBefore}`}
              onChange={(v) => field.onChange(Number(v) as RemindDaysBefore)}
            />
          )}
        />
      </FormRow>

      <Button label={submitLabel} onPress={handleSubmit(onSubmit)} />
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  form: { gap: t.spacing.xl, paddingTop: t.spacing.sm },
  // 12 between the amount field and its currency chips: 8 from the row plus 4.
  currency: { marginTop: t.spacing.xs },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md },
  nameField: { flex: 1 },
}));
