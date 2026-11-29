import { Pressable } from 'react-native';

import { makeStyles, useTheme } from '@/shared/theme';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

interface FabProps {
  accessibilityLabel: string;
  onPress: () => void;
  icon?: IconName;
  /** Shown next to the icon; the button becomes a pill. Without it, a round icon button. */
  label?: string;
}

/** Floating button above the tab bar: the fastest way to the screen's most common action. */
export function Fab({ accessibilityLabel, onPress, icon = 'plus', label }: FabProps) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        styles.fab,
        label ? styles.pill : styles.round,
        pressed && styles.pressed,
      ]}
    >
      <Icon name={icon} size={label ? 22 : 28} color={theme.colors.onAccent} />
      {label ? (
        <AppText variant="bodyLarge" weight="medium" tone="onAccent">
          {label}
        </AppText>
      ) : null}
    </Pressable>
  );
}

/** Height of the button; screens pad their content by this much so the last row stays tappable. */
export const FAB_SIZE = 56;

const useStyles = makeStyles((t) => ({
  fab: {
    position: 'absolute',
    right: t.spacing.lg,
    bottom: t.spacing.lg,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    backgroundColor: t.colors.accent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  round: { width: FAB_SIZE },
  pill: { paddingLeft: t.spacing.lg, paddingRight: t.spacing.xl - t.spacing.xs, gap: t.spacing.sm },
  pressed: { backgroundColor: t.colors.accentPressed },
}));
