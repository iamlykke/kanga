import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { makeStyles } from '@/shared/theme';
import { PressableSurface } from './PressableSurface';

interface CardProps {
  children: ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/** White card on the gray background; tappable when `onPress` is given. */
export function Card({ children, onPress, accessibilityLabel, style }: CardProps) {
  const styles = useStyles();
  if (!onPress) return <View style={[styles.card, style]}>{children}</View>;

  return (
    <PressableSurface
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[styles.card, style]}
    >
      {children}
    </PressableSurface>
  );
}

const useStyles = makeStyles((t) => ({
  card: {
    backgroundColor: t.colors.surface,
    borderRadius: t.radius.lg,
    paddingHorizontal: t.spacing.lg,
    paddingVertical: t.spacing.md,
    minHeight: 72,
    justifyContent: 'center',
  },
}));
