import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { useSettings } from '@/entities/settings/store';
import { errorText } from '@/shared/i18n';
import { addDays, today } from '@/shared/lib/dates';
import { makeStyles, useTheme } from '@/shared/theme';
import { AmountInput } from '@/shared/ui/AmountInput';
import { AppText } from '@/shared/ui/AppText';
import { Button } from '@/shared/ui/Button';
import { CurrencyChips } from '@/shared/ui/CurrencyChips';
import { DateRow } from '@/shared/ui/DateRow';
import { FormRow } from '@/shared/ui/FormRow';
import { Icon } from '@/shared/ui/Icon';
import { Segmented } from '@/shared/ui/Segmented';
import { TextField } from '@/shared/ui/TextField';

import { debtFormSchema, type DebtFormValues } from '../model';

interface DebtFormProps {
  defaultValues: DebtFormValues;
  mode: 'create' | 'edit';
  submitLabel: string;
  onSubmit: (values: DebtFormValues) => void;
}

export function DebtForm({ defaultValues, mode, submitLabel, onSubmit }: DebtFormProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();
  const myCurrencies = useSettings((s) => s.myCurrencies);
  const { control, handleSubmit, formState } = useForm<DebtFormValues>({
    resolver: zodResolver(debtFormSchema),
    defaultValues,
  });
  const direction = useWatch({ control, name: 'direction' });
  const currency = useWatch({ control, name: 'currency' });
  const personLabel = t(direction === 'i_owe' ? 'debt.toWhom' : 'debt.whoOwes');
  const { errors } = formState;

  return (
    <View style={styles.form}>
      <Controller
        control={control}
        name="direction"
        render={({ field }) => (
          <Segmented
            options={[
              { value: 'i_owe', label: t('debt.iOwe') },
              { value: 'owed_to_me', label: t('debt.owedToMe') },
            ]}
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />

      <FormRow label={personLabel} error={errorText(errors.person?.message)}>
        <Controller
          control={control}
          name="person"
          render={({ field }) => (
            <TextField
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              placeholder={t('debt.personPlaceholder')}
              autoFocus={mode === 'create'}
              maxLength={40}
              invalid={errors.person !== undefined}
              accessibilityLabel={personLabel}
            />
          )}
        />
      </FormRow>

      <FormRow label={t('debt.amount')} error={errorText(errors.amount?.message)}>
        <Controller
          control={control}
          name="amount"
          render={({ field }) => (
            <AmountInput
              value={field.value}
              onChangeText={field.onChange}
              currency={currency}
              invalid={errors.amount !== undefined}
              accessibilityLabel={t('debt.amount')}
            />
          )}
        />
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
      </FormRow>

      <FormRow label={t('debt.note')} error={errorText(errors.note?.message)}>
        <Controller
          control={control}
          name="note"
          render={({ field }) => (
            <TextField
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              placeholder={t('debt.notePlaceholder')}
              maxLength={120}
              multiline
              invalid={errors.note !== undefined}
              accessibilityLabel={t('debt.note')}
            />
          )}
        />
      </FormRow>

      <FormRow label={t('debt.dueDate')}>
        <Controller
          control={control}
          name="dueDate"
          render={({ field }) =>
            field.value === null ? (
              // No due date by default; one tap adds a week from today, then it can be changed.
              <Pressable
                onPress={() => field.onChange(addDays(today(), 7))}
                accessibilityRole="button"
                style={({ pressed }) => [styles.addDue, pressed && styles.pressed]}
              >
                <Icon name="calendar-plus" size={20} color={theme.colors.textSecondary} />
                <AppText variant="body" tone="secondary">
                  {t('debt.addDueDate')}
                </AppText>
              </Pressable>
            ) : (
              <View style={styles.dueRow}>
                <View style={styles.dueDate}>
                  <DateRow
                    value={field.value}
                    onChange={field.onChange}
                    allowFuture
                    accessibilityLabel={t('debt.dueDate')}
                  />
                </View>
                <Pressable
                  onPress={() => field.onChange(null)}
                  accessibilityRole="button"
                  accessibilityLabel={t('debt.removeDueDate')}
                  hitSlop={8}
                  style={styles.clear}
                >
                  <Icon name="close" size={20} color={theme.colors.textMuted} />
                </Pressable>
              </View>
            )
          }
        />
      </FormRow>

      <Button label={submitLabel} onPress={handleSubmit(onSubmit)} />
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  form: { gap: t.spacing.xl, paddingTop: t.spacing.sm },
  addDue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.spacing.md,
    minHeight: 52,
    paddingHorizontal: t.spacing.lg,
    borderRadius: t.radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: t.colors.borderStrong,
  },
  pressed: { backgroundColor: t.colors.surface },
  dueRow: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm },
  dueDate: { flex: 1 },
  clear: {
    width: t.hitTarget,
    height: t.hitTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
