import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useSettings } from '@/entities/settings/store';
import { errorText } from '@/shared/i18n';
import { addDays, today } from '@/shared/lib/dates';
import { makeStyles } from '@/shared/theme';
import { AmountInput } from '@/shared/ui/AmountInput';
import { Button } from '@/shared/ui/Button';
import { CurrencyChips } from '@/shared/ui/CurrencyChips';
import { Chip } from '@/shared/ui/Chip';
import { DateRow } from '@/shared/ui/DateRow';
import { FormRow } from '@/shared/ui/FormRow';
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
              style={styles.currency}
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
          render={({ field }) => {
            // «Без срока», «Через неделю», or a date of one's own (Debt Form v2).
            const inAWeek = addDays(today(), 7);
            const custom = field.value !== null && field.value !== inAWeek;
            return (
              <View style={styles.dueChips}>
                <Chip
                  label={t('debt.noDue')}
                  selected={field.value === null}
                  onPress={() => field.onChange(null)}
                />
                <Chip
                  label={t('debt.inAWeek')}
                  selected={field.value === inAWeek}
                  onPress={() => field.onChange(inAWeek)}
                />
                <DateRow
                  variant="chip"
                  value={field.value ?? inAWeek}
                  onChange={field.onChange}
                  selected={custom}
                  emptyLabel={t('debt.pickDate')}
                  allowFuture
                  accessibilityLabel={t('debt.dueDate')}
                />
              </View>
            );
          }}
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
  dueChips: { flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm },
}));
