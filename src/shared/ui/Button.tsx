import { ActivityIndicator, Pressable, View } from 'react-native';

import { makeStyles, useTheme } from '@/shared/theme';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

type Variant = 'primary' | 'secondary' | 'danger' | 'destructive' | 'success';

interface ButtonProps {
  label: string;
  onPress: () => void;
  /**
   * Only the main action of a view gets a fill: `primary` (accent) or, in a delete dialog,
   * `destructive` (red). `secondary` and `danger` are text buttons in accent and red, with no
   * plate behind them. `success` is a green tint for good outcomes like «Вернули».
   */
  variant?: Variant;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  /** `compact` (44) for a button inside a card, like «Долг отдан» on a debt. */
  size?: 'regular' | 'compact';
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  loading = false,
  disabled = false,
  size = 'regular',
}: ButtonProps) {
  const theme = useTheme();
  const styles = useStyles();
  const c = theme.colors;
  const look: Record<Variant, { color: string; rest: object; pressed: object }> = {
    primary: { color: c.onAccent, rest: styles.primary, pressed: styles.primaryPressed },
    secondary: { color: c.accent, rest: styles.text, pressed: styles.secondaryPressed },
    danger: { color: c.danger, rest: styles.text, pressed: styles.dangerPressed },
    destructive: {
      color: c.onAccent,
      rest: styles.destructive,
      pressed: styles.destructivePressed,
    },
    success: { color: c.success, rest: styles.success, pressed: styles.successPressed },
  };
  const { color: contentColor, rest, pressed: pressedStyle } = look[variant];
  const inactive = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        size === 'compact' && styles.compact,
        rest,
        pressed && pressedStyle,
        inactive && styles.inactive,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={contentColor} />
      ) : (
        <View style={styles.row}>
          {icon && <Icon name={icon} color={contentColor} />}
          <AppText
            variant="bodyLarge"
            weight="semibold"
            numberOfLines={1}
            adjustsFontSizeToFit
            // With adjustsFontSizeToFit, Android can give the text a wider box than its glyphs
            // and draw them at its left edge; centring inside the box keeps the label centred.
            style={[styles.label, { color: contentColor }]}
          >
            {label}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

const useStyles = makeStyles((t) => ({
  base: {
    // Pill buttons, 54 high, as «Добавить трату» in kanga-redesign.pen.
    minHeight: 54,
    borderRadius: t.radius.pill,
    paddingHorizontal: t.spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compact: { minHeight: t.hitTarget },
  row: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm },
  label: { textAlign: 'center', flexShrink: 1, fontSize: 17 },
  primary: { backgroundColor: t.colors.accent },
  primaryPressed: { backgroundColor: t.colors.accentPressed },
  // Text buttons: no plate at rest, a tint of their own colour while pressed.
  text: { backgroundColor: 'transparent' },
  secondaryPressed: { backgroundColor: t.colors.accentTint },
  dangerPressed: { backgroundColor: t.colors.dangerTint },
  destructive: { backgroundColor: t.colors.danger },
  destructivePressed: { backgroundColor: t.colors.dangerPressed },
  success: { backgroundColor: t.colors.successTint },
  successPressed: { backgroundColor: t.colors.successTintPressed },
  inactive: { opacity: 0.5 },
}));
