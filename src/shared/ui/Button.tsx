import { ActivityIndicator, Pressable, View } from 'react-native';

import { makeStyles, useTheme } from '@/shared/theme';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

interface ButtonProps {
  label: string;
  onPress: () => void;
  /** One primary button per screen; everything else is secondary; `danger` for deleting. */
  variant?: 'primary' | 'secondary' | 'danger';
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  loading = false,
  disabled = false,
}: ButtonProps) {
  const theme = useTheme();
  const styles = useStyles();
  const isPrimary = variant === 'primary';
  const contentColor = isPrimary
    ? theme.colors.onAccent
    : variant === 'danger'
      ? theme.colors.danger
      : theme.colors.accentPressed;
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
        isPrimary ? styles.primary : styles.secondary,
        pressed && (isPrimary ? styles.primaryPressed : styles.secondaryPressed),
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
            weight="medium"
            numberOfLines={1}
            adjustsFontSizeToFit
            style={{ color: contentColor }}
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
    minHeight: 52,
    borderRadius: t.radius.md,
    paddingHorizontal: t.spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm },
  primary: { backgroundColor: t.colors.accent },
  primaryPressed: { backgroundColor: t.colors.accentPressed },
  // Darker than the screen so it reads as a button on the gray background and inside white cards.
  secondary: { backgroundColor: t.colors.surfacePressed },
  secondaryPressed: { backgroundColor: t.colors.border },
  inactive: { opacity: 0.5 },
}));
