import { useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '@/shared/theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface PressableSurfaceProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  /**
   * `card`: a white surface. `screen`: a row straight on the screen colour, transparent until
   * pressed.
   */
  tone?: 'card' | 'screen';
}

/**
 * A white card or list row that tints on press and fades back, instead of snapping between two
 * colours. The pressed colour sits between white and the grey icon tiles, so a grey tile stays
 * visible on a pressed row.
 */
export function PressableSurface({
  style,
  tone = 'card',
  onPressIn,
  onPressOut,
  ...rest
}: PressableSurfaceProps) {
  const theme = useTheme();
  const [progress] = useState(() => new Animated.Value(0));

  // Background colour can't use the native driver; these are short, single-value animations.
  const fadeTo = (toValue: number, duration: number) =>
    Animated.timing(progress, {
      toValue,
      duration,
      easing: Easing.out(Easing.quad),
      useNativeDriver: false,
    }).start();

  const backgroundColor = progress.interpolate({
    inputRange: [0, 1],
    outputRange:
      tone === 'card'
        ? [theme.colors.surface, theme.colors.rowPressed]
        : [`${theme.colors.surfacePressed}00`, theme.colors.surfacePressed],
  });

  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(e: GestureResponderEvent) => {
        fadeTo(1, 90);
        onPressIn?.(e);
      }}
      onPressOut={(e: GestureResponderEvent) => {
        fadeTo(0, 260);
        onPressOut?.(e);
      }}
      style={[style, { backgroundColor }]}
    />
  );
}
