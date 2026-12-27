import * as Haptics from 'expo-haptics';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, useWindowDimensions, View } from 'react-native';

import { isCompactHeight } from '@/shared/lib/amountSize';
import type { KeypadKey } from '@/shared/lib/keypad';
import { formatDecimalInput } from '@/shared/lib/money';
import { makeStyles, PRESSED_LIFT, useTheme } from '@/shared/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

interface KeypadProps {
  onKey: (key: KeypadKey) => void;
  /** Long press on backspace. */
  onClear: () => void;
  /** Whole currencies like RSD get no decimal key. */
  allowDecimal: boolean;
}

const ROWS: readonly (readonly KeypadKey[])[] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['decimal', '0', 'back'],
];

/**
 * Number pad for the amount, always on screen in the expense form, so entering a sum never
 * waits for the system keyboard. Each key gives a light tick.
 */
export const Keypad = memo(function Keypad({ onKey, onClear, allowDecimal }: KeypadProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();
  const keyHeight = { height: isCompactHeight(useWindowDimensions().height) ? 40 : 46 };
  // «,» or «.» as the language writes it.
  const decimalMark = formatDecimalInput(1.5).charAt(1);

  const press = (key: KeypadKey) => {
    void Haptics.selectionAsync();
    onKey(key);
  };

  return (
    <View style={styles.pad}>
      {ROWS.map((row, i) => (
        <View key={i} style={styles.row}>
          {row.map((key) => {
            if (key === 'decimal' && !allowDecimal)
              return <View key={key} style={[styles.key, keyHeight]} />;
            const label =
              key === 'back' ? t('keypad.delete') : key === 'decimal' ? decimalMark : key;
            return (
              <Pressable
                key={key}
                onPress={() => press(key)}
                onLongPress={
                  key === 'back'
                    ? () => {
                        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                        onClear();
                      }
                    : undefined
                }
                accessibilityRole="keyboardkey"
                accessibilityLabel={label}
                style={({ pressed }) => [
                  styles.key,
                  keyHeight,
                  styles.face,
                  pressed && styles.pressed,
                ]}
              >
                {key === 'back' ? (
                  <Icon name="backspace-outline" size={24} color={theme.colors.textPrimary} />
                ) : (
                  <AppText variant="title" weight="medium" style={styles.digit}>
                    {label}
                  </AppText>
                )}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
});

const useStyles = makeStyles((t) => ({
  pad: { gap: t.spacing.sm },
  row: { flexDirection: 'row', gap: t.spacing.sm },
  key: { flex: 1 },
  face: {
    borderRadius: t.radius.sm,
    backgroundColor: t.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: PRESSED_LIFT,
  digit: { fontSize: 22, lineHeight: 28 },
}));
