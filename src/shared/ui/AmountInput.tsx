import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, Text, TextInput, View, type TextInputInstance } from 'react-native';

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
  /** Muted mark before a field amount, e.g. «≈» while it is an estimate. */
  prefix?: string;
  accessibilityLabel: string;
}

export function AmountInput({
  value,
  onChangeText,
  currency,
  size = 'field',
  autoFocus,
  invalid = false,
  prefix,
  accessibilityLabel,
}: AmountInputProps) {
  const theme = useTheme();
  const styles = useStyles();
  const input = useRef<TextInputInstance>(null);
  const [focused, setFocused] = useState(false);
  const [blink] = useState(() => new Animated.Value(1));
  const hero = size === 'hero';
  const showCaret = hero && focused;

  useEffect(() => {
    if (!showCaret) return;
    blink.setValue(1);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(blink, { toValue: 0, duration: 0, delay: 530, useNativeDriver: true }),
        Animated.timing(blink, { toValue: 1, duration: 0, delay: 530, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
    // Restart on each keystroke so the caret stays solid while typing, like a native one.
  }, [showCaret, blink, value]);

  if (!hero) {
    return (
      <Pressable
        onPress={() => input.current?.focus()}
        style={[styles.field, invalid && styles.invalid]}
        accessible={false}
      >
        {prefix ? (
          <AppText variant="bodyLarge" tone="muted" style={styles.fieldPrefix}>
            {prefix}
          </AppText>
        ) : null}
        <TextInput
          ref={input}
          value={value}
          onChangeText={onChangeText}
          keyboardType="decimal-pad"
          placeholder="0"
          placeholderTextColor={theme.colors.textMuted}
          selectionColor={theme.colors.accent}
          autoFocus={autoFocus}
          accessibilityLabel={accessibilityLabel}
          style={styles.fieldText}
        />
        <AppText variant="bodyLarge" tone="muted">
          {currency}
        </AppText>
      </Pressable>
    );
  }

  // Hero: the native caret on Android spans the whole 48 pt line box and can't be resized,
  // so the real TextInput is an invisible layer that only takes keystrokes, and the amount,
  // caret and currency are drawn as one baseline-aligned row. Neither platform delivers taps to
  // a fully transparent view, so the field itself is the tap target and focuses the input.
  return (
    <Pressable
      onPress={() => input.current?.focus()}
      style={[styles.hero, invalid && styles.invalid]}
      accessible={false}
    >
      <View style={styles.heroRow} importantForAccessibility="no-hide-descendants">
        {/* A zero-width space keeps the line height and baseline while the field is empty. */}
        <Text style={styles.heroText}>{value || '​'}</Text>
        {/* A childless view's baseline is its bottom edge, so it stands on the digits' baseline. */}
        <Animated.View style={[styles.caret, { opacity: showCaret ? blink : 0 }]} />
        <AppText variant="title" tone="muted" style={styles.heroCurrency}>
          {currency}
        </AppText>
      </View>
      <TextInput
        ref={input}
        value={value}
        onChangeText={onChangeText}
        keyboardType="decimal-pad"
        caretHidden
        contextMenuHidden
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        autoFocus={autoFocus}
        accessibilityLabel={accessibilityLabel}
        style={styles.hiddenInput}
        pointerEvents="none"
      />
    </Pressable>
  );
}

const useStyles = makeStyles((t) => ({
  hero: {
    alignSelf: 'center',
    minWidth: 160,
    paddingVertical: t.spacing.sm,
    borderBottomWidth: 2,
    borderBottomColor: t.colors.accent,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
  },
  heroText: {
    fontSize: 48,
    fontWeight: t.font.weight.semibold,
    color: t.colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  caret: {
    // About the digit height of a 48 pt font, dipping slightly below the baseline.
    width: 2,
    height: 38,
    marginLeft: 2,
    borderRadius: 1,
    transform: [{ translateY: 3 }],
    backgroundColor: t.colors.accent,
  },
  heroCurrency: { marginLeft: t.spacing.sm },
  // Invisible but focusable from code; taps go to the field around it.
  hiddenInput: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0,
    color: 'transparent',
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.spacing.sm,
    minHeight: 60,
    borderRadius: t.radius.md,
    backgroundColor: t.colors.surface,
    paddingHorizontal: t.spacing.lg,
    borderWidth: 1,
    // White with a visible outline, so a field reads both on the warm screen and on white sheets.
    borderColor: t.colors.borderStrong,
  },
  fieldPrefix: { fontSize: 24 },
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
