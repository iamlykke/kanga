import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, View } from 'react-native';
import { KeyboardAwareScrollView, KeyboardStickyView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSettings } from '@/entities/settings/store';
import { errorText } from '@/shared/i18n';
import type { CurrencyCode } from '@/shared/lib/currency';
import { parseAmountInput } from '@/shared/lib/money';
import { makeStyles, useTheme } from '@/shared/theme';
import { AmountInput } from '@/shared/ui/AmountInput';
import { AppText } from '@/shared/ui/AppText';
import { Button } from '@/shared/ui/Button';
import { Chip } from '@/shared/ui/Chip';
import { CurrencyChips } from '@/shared/ui/CurrencyChips';
import { FormRow } from '@/shared/ui/FormRow';
import { Icon } from '@/shared/ui/Icon';
import { SheetContext } from '@/shared/ui/Sheet';
import { TextField } from '@/shared/ui/TextField';

import { walletFormSchema, type WalletFormValues } from '../model';
import { WalletPreview } from './WalletPreview';

type NamePreset = 'card' | 'cash' | 'custom';

interface FirstWalletFormProps {
  currency: CurrencyCode;
  onClose: () => void;
  onSubmit: (values: WalletFormValues) => void;
}

/**
 * «Давай добавим первый кошелёк»: shown instead of the expense form while there are no wallets
 * («First Wallet v3» in kanga-redesign.pen). Everything is prefilled, so «Дальше» works at once;
 * the balance is optional and 0 by default. Color and quick pick take their defaults.
 */
export function FirstWalletForm({ currency, onClose, onSubmit }: FirstWalletFormProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const myCurrencies = useSettings((s) => s.myCurrencies);

  const presetName = (preset: NamePreset) =>
    preset === 'card' ? t('wallet.firstCard') : preset === 'cash' ? t('wallet.firstCash') : '';
  const [preset, setPreset] = useState<NamePreset>('card');

  const { control, handleSubmit, formState, setValue } = useForm<WalletFormValues>({
    resolver: zodResolver(walletFormSchema),
    defaultValues: {
      name: presetName('card'),
      amount: '',
      currency,
      color: 'violet',
      quickPick: true,
      fee: '',
    },
  });
  const [name, amount, chosenCurrency] = useWatch({
    control,
    name: ['name', 'amount', 'currency'],
  });
  const { errors } = formState;

  const pickPreset = (next: NamePreset) => {
    setPreset(next);
    setValue('name', presetName(next), { shouldValidate: formState.isSubmitted });
  };

  return (
    <SheetContext.Provider value>
      <View
        style={[
          styles.screen,
          { paddingBottom: insets.bottom + theme.spacing.lg },
          // Android opens modals full screen: the page starts below the status bar, so the
          // fields never scroll under the clock.
          Platform.OS === 'android' && { paddingTop: insets.top },
        ]}
      >
        <KeyboardAwareScrollView
          style={styles.scroll}
          contentContainerStyle={styles.form}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          // Keeps the focused field and the hint under it above «Дальше», which rides on top of
          // the keyboard.
          bottomOffset={FOOTER_HEIGHT + HINT_HEIGHT}
        >
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
            hitSlop={4}
            style={({ pressed }) => [styles.close, pressed && styles.closePressed]}
          >
            <Icon name="close" size={20} color={theme.colors.textPrimary} />
          </Pressable>

          <View style={styles.intro}>
            <AppText variant="screenTitle" accessibilityRole="header">
              {t('wallet.firstTitle')}
            </AppText>
            <AppText tone="secondary">{t('wallet.firstBody')}</AppText>
          </View>

          <WalletPreview
            name={name.trim() || t('wallet.namePlaceholder')}
            currency={chosenCurrency as CurrencyCode}
            color="violet"
            balanceMinor={parseAmountInput(amount, chosenCurrency as CurrencyCode) ?? 0}
          />

          <FormRow label={t('wallet.name')} error={errorText(errors.name?.message)}>
            <View style={styles.chips}>
              {(['card', 'cash'] as const).map((p) => (
                <Chip
                  key={p}
                  label={presetName(p)}
                  selected={preset === p}
                  onPress={() => pickPreset(p)}
                />
              ))}
              <Chip
                label={t('wallet.firstCustom')}
                leading={
                  <Icon
                    name="pencil-outline"
                    size={16}
                    color={preset === 'custom' ? theme.colors.onInk : theme.colors.textSecondary}
                  />
                }
                selected={preset === 'custom'}
                onPress={() => pickPreset('custom')}
              />
            </View>
            {preset === 'custom' && (
              <Controller
                control={control}
                name="name"
                render={({ field }) => (
                  <TextField
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    placeholder={t('wallet.namePlaceholder')}
                    autoFocus
                    maxLength={40}
                    invalid={errors.name !== undefined}
                    accessibilityLabel={t('wallet.name')}
                  />
                )}
              />
            )}
          </FormRow>

          <FormRow label={t('wallet.currency')}>
            <Controller
              control={control}
              name="currency"
              render={({ field }) => (
                <CurrencyChips
                  myCurrencies={myCurrencies}
                  value={field.value as CurrencyCode}
                  onChange={field.onChange}
                />
              )}
            />
          </FormRow>

          <FormRow label={t('wallet.firstBalance')} error={errorText(errors.amount?.message)}>
            <Controller
              control={control}
              name="amount"
              render={({ field }) => (
                <AmountInput
                  value={field.value}
                  onChangeText={field.onChange}
                  currency={chosenCurrency}
                  invalid={errors.amount !== undefined}
                  accessibilityLabel={t('wallet.firstBalance')}
                />
              )}
            />
            {!errors.amount && (
              <AppText variant="footnote" tone="secondary">
                {t('wallet.firstBalanceHint')}
              </AppText>
            )}
          </FormRow>
        </KeyboardAwareScrollView>

        {/* The keyboard would cover the button: it moves up with it, minus the home-indicator
            inset the screen already leaves below the button. */}
        <KeyboardStickyView offset={{ opened: insets.bottom }} style={styles.footer}>
          <Button label={t('wallet.next')} onPress={handleSubmit(onSubmit)} />
        </KeyboardStickyView>
      </View>
    </SheetContext.Provider>
  );
}

/** «Дальше» (56) with the gaps above and below it. */
const FOOTER_HEIGHT = 88;
/** «Можно оставить 0…» under the balance, with its gap. */
const HINT_HEIGHT = 28;

// Sizes from «First Wallet v3» in kanga-redesign.pen.
const useStyles = makeStyles((t) => ({
  screen: { flex: 1, backgroundColor: t.colors.surface },
  scroll: { flex: 1 },
  form: {
    gap: 22,
    paddingTop: t.spacing.md,
    paddingHorizontal: t.spacing.lg + t.spacing.xs,
    paddingBottom: t.spacing.xl,
  },
  close: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: t.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closePressed: { backgroundColor: t.colors.surfacePressed },
  intro: { gap: t.spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm },
  footer: { paddingHorizontal: t.spacing.lg + t.spacing.xs, paddingTop: t.spacing.sm },
}));
