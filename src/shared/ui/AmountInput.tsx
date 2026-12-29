import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  type TextInputInstance,
} from 'react-native';

import { HERO_FONT_SIZE, heroFontSize } from '@/shared/lib/amountSize';
import { makeStyles, useTheme } from '@/shared/theme';

import { AppText } from './AppText';
import { useOnSheet } from './Sheet';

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
  /**
   * Hero only: the amount is typed on the in-app `Keypad`, so there is no system input; the
   * field just shows the value with a blinking caret.
   */
  keypad?: boolean;
  /** Keypad mode: tapping the amount, e.g. to put the system keyboard away. */
  onPress?: () => void;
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
  keypad = false,
  onPress,
}: AmountInputProps) {
  const theme = useTheme();
  const styles = useStyles();
  const input = useRef<TextInputInstance>(null);
  const [focused, setFocused] = useState(false);
  const [blink] = useState(() => new Animated.Value(1));
  const onSheet = useOnSheet();
  const hero = size === 'hero';
  const showCaret = hero && (focused || keypad);
  const fontSize = heroFontSize(value, useWindowDimensions());
  const scale = fontSize / HERO_FONT_SIZE;
  const digits = { fontSize, letterSpacing: -2.5 * scale };
  const caretSize = { height: 50 * scale };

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
        style={[styles.field, onSheet && styles.fieldSheet, invalid && styles.invalid]}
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

  if (keypad) {
    return (
      <Pressable
        onPress={onPress}
        style={[styles.hero, invalid && styles.invalid]}
        accessible
        accessibilityLabel={accessibilityLabel}
        accessibilityValue={{ text: value ? `${value} ${currency}` : `0 ${currency}` }}
      >
        <View style={styles.heroRow}>
          <Text style={[styles.heroText, digits, !value && styles.heroPlaceholder]}>
            {value || '0'}
          </Text>
          <Animated.View style={[styles.caret, caretSize, { opacity: blink }]} />
          <AppText variant="title" tone="muted" style={styles.heroCurrency}>
            {currency}
          </AppText>
        </View>
      </Pressable>
    );
  }

  // Hero: the native caret on Android spans the whole 56 pt line box and can't be resized,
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
        <Text style={[styles.heroText, digits]}>{value || '​'}</Text>
        {/* A childless view's baseline is its bottom edge, so it stands on the digits' baseline. */}
        <Animated.View style={[styles.caret, caretSize, { opacity: showCaret ? blink : 0 }]} />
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
    // No underline in v2; it only shows, in red, when the amount is invalid.
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
  },
  heroText: {
    // Size and letter spacing come from heroFontSize.
    fontFamily: t.font.family['700'],
    color: t.colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  caret: {
    // As tall as the digits (caretSize), dipping slightly below the baseline.
    width: 2,
    marginLeft: 2,
    borderRadius: 1,
    transform: [{ translateY: 3 }],
    backgroundColor: t.colors.accent,
  },
  heroCurrency: { marginLeft: t.spacing.sm, fontSize: 22 },
  heroPlaceholder: { color: t.colors.borderStrong },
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
  fieldSheet: { backgroundColor: t.colors.background, borderColor: t.colors.background },
  fieldPrefix: { fontSize: 24 },
  fieldText: {
    flex: 1,
    fontSize: 24,
    fontFamily: t.font.family['500'],
    color: t.colors.textPrimary,
    fontVariant: ['tabular-nums'],
    padding: 0,
  },
  invalid: { borderColor: t.colors.danger, borderBottomColor: t.colors.danger },
}));
