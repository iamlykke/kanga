import { Pressable } from 'react-native';

import { makeStyles, useTheme } from '@/shared/theme';

import { Icon } from './Icon';

interface FabProps {
  accessibilityLabel: string;
  onPress: () => void;
}

/** Round «+» floating above the tab bar; the fastest way to the most common action. */
export function Fab({ accessibilityLabel, onPress }: FabProps) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.fab, pressed && styles.pressed]}
    >
      <Icon name="plus" size={28} color={theme.colors.onAccent} />
    </Pressable>
  );
}

const useStyles = makeStyles((t) => ({
  fab: {
    position: 'absolute',
    right: t.spacing.lg,
    bottom: t.spacing.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: t.colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  pressed: { backgroundColor: t.colors.accentPressed },
}));
