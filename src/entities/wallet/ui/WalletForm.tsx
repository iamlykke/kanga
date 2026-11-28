import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useSettings } from '@/entities/settings/store';
import { errorText } from '@/shared/i18n';
import { makeStyles } from '@/shared/theme';
import { AmountInput } from '@/shared/ui/AmountInput';
import { AppText } from '@/shared/ui/AppText';
import { Button } from '@/shared/ui/Button';
import { ColorPicker } from '@/shared/ui/ColorPicker';
import { CurrencyChips } from '@/shared/ui/CurrencyChips';
import { FormRow } from '@/shared/ui/FormRow';
import { SwitchRow } from '@/shared/ui/SwitchRow';
import { TextField } from '@/shared/ui/TextField';

import { walletFormSchema, type WalletFormValues } from '../model';

interface WalletFormProps {
  defaultValues: WalletFormValues;
  /** Editing hides the starting amount: the balance changes through «Изменить баланс». */
  mode: 'create' | 'edit';
  /** The currency can't change once the wallet has operations (Wallet.currency). */
  currencyLocked?: boolean;
  submitLabel: string;
  submitVariant?: 'primary' | 'secondary';
  onSubmit: (values: WalletFormValues) => void;
}

export function WalletForm({
  defaultValues,
  mode,
  currencyLocked = false,
  submitLabel,
  submitVariant = 'primary',
  onSubmit,
}: WalletFormProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const myCurrencies = useSettings((s) => s.myCurrencies);
  const { control, handleSubmit, formState } = useForm<WalletFormValues>({
    resolver: zodResolver(walletFormSchema),
    defaultValues,
  });
  const currency = useWatch({ control, name: 'currency' });
  const { errors } = formState;

  return (
    <View style={styles.form}>
      <FormRow label={t('wallet.name')} error={errorText(errors.name?.message)}>
        <Controller
          control={control}
          name="name"
          render={({ field }) => (
            <TextField
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              placeholder={t('wallet.namePlaceholder')}
              autoFocus={mode === 'create'}
              maxLength={40}
              returnKeyType="next"
              invalid={errors.name !== undefined}
              accessibilityLabel={t('wallet.name')}
            />
          )}
        />
      </FormRow>

      {mode === 'create' && (
        <FormRow label={t('wallet.startAmount')} error={errorText(errors.amount?.message)}>
          <Controller
            control={control}
            name="amount"
            render={({ field }) => (
              <AmountInput
                value={field.value}
                onChangeText={field.onChange}
                currency={currency}
                invalid={errors.amount !== undefined}
                accessibilityLabel={t('wallet.startAmount')}
              />
            )}
          />
        </FormRow>
      )}

      <FormRow label={t('wallet.currency')}>
        {currencyLocked ? (
          <View style={styles.locked}>
            <AppText variant="bodyLarge" weight="medium">
              {currency}
            </AppText>
            <AppText variant="footnote" tone="secondary">
              {t('wallet.currencyLocked')}
            </AppText>
          </View>
        ) : (
          <Controller
            control={control}
            name="currency"
            render={({ field }) => (
              <CurrencyChips
                myCurrencies={myCurrencies}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
        )}
      </FormRow>

      <FormRow label={t('wallet.color')}>
        <Controller
          control={control}
          name="color"
          render={({ field }) => <ColorPicker value={field.value} onChange={field.onChange} />}
        />
      </FormRow>

      <Controller
        control={control}
        name="quickPick"
        render={({ field }) => (
          <SwitchRow
            title={t('wallet.quickPick')}
            hint={t('wallet.quickPickHint')}
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />

      <Button label={submitLabel} variant={submitVariant} onPress={handleSubmit(onSubmit)} />
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  form: { gap: t.spacing.xl },
  locked: { gap: t.spacing.xs },
}));
