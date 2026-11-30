import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable } from 'react-native';

import { formatDayMonth } from '@/shared/i18n';
import { appLocale } from '@/shared/lib/locale';
import { dayLabel, parseIsoDate, today, toIsoDate, type IsoDate } from '@/shared/lib/dates';
import { makeStyles, useTheme } from '@/shared/theme';

import { AppText } from './AppText';
import { BottomSheet } from './BottomSheet';
import { Chip } from './Chip';
import { Icon } from './Icon';
import { useOnSheet } from './Sheet';

interface DateRowProps {
  value: IsoDate;
  onChange: (date: IsoDate) => void;
  /** Expenses can't be in the future; recurring payments and due dates can. */
  allowFuture?: boolean;
  accessibilityLabel: string;
  /** `pill`: a compact «Сегодня» pill for a sheet header, as in the expense form. */
  /** `chip`: a choice chip among others, like the due date of a debt. */
  variant?: 'row' | 'pill' | 'chip';
  /** Chip only: shown dark with the date when chosen, else `emptyLabel`. */
  selected?: boolean;
  emptyLabel?: string;
}

/**
 * «Сегодня, 29 ноября». Opens the system date dialog on Android and an inline iOS calendar in a
 * bottom sheet on iPhone; picking a day closes it.
 */
export function DateRow({
  value,
  onChange,
  allowFuture = false,
  accessibilityLabel,
  variant = 'row',
  selected = false,
  emptyLabel,
}: DateRowProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();
  const onSheet = useOnSheet();

  const label = (() => {
    const kind = dayLabel(value, today());
    const date = formatDayMonth(value);
    if (kind.kind === 'today') return t('expense.dateWithDay', { day: t('date.today'), date });
    if (kind.kind === 'yesterday')
      return t('expense.dateWithDay', { day: t('date.yesterday'), date });
    return date;
  })();

  const [iosOpen, setIosOpen] = useState(false);
  const maximumDate = allowFuture ? undefined : new Date();
  const open = () => {
    if (Platform.OS !== 'android') return setIosOpen(true);
    DateTimePickerAndroid.open({
      value: parseIsoDate(value),
      mode: 'date',
      maximumDate,
      onChange: (event, date) => {
        if (event.type === 'set' && date) onChange(toIsoDate(date));
      },
    });
  };

  const iosSheet =
    Platform.OS === 'ios' ? (
      <BottomSheet visible={iosOpen} title={accessibilityLabel} onClose={() => setIosOpen(false)}>
        <DateTimePicker
          value={parseIsoDate(value)}
          mode="date"
          display="inline"
          maximumDate={maximumDate}
          locale={appLocale()}
          accentColor={theme.colors.accent}
          themeVariant="light"
          onChange={(event, date) => {
            if (event.type !== 'set' || !date) return;
            onChange(toIsoDate(date));
            setIosOpen(false);
          }}
        />
      </BottomSheet>
    ) : null;

  if (variant === 'chip') {
    return (
      <>
        <Chip
          label={selected ? formatDayMonth(value) : (emptyLabel ?? formatDayMonth(value))}
          selected={selected}
          trailingIcon="chevron-down"
          onPress={open}
        />
        {iosSheet}
      </>
    );
  }

  if (variant === 'pill') {
    const kind = dayLabel(value, today()).kind;
    const short =
      kind === 'today'
        ? t('date.today')
        : kind === 'yesterday'
          ? t('date.yesterday')
          : formatDayMonth(value);
    return (
      <>
        <Pressable
          onPress={open}
          accessibilityRole="button"
          accessibilityLabel={`${accessibilityLabel}: ${label}`}
          hitSlop={4}
          style={({ pressed }) => [styles.pill, pressed && styles.pillPressed]}
        >
          <Icon name="calendar-blank-outline" size={16} color={theme.colors.textPrimary} />
          <AppText variant="footnote" weight="medium" style={styles.pillLabel}>
            {short}
          </AppText>
        </Pressable>
        {iosSheet}
      </>
    );
  }

  return (
    <>
      <Pressable
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={`${accessibilityLabel}: ${label}`}
        style={({ pressed }) => [styles.row, onSheet && styles.sheet, pressed && styles.pressed]}
      >
        <Icon name="calendar-blank-outline" color={theme.colors.textSecondary} />
        <AppText variant="bodyLarge" style={styles.label}>
          {label}
        </AppText>
        <Icon name="chevron-right" color={theme.colors.textMuted} />
      </Pressable>
      {iosSheet}
    </>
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
  sheet: { backgroundColor: t.colors.background, borderColor: t.colors.background },
  pressed: { backgroundColor: t.colors.surfacePressed },
  label: { flex: 1 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.background,
  },
  pillPressed: { backgroundColor: t.colors.surfacePressed },
  pillLabel: { fontSize: 14 },
}));
