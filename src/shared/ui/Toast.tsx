import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, PanResponder, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';

import { makeStyles, useTheme } from '@/shared/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

interface ToastMessage {
  id: number;
  title: string;
  detail?: string;
}

const useToastStore = create<{ message: ToastMessage | null }>(() => ({ message: null }));
let nextId = 1;

/**
 * «Пополнено · +5 000 RSD · Личный счёт»: a short confirmation after an action that closes its
 * screen, so the result isn't silent. Gives a success tick and is read out by screen readers.
 */
export function showToast(title: string, detail?: string): void {
  useToastStore.setState({ message: { id: nextId++, title, detail } });
  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  AccessibilityInfo.announceForAccessibility(detail ? `${title}. ${detail}` : title);
}

const VISIBLE_MS = 2600;
/** Clears the floating tab bar (60) and its bottom padding. */
const ABOVE_TAB_BAR = 96;

/** Renders the current toast above everything; mount once in the root layout. */
export function ToastHost() {
  const message = useToastStore((s) => s.message);
  // A fresh host per message: its own animation values, timers and gesture.
  return message ? <ToastView key={message.id} message={message} /> : null;
}

function close(id: number) {
  useToastStore.setState((s) => (s.message?.id === id ? { message: null } : s));
}

/**
 * Slides in, waits, fades out. Swipe it down or sideways to dismiss; while the finger is on it,
 * it stays; let go short of the threshold and it springs back and waits again.
 */
function ToastView({ message }: { message: ToastMessage }) {
  const theme = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const [anim] = useState(() => new Animated.Value(0));
  const [drag] = useState(() => new Animated.ValueXY());
  const [{ pan, start }] = useState(() => {
    let hide: Animated.CompositeAnimation | null = null;
    const waitAndHide = () => {
      hide = Animated.timing(anim, {
        toValue: 0,
        duration: 200,
        delay: VISIBLE_MS,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      });
      hide.start(({ finished }) => finished && close(message.id));
    };
    const swipeAway = (x: number, y: number) =>
      Animated.parallel([
        Animated.timing(drag, { toValue: { x, y }, duration: 160, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0, duration: 160, useNativeDriver: true }),
      ]).start(() => close(message.id));

    const start = () =>
      Animated.timing(anim, {
        toValue: 1,
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => finished && waitAndHide());

    const pan = PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 6 || g.dy > 6,
      onPanResponderGrant: () => hide?.stop(),
      onPanResponderMove: (_, g) => drag.setValue({ x: g.dx, y: Math.max(0, g.dy) }),
      onPanResponderRelease: (_, g) => {
        if (Math.abs(g.dx) > 80 || Math.abs(g.vx) > 0.8) return swipeAway(Math.sign(g.dx) * 500, 0);
        if (g.dy > 40 || g.vy > 0.8) return swipeAway(0, 140);
        anim.setValue(1);
        Animated.spring(drag, { toValue: { x: 0, y: 0 }, useNativeDriver: true }).start();
        waitAndHide();
      },
    });
    return { pan, start };
  });

  useEffect(() => {
    start();
  }, [start]);

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: insets.bottom + ABOVE_TAB_BAR }]}>
      <Animated.View
        {...pan.panHandlers}
        style={[
          styles.toast,
          {
            opacity: Animated.multiply(
              anim,
              drag.x.interpolate({
                inputRange: [-200, 0, 200],
                outputRange: [0, 1, 0],
                extrapolate: 'clamp',
              }),
            ),
            transform: [
              {
                translateY: Animated.add(
                  anim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }),
                  drag.y,
                ),
              },
              { translateX: drag.x },
            ],
          },
        ]}
      >
        <View style={styles.check}>
          <Icon name="check" size={18} color={theme.colors.onInkSuccess} />
        </View>
        <View style={styles.text}>
          <AppText variant="body" weight="semibold" tone="onInk" numberOfLines={1}>
            {message.title}
          </AppText>
          {message.detail ? (
            <AppText variant="footnote" tone="onInkMuted" numberOfLines={1}>
              {message.detail}
            </AppText>
          ) : null}
        </View>
      </Animated.View>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  wrap: {
    position: 'absolute',
    left: t.spacing.lg + t.spacing.xs,
    right: t.spacing.lg + t.spacing.xs,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.spacing.md,
    paddingVertical: 10,
    paddingLeft: 10,
    paddingRight: 18,
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.ink,
    shadowColor: t.colors.ink,
    shadowOpacity: 0.25,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  check: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: t.colors.onInkSuccessTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, minWidth: 0, gap: 1 },
}));
