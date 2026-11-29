import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useTranslation } from 'react-i18next';
import { Pressable } from 'react-native';

import { formatDayMonth } from '@/shared/i18n';
import { dayLabel, parseIsoDate, today, toIsoDate, type IsoDate } from '@/shared/lib/dates';
import { makeStyles, useTheme } from '@/shared/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

interface DateRowProps {
  value: IsoDate;
  onChange: (date: IsoDate) => void;
  /** Expenses can't be in the future; recurring payments and due dates can. */
  allowFuture?: boolean;
  accessibilityLabel: string;
}

/** «Сегодня, 29 ноября»; opens the system date picker (Android first, per the constitution). */
export function DateRow({
  value,
  onChange,
  allowFuture = false,
  accessibilityLabel,
}: DateRowProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();

  const label = (() => {
    const kind = dayLabel(value, today());
    const date = formatDayMonth(value);
    if (kind.kind === 'today') return t('expense.dateWithDay', { day: t('date.today'), date });
    if (kind.kind === 'yesterday')
      return t('expense.dateWithDay', { day: t('date.yesterday'), date });
    return date;
  })();

  const open = () =>
    DateTimePickerAndroid.open({
      value: parseIsoDate(value),
      mode: 'date',
      maximumDate: allowFuture ? undefined : new Date(),
      onChange: (event, date) => {
        if (event.type === 'set' && date) onChange(toIsoDate(date));
      },
    });

  return (
    <Pressable
      onPress={open}
      accessibilityRole="button"
      accessibilityLabel={`${accessibilityLabel}: ${label}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Icon name="calendar-blank-outline" color={theme.colors.textSecondary} />
      <AppText variant="bodyLarge" style={styles.label}>
        {label}
      </AppText>
      <Icon name="chevron-right" color={theme.colors.textMuted} />
    </Pressable>
  );
}

const useStyles = makeStyles((t) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.spacing.md,
    minHeight: 52,
    paddingHorizontal: t.spacing.lg,
    borderRadius: t.radius.md,
    // Same as a text field: white with an outline, visible on the warm screen.
    backgroundColor: t.colors.surface,
    borderWidth: 1,
    borderColor: t.colors.borderStrong,
  },
  pressed: { backgroundColor: t.colors.surfacePressed },
  label: { flex: 1 },
}));
