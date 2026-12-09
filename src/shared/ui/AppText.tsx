import { StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';

import { makeStyles, useTheme, type Theme } from '@/shared/theme';

type Variant =
  'display' | 'screenTitle' | 'title' | 'amount' | 'bodyLarge' | 'body' | 'footnote' | 'caption';

type Tone =
  | 'primary'
  | 'secondary'
  | 'muted'
  | 'accent'
  | 'onAccent'
  | 'onAccentMuted'
  | 'onInk'
  | 'onInkMuted'
  | 'danger';

interface AppTextProps extends TextProps {
  variant?: Variant;
  tone?: Tone;
  weight?: keyof Theme['font']['weight'];
}

const toneColor = (t: Theme, tone: Tone): string =>
  ({
    primary: t.colors.textPrimary,
    secondary: t.colors.textSecondary,
    muted: t.colors.textMuted,
    accent: t.colors.accent,
    onAccent: t.colors.onAccent,
    onAccentMuted: t.colors.onAccentMuted,
    onInk: t.colors.onInk,
    onInkMuted: t.colors.onInkMuted,
    danger: t.colors.danger,
  })[tone];

/** The only text component screens use, so type sizes stay on the scale. */
export function AppText({
  variant = 'body',
  tone = 'primary',
  weight,
  style,
  ...rest
}: AppTextProps) {
  const theme = useTheme();
  const styles = useStyles();
  const flat = StyleSheet.flatten([
    styles[variant],
    { color: toneColor(theme, tone) },
    weight && { fontWeight: theme.font.weight[weight] },
    style,
  ]);
  return <Text {...rest} style={withFontFamily(theme, flat ?? {})} />;
}

/**
 * Onest ships one family per weight, and Android ignores `fontWeight` on custom fonts, so the
 * weight picks the family and `fontWeight` is dropped.
 */
export function withFontFamily(theme: Theme, style: TextStyle): TextStyle {
  const weight = style.fontWeight;
  const key = weight === '500' || weight === '600' || weight === '700' ? weight : '400';
  return { ...style, fontFamily: theme.font.family[key], fontWeight: undefined };
}

const useStyles = makeStyles((t) => ({
  display: {
    fontSize: t.font.size.display,
    // A little taller than the font: at exactly its size iOS clips the tops of the digits.
    lineHeight: Math.round(t.font.size.display * 1.2),
    fontWeight: t.font.weight.bold,
    letterSpacing: -2,
    fontVariant: ['tabular-nums'],
  },
  screenTitle: {
    fontSize: t.font.size.screenTitle,
    lineHeight: t.font.size.screenTitle * 1.2,
    fontWeight: t.font.weight.bold,
    letterSpacing: -0.5,
  },
  title: {
    fontSize: t.font.size.title,
    lineHeight: t.font.size.title * 1.3,
    fontWeight: t.font.weight.semibold,
  },
  amount: {
    fontSize: t.font.size.amount,
    lineHeight: t.font.size.amount * 1.3,
    fontWeight: t.font.weight.semibold,
    fontVariant: ['tabular-nums'],
  },
  bodyLarge: { fontSize: t.font.size.bodyLarge, lineHeight: t.font.size.bodyLarge * 1.4 },
  body: { fontSize: t.font.size.body, lineHeight: t.font.size.body * 1.4 },
  footnote: { fontSize: t.font.size.footnote, lineHeight: t.font.size.footnote * 1.4 },
  caption: { fontSize: t.font.size.caption, lineHeight: t.font.size.caption * 1.4 },
}));
