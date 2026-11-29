import { useState, type ComponentProps } from 'react';
import { Animated, Easing, type GestureResponderEvent } from 'react-native';
import { PlatformPressable } from 'expo-router/react-navigation';

type Props = ComponentProps<typeof PlatformPressable>;

const PRESSED_OPACITY = 0.45;

/**
 * Tab bar button that fades on press on every platform.
 *
 * The stock button uses a borderless ripple on Android, which the short tab bar clips into a
 * huge half-circle, and its built-in fade is iOS-only. So the ripple is switched off and the
 * fade is driven here, through `style`, which the stock button applies last.
 */
export function TabBarButton({ onPressIn, onPressOut, style, ...rest }: Props) {
  const [opacity] = useState(() => new Animated.Value(1));

  const fadeTo = (toValue: number, duration: number) =>
    Animated.timing(opacity, {
      toValue,
      duration,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();

  return (
    <PlatformPressable
      {...rest}
      android_ripple={{ color: 'transparent' }}
      pressOpacity={1}
      onPressIn={(e: GestureResponderEvent) => {
        fadeTo(PRESSED_OPACITY, 80);
        onPressIn?.(e);
      }}
      onPressOut={(e: GestureResponderEvent) => {
        fadeTo(1, 220);
        onPressOut?.(e);
      }}
      style={[style, { opacity }]}
    />
  );
}
