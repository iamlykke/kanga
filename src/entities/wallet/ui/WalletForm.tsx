import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useSettings } from '@/entities/settings/store';
import { errorText } from '@/shared/i18n';
import type { CurrencyCode } from '@/shared/lib/currency';
import { formatMoney, parseAmountInput } from '@/shared/lib/money';
import { makeStyles, useTheme } from '@/shared/theme';
import { AmountInput } from '@/shared/ui/AmountInput';
import { AppText } from '@/shared/ui/AppText';
import { Button } from '@/shared/ui/Button';
import { ColorPicker } from '@/shared/ui/ColorPicker';
import { CurrencyChips } from '@/shared/ui/CurrencyChips';
import { FormRow } from '@/shared/ui/FormRow';
import { Icon } from '@/shared/ui/Icon';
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
  onSubmit: (values: WalletFormValues) => void;
}

export function WalletForm({
  defaultValues,
  mode,
  currencyLocked = false,
  submitLabel,
  onSubmit,
}: WalletFormProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();
  const myCurrencies = useSettings((s) => s.myCurrencies);
  const { control, handleSubmit, formState, setValue } = useForm<WalletFormValues>({
    resolver: zodResolver(walletFormSchema),
    defaultValues,
  });
  const [currency, name, color, amount] = useWatch({
    control,
    name: ['currency', 'name', 'color', 'amount'],
  });
  const previewMinor = parseAmountInput(amount, currency as CurrencyCode) ?? 0;
  // The fee field shows only once the switch is on; a saved fee turns it on.
  const [feeOn, setFeeOn] = useState(defaultValues.fee !== '');
  const { errors } = formState;

  return (
    <View style={styles.form}>
      {/* Live preview of the card on Wallets (New Wallet v2 in kanga-redesign.pen). */}
      <View
        style={styles.preview}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <View style={[styles.previewTile, { backgroundColor: theme.colors.user[color].solid }]}>
          <Icon name="wallet-outline" size={20} color={theme.colors.onAccent} />
        </View>
        <View style={styles.previewText}>
          <AppText variant="bodyLarge" weight="semibold" numberOfLines={1}>
            {name.trim() || t('wallet.namePlaceholder')}
          </AppText>
          <AppText variant="footnote" tone="secondary">
            {currency}
          </AppText>
        </View>
        {mode === 'create' && (
          <AppText variant="amount" weight="bold">
            {formatMoney(previewMinor, currency as CurrencyCode)}
          </AppText>
        )}
      </View>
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

      {mode === 'edit' && (
        <View style={styles.fee}>
          <SwitchRow
            title={t('wallet.fxFee')}
            hint={t('wallet.fxFeeHint')}
            value={feeOn}
            onChange={(on) => {
              setFeeOn(on);
              // Off means no fee: clear the percent so it saves as 0.
              if (!on) setValue('fee', '', { shouldValidate: formState.isSubmitted });
            }}
          />
          {feeOn && (
            <Controller
              control={control}
              name="fee"
              render={({ field }) => (
                <AmountInput
                  value={field.value}
                  onChangeText={field.onChange}
                  currency="%"
                  autoFocus={defaultValues.fee === ''}
                  invalid={errors.fee !== undefined}
                  accessibilityLabel={t('wallet.fxFee')}
                />
              )}
            />
          )}
          {errors.fee && (
            <AppText variant="footnote" tone="danger" accessibilityLiveRegion="polite">
              {errorText(errors.fee.message)}
            </AppText>
          )}
        </View>
      )}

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

      <Button label={submitLabel} onPress={handleSubmit(onSubmit)} />
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: t.spacing.lg,
    borderRadius: t.radius.lg,
    backgroundColor: t.colors.background,
  },
  previewTile: {
    width: 46,
    height: 46,
    borderRadius: t.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewText: { flex: 1, minWidth: 0, gap: 3 },
  form: { gap: t.spacing.xl, paddingTop: t.spacing.sm },
  locked: { gap: t.spacing.xs },
  fee: { gap: t.spacing.sm },
}));
