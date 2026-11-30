import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { errorText } from '@/shared/i18n';
import { makeStyles, useTheme } from '@/shared/theme';
import { Button } from '@/shared/ui/Button';
import { ColorPicker } from '@/shared/ui/ColorPicker';
import { FormRow } from '@/shared/ui/FormRow';
import { Icon } from '@/shared/ui/Icon';
import { TextField } from '@/shared/ui/TextField';

import { CATEGORY_ICONS, categoryFormSchema, type CategoryFormValues } from '../model';

interface CategoryFormProps {
  defaultValues: CategoryFormValues;
  /** Names of the other categories; a new name must differ from all of them. */
  otherNames: readonly string[];
  mode: 'create' | 'edit';
  submitLabel: string;
  onSubmit: (values: CategoryFormValues) => void;
}

export function CategoryForm({
  defaultValues,
  otherNames,
  mode,
  submitLabel,
  onSubmit,
}: CategoryFormProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();
  const schema = useMemo(() => categoryFormSchema(otherNames), [otherNames]);
  const { control, handleSubmit, formState } = useForm<CategoryFormValues>({
    resolver: zodResolver(schema),
    defaultValues,
  });
  // The icon grid previews the chosen color, so the tile looks like it will in the form.
  const color = useWatch({ control, name: 'color' });
  const tokens = theme.colors.user[color];
  const { errors } = formState;

  return (
    <View style={styles.form}>
      <FormRow label={t('category.name')} error={errorText(errors.name?.message)}>
        <Controller
          control={control}
          name="name"
          render={({ field }) => (
            <TextField
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              placeholder={t('category.namePlaceholder')}
              autoFocus={mode === 'create'}
              maxLength={24}
              invalid={errors.name !== undefined}
              accessibilityLabel={t('category.name')}
            />
          )}
        />
      </FormRow>

      <FormRow label={t('category.color')}>
        <Controller
          control={control}
          name="color"
          render={({ field }) => <ColorPicker value={field.value} onChange={field.onChange} />}
        />
      </FormRow>

      <FormRow label={t('category.icon')}>
        <Controller
          control={control}
          name="icon"
          render={({ field }) => (
            <View style={styles.icons} accessibilityRole="radiogroup">
              {CATEGORY_ICONS.map((icon, index) => {
                const selected = icon === field.value;
                return (
                  <Pressable
                    key={icon}
                    onPress={() => field.onChange(icon)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    accessibilityLabel={t('category.iconA11y', {
                      n: index + 1,
                      total: CATEGORY_ICONS.length,
                    })}
                    style={styles.cell}
                  >
                    <View style={[styles.ring, selected && styles.ringSelected]}>
                      <View
                        style={[
                          styles.tile,
                          // Pale tiles like the expense form; the chosen one in the category colour.
                          { backgroundColor: selected ? tokens.tint : theme.colors.background },
                        ]}
                      >
                        <Icon
                          name={icon}
                          size={22}
                          color={selected ? tokens.onTint : theme.colors.textSecondary}
                        />
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
        />
      </FormRow>

      <Button label={submitLabel} onPress={handleSubmit(onSubmit)} />
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  form: { gap: t.spacing.xl, paddingTop: t.spacing.sm },
  // Six per row; the same ring-and-tile shape as the category grid in the expense form.
  icons: { flexDirection: 'row', flexWrap: 'wrap', rowGap: t.spacing.sm },
  cell: { width: `${100 / 6}%`, alignItems: 'center' },
  ring: { padding: 2, borderRadius: t.radius.sm + 2, borderWidth: 2, borderColor: 'transparent' },
  ringSelected: { borderColor: t.colors.ink },
  tile: {
    width: 44,
    height: 44,
    borderRadius: t.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
