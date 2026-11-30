import { useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';

/**
 * 0 → 1 over `duration` ms each time `visible` turns on, for sheets and dialogs. Replaces
 * `Modal`'s own fade, which on Android is long and soft; closing is instant on purpose.
 */
export function useEnter(visible: boolean, duration = 180): Animated.Value {
  const [progress] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!visible) {
      progress.setValue(0);
      return;
    }
    Animated.timing(progress, {
      toValue: 1,
      duration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [visible, duration, progress]);
  return progress;
}
