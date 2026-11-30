import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import type { IsoDate } from '@/shared/lib/dates';
import { makeStyles, useTheme } from '@/shared/theme';

import { AppText } from './AppText';
import { BottomSheet } from './BottomSheet';
import { Icon } from './Icon';

interface MonthPickerProps {
  visible: boolean;
  title: string;
  /** Any day of the month on screen. */
  value: IsoDate;
  today: IsoDate;
  /** Year of the first expense; the year arrows show only when it's before this year. */
  firstYear: number;
  /** The first day of the picked month. */
  onChange: (month: IsoDate) => void;
  onClose: () => void;
}

const MONTHS = Array.from({ length: 12 }, (_, i) => i);

/**
 * A year with ‹ › and its twelve months as a 3×4 grid. Months after the current one are
 * disabled; there is nothing to show there yet. Mount it with a key per opening, so each one
 * starts on the year of the month on screen.
 */
export function MonthPicker({
  visible,
  title,
  value,
  today,
  firstYear,
  onChange,
  onClose,
}: MonthPickerProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();
  const thisYear = Number(today.slice(0, 4));
  const thisMonth = Number(today.slice(5, 7)) - 1;
  const [year, setYear] = useState(Number(value.slice(0, 4)));

  const selectedYear = Number(value.slice(0, 4));
  const selectedMonth = Number(value.slice(5, 7)) - 1;
  const canGoNext = year < thisYear;
  const canGoBack = year > firstYear;
  // All expenses in this year: no years to switch between, so no year row at all.
  const showYears = firstYear < thisYear;

  return (
    <BottomSheet visible={visible} title={title} onClose={onClose}>
      {showYears && (
        <View style={styles.yearRow}>
          <Pressable
            onPress={() => canGoBack && setYear(year - 1)}
            disabled={!canGoBack}
            accessibilityRole="button"
            accessibilityLabel={String(year - 1)}
            accessibilityState={{ disabled: !canGoBack }}
            hitSlop={8}
            style={({ pressed }) => [styles.arrow, pressed && styles.pressed]}
          >
            <Icon
              name="chevron-left"
              size={24}
              color={canGoBack ? theme.colors.textPrimary : theme.colors.border}
            />
          </Pressable>
          <AppText variant="title" weight="bold" accessibilityRole="header">
            {year}
          </AppText>
          <Pressable
            onPress={() => canGoNext && setYear(year + 1)}
            disabled={!canGoNext}
            accessibilityRole="button"
            accessibilityLabel={String(year + 1)}
            accessibilityState={{ disabled: !canGoNext }}
            hitSlop={8}
            style={({ pressed }) => [styles.arrow, pressed && styles.pressed]}
          >
            <Icon
              name="chevron-right"
              size={24}
              color={canGoNext ? theme.colors.textPrimary : theme.colors.border}
            />
          </Pressable>
        </View>
      )}
      <View style={styles.grid}>
        {MONTHS.map((m) => {
          const future = year > thisYear || (year === thisYear && m > thisMonth);
          const selected = year === selectedYear && m === selectedMonth;
          const label = t(`months.nominative.${String(m) as '0'}`);
          return (
            <View key={m} style={styles.cell}>
              <Pressable
                onPress={() => onChange(`${year}-${String(m + 1).padStart(2, '0')}-01` as IsoDate)}
                disabled={future}
                accessibilityRole="button"
                accessibilityLabel={`${label} ${year}`}
                accessibilityState={{ selected, disabled: future }}
                style={({ pressed }) => [
                  styles.month,
                  selected && styles.monthSelected,
                  pressed && !selected && styles.pressed,
                ]}
              >
                <AppText
                  variant="body"
                  weight={selected ? 'semibold' : 'medium'}
                  tone={selected ? 'onInk' : future ? 'muted' : 'primary'}
                  style={future && styles.future}
                >
                  {label}
                </AppText>
              </Pressable>
            </View>
          );
        })}
      </View>
    </BottomSheet>
  );
}

const useStyles = makeStyles((t) => ({
  yearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: t.spacing.md,
  },
  arrow: {
    width: t.hitTarget,
    height: t.hitTarget,
    borderRadius: t.hitTarget / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.colors.background,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4, rowGap: 8 },
  cell: { width: '33.333%', paddingHorizontal: 4 },
  month: {
    minHeight: 48,
    borderRadius: t.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.colors.background,
  },
  monthSelected: { backgroundColor: t.colors.ink },
  pressed: { backgroundColor: t.colors.surfacePressed },
  future: { opacity: 0.45 },
}));
