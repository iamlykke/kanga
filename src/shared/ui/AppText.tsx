import { Text, type TextProps } from 'react-native';

import { makeStyles, useTheme, type Theme } from '@/shared/theme';

type Variant =
  'display' | 'screenTitle' | 'title' | 'amount' | 'bodyLarge' | 'body' | 'footnote' | 'caption';

type Tone = 'primary' | 'secondary' | 'muted' | 'accent' | 'onAccent' | 'onAccentMuted' | 'danger';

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
  return (
    <Text
      {...rest}
      style={[
        styles[variant],
        { color: toneColor(theme, tone) },
        weight && { fontWeight: theme.font.weight[weight] },
        style,
      ]}
    />
  );
}

const useStyles = makeStyles((t) => ({
  display: {
    fontSize: t.font.size.display,
    lineHeight: t.font.size.display * 1.15,
    fontWeight: t.font.weight.semibold,
    fontVariant: ['tabular-nums'],
  },
  screenTitle: {
    fontSize: t.font.size.screenTitle,
    lineHeight: t.font.size.screenTitle * 1.25,
    fontWeight: t.font.weight.medium,
  },
  title: {
    fontSize: t.font.size.title,
    lineHeight: t.font.size.title * 1.3,
    fontWeight: t.font.weight.medium,
  },
  amount: {
    fontSize: t.font.size.amount,
    lineHeight: t.font.size.amount * 1.3,
    fontWeight: t.font.weight.medium,
    fontVariant: ['tabular-nums'],
  },
  bodyLarge: { fontSize: t.font.size.bodyLarge, lineHeight: t.font.size.bodyLarge * 1.4 },
  body: { fontSize: t.font.size.body, lineHeight: t.font.size.body * 1.4 },
  footnote: { fontSize: t.font.size.footnote, lineHeight: t.font.size.footnote * 1.4 },
  caption: { fontSize: t.font.size.caption, lineHeight: t.font.size.caption * 1.4 },
}));
