import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Keyboard, Platform, Pressable, useWindowDimensions, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CategoryGrid } from '@/entities/category/ui/CategoryGrid';
import { WalletChips } from '@/entities/wallet/ui/WalletChips';
import type { Category, Wallet } from '@/shared/db/schema';
import { errorText } from '@/shared/i18n';
import { isCompactHeight } from '@/shared/lib/amountSize';
import type { Rates } from '@/shared/lib/convert';
import type { CurrencyCode } from '@/shared/lib/currency';
import { applyKey, type KeypadKey } from '@/shared/lib/keypad';
import { formatDecimalInput, minorDigits } from '@/shared/lib/money';
import { makeStyles, useTheme } from '@/shared/theme';
import { AmountInput } from '@/shared/ui/AmountInput';
import { AppText } from '@/shared/ui/AppText';
import { Button } from '@/shared/ui/Button';
import { CurrencyChips } from '@/shared/ui/CurrencyChips';
import { DateRow } from '@/shared/ui/DateRow';
import { FormRow } from '@/shared/ui/FormRow';
import { Icon } from '@/shared/ui/Icon';
import { Keypad } from '@/shared/ui/Keypad';
import { SheetContext } from '@/shared/ui/Sheet';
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
  /** «Добавить трату» for a new expense; «Сохранить» by default. */
  submitLabel?: string;
  /** Under the fields, inside the scroll, e.g. «Удалить трату». */
  footer?: ReactNode;
  /** The ✕ in the sheet header. */
  onClose: () => void;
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
  submitLabel,
  footer,
  onClose,
  onSubmit,
}: ExpenseFormProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const compact = isCompactHeight(useWindowDimensions().height);

  const fallbackCategoryId = categories.find((c) => c.isFallback)?.id;
  const schema = useMemo(
    () => expenseFormSchema((id) => wallets.find((w) => w.id === id)?.currency, fallbackCategoryId),
    [wallets, fallbackCategoryId],
  );
  const { control, getValues, handleSubmit, formState, setValue } = useForm<ExpenseFormValues>({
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
  // Currency chips hide behind «Платёж в другой валюте» until a trip needs them.
  const [currencyOpen, setCurrencyOpen] = useState(foreign);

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

  const fractionDigits = minorDigits(currency as CurrencyCode);
  const decimalMark = formatDecimalInput(1.5).charAt(1);
  const typeKey = (key: KeypadKey) => {
    // Not `amount`: it is as of the last render, and fast typing gets ahead of it.
    setValue('amount', applyKey(getValues('amount'), key, fractionDigits, decimalMark), {
      shouldValidate: formState.isSubmitted,
    });
    setDebitEdited(false);
  };
  const clearAmount = () => {
    setValue('amount', '', { shouldValidate: formState.isSubmitted });
    setDebitEdited(false);
  };

  const saved = useRef(false);
  const save = (values: ExpenseFormValues) => {
    if (saved.current) return; // a second tap while the screen is closing
    const target = wallets.find((w) => w.id === values.walletId);
    if (!target) return;
    // The prefilled debit follows the amount a render later, so take it afresh.
    const debit =
      debitEdited || values.currency === target.currency
        ? values.debit
        : suggestDebitText(values.amount, values.currency, target.currency, target.fxFeeBp, rates);
    const amounts = expenseAmounts({ ...values, debit }, target.currency);
    // No category picked: the expense goes to «Другое».
    const categoryId = values.categoryId || fallbackCategoryId || '';
    if (!amounts) return;
    onSubmit({ ...values, debit, categoryId, ...amounts });
    saved.current = true;
  };
  const submit = () => void handleSubmit(save)();

  const debitHint =
    wallet && wallet.fxFeeBp > 0
      ? t('expense.debitHintFee', { fee: formatFee(wallet.fxFeeBp) })
      : t('expense.debitHint');

  return (
    <SheetContext.Provider value>
      <View style={styles.screen}>
        <KeyboardAwareScrollView
          style={styles.scroll}
          // Android opens modals full screen, so the ✕ must clear the status bar; an iOS sheet
          // already starts below it.
          contentContainerStyle={[
            styles.form,
            compact && styles.formCompact,
            Platform.OS === 'android' && { paddingTop: insets.top + 12 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bottomOffset={24}
        >
          <View style={styles.header}>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
              hitSlop={4}
              style={({ pressed }) => [styles.close, pressed && styles.closePressed]}
            >
              <Icon name="close" size={20} color={theme.colors.textPrimary} />
            </Pressable>
            <Controller
              control={control}
              name="date"
              render={({ field }) => (
                <DateRow
                  variant="pill"
                  value={field.value}
                  onChange={field.onChange}
                  accessibilityLabel={t('expense.date')}
                />
              )}
            />
          </View>

          <View style={[styles.amount, compact && styles.amountCompact]}>
            <Controller
              control={control}
              name="amount"
              render={({ field }) => (
                <AmountInput
                  value={field.value}
                  onChangeText={field.onChange}
                  currency={currency}
                  size="hero"
                  keypad
                  onPress={Keyboard.dismiss}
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
            {currencyOpen ? (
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
            ) : (
              <Pressable
                onPress={() => setCurrencyOpen(true)}
                accessibilityRole="button"
                hitSlop={12}
              >
                <AppText variant="footnote" weight="medium" tone="accent">
                  {t('expense.otherCurrency')}
                </AppText>
              </Pressable>
            )}
          </View>

          <FormRow
            label={t('expense.wallet')}
            error={errorText(errors.walletId?.message)}
            labelHidden
          >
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

          <FormRow
            label={t('expense.category')}
            error={errorText(errors.categoryId?.message)}
            labelHidden
          >
            <Controller
              control={control}
              name="categoryId"
              render={({ field }) => (
                <CategoryGrid
                  categories={categories}
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
          </FormRow>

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
          {footer}
        </KeyboardAwareScrollView>

        <View style={[styles.panel, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <Keypad onKey={typeKey} onClear={clearAmount} allowDecimal={fractionDigits > 0} />
          <Button label={submitLabel ?? t('common.save')} onPress={submit} />
        </View>
      </View>
    </SheetContext.Provider>
  );
}

// Sizes from «Add Expense v2» in kanga-redesign.pen.
const useStyles = makeStyles((t) => ({
  // White sheet with the keypad on the screen grey below it.
  screen: { flex: 1, backgroundColor: t.colors.surface },
  scroll: { flex: 1 },
  form: {
    gap: 22,
    paddingTop: t.spacing.md,
    paddingHorizontal: t.spacing.lg + t.spacing.xs,
    paddingBottom: t.spacing.xl,
  },
  // On a 360×640 phone the categories must show above the keypad without scrolling.
  formCompact: { gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  close: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: t.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closePressed: { backgroundColor: t.colors.surfacePressed },
  amount: { alignItems: 'center', gap: 10, paddingVertical: t.spacing.sm },
  amountCompact: { gap: 4, paddingVertical: 0 },
  // The keypad and the save button stay put under the scrolling fields.
  panel: {
    gap: t.spacing.sm,
    paddingTop: 14,
    paddingHorizontal: t.spacing.lg,
    backgroundColor: t.colors.background,
    borderTopLeftRadius: t.radius.xl,
    borderTopRightRadius: t.radius.xl,
  },
}));

/** 100 basis points → «1», 150 → «1,5». */
function formatFee(bp: number): string {
  return formatDecimalInput(bp / 100);
}
