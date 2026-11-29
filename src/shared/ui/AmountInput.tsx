import { useRef } from 'react';
import { Pressable, TextInput, type TextInputInstance } from 'react-native';

import { makeStyles, useTheme } from '@/shared/theme';

import { AppText } from './AppText';

interface AmountInputProps {
  value: string;
  onChangeText: (text: string) => void;
  /** Currency code shown after the number; it changes with the selected wallet. */
  currency: string;
  /** Big centered amount for the expense form; compact left-aligned field elsewhere. */
  size?: 'hero' | 'field';
  autoFocus?: boolean;
  invalid?: boolean;
  accessibilityLabel: string;
}

export function AmountInput({
  value,
  onChangeText,
  currency,
  size = 'field',
  autoFocus,
  invalid = false,
  accessibilityLabel,
}: AmountInputProps) {
  const theme = useTheme();
  const styles = useStyles();
  const input = useRef<TextInputInstance>(null);
  const hero = size === 'hero';

  return (
    // Tapping anywhere on the field focuses the input, including on the currency label.
    <Pressable
      onPress={() => input.current?.focus()}
      style={[hero ? styles.hero : styles.field, invalid && styles.invalid]}
      accessible={false}
    >
      <TextInput
        ref={input}
        value={value}
        onChangeText={onChangeText}
        keyboardType="decimal-pad"
        placeholder="0"
        // The hero placeholder is pale so it never reads as an entered «0».
        placeholderTextColor={hero ? theme.colors.borderStrong : theme.colors.textMuted}
        // A caret drawn through 48 pt digits looks broken; the underline marks the field.
        caretHidden={hero}
        selectionColor={theme.colors.accent}
        autoFocus={autoFocus}
        accessibilityLabel={accessibilityLabel}
        style={hero ? styles.heroText : styles.fieldText}
      />
      <AppText variant={hero ? 'title' : 'bodyLarge'} tone="muted">
        {currency}
      </AppText>
    </Pressable>
  );
}

const useStyles = makeStyles((t) => ({
  hero: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: t.spacing.sm,
    paddingVertical: t.spacing.sm,
    borderBottomWidth: 2,
    borderBottomColor: t.colors.accent,
    alignSelf: 'center',
    minWidth: 160,
  },
  heroText: {
    fontSize: 48,
    fontWeight: t.font.weight.semibold,
    color: t.colors.textPrimary,
    fontVariant: ['tabular-nums'],
    padding: 0,
    textAlign: 'center',
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.spacing.sm,
    minHeight: 60,
    borderRadius: t.radius.md,
    backgroundColor: t.colors.surfaceMuted,
    paddingHorizontal: t.spacing.lg,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  fieldText: {
    flex: 1,
    fontSize: 24,
    fontWeight: t.font.weight.medium,
    color: t.colors.textPrimary,
    fontVariant: ['tabular-nums'],
    padding: 0,
  },
  invalid: { borderColor: t.colors.danger, borderBottomColor: t.colors.danger },
}));
