import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import type { CurrencyCode } from '@/shared/lib/currency';
import { makeStyles } from '@/shared/theme';

import { Chip } from './Chip';
import { CurrencyPicker } from './CurrencyPicker';

interface CurrencyChipsProps {
  /** «Мои валюты» from settings, base currency first (FR-025b). */
  myCurrencies: readonly CurrencyCode[];
  value: CurrencyCode;
  onChange: (currency: CurrencyCode) => void;
  /** Centre the chips, e.g. under the big amount. */
  centered?: boolean;
  /** Grey idle chips for a white sheet. */
  onSheet?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** The user's own currencies as chips, every other currency behind «Другая». */
export function CurrencyChips({
  myCurrencies,
  value,
  onChange,
  centered = false,
  onSheet = false,
  style,
}: CurrencyChipsProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const [pickerOpen, setPickerOpen] = useState(false);

  // A currency picked from «Другая» shows up as its own selected chip.
  const shown = myCurrencies.includes(value) ? myCurrencies : [...myCurrencies, value];

  return (
    <View style={[styles.row, centered && styles.centered, style]}>
      {shown.map((code) => (
        <Chip
          key={code}
          label={code}
          selected={code === value}
          onPress={() => onChange(code)}
          onSheet={onSheet}
        />
      ))}
      <Chip
        onSheet={onSheet}
        label={t('common.other')}
        trailingIcon="chevron-down"
        onPress={() => setPickerOpen(true)}
      />
      <CurrencyPicker
        visible={pickerOpen}
        selected={value}
        onSelect={onChange}
        onClose={() => setPickerOpen(false)}
      />
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm },
  centered: { justifyContent: 'center' },
}));
