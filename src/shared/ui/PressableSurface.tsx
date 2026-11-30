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
 * A white card or a list row that reacts to a press and eases back instead of snapping: the card
 * dips (scale and opacity), the row gets a grey pill.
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

  // Background colour can't use the native driver, and one value can't mix drivers; these are
  // short, single-value animations.
  const fadeTo = (toValue: number, duration: number) =>
    Animated.timing(progress, {
      toValue,
      duration,
      easing: Easing.out(Easing.quad),
      useNativeDriver: false,
    }).start();

  // A white card stays white and dips a little (a grey fill would match the screen and the card
  // would seem to vanish); a row on the screen gets a soft grey pill instead.
  const pressedStyle =
    tone === 'card'
      ? {
          backgroundColor: theme.colors.surface,
          opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0.75] }),
          transform: [
            { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0.98] }) },
          ],
        }
      : {
          backgroundColor: progress.interpolate({
            inputRange: [0, 1],
            outputRange: [`${theme.colors.surfacePressed}00`, theme.colors.surfacePressed],
          }),
        };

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
      style={[style, pressedStyle]}
    />
  );
}
