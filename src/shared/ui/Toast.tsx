import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, View } from 'react-native';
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
  const theme = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const message = useToastStore((s) => s.message);
  const [anim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!message) return;
    anim.setValue(0);
    const show = Animated.timing(anim, {
      toValue: 1,
      duration: 180,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    const hide = Animated.timing(anim, {
      toValue: 0,
      duration: 200,
      delay: VISIBLE_MS,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    });
    const seq = Animated.sequence([show, hide]);
    seq.start(({ finished }) => {
      if (finished)
        useToastStore.setState((s) => (s.message?.id === message.id ? { message: null } : s));
    });
    return () => seq.stop();
  }, [message, anim]);

  if (!message) return null;
  return (
    <View pointerEvents="none" style={[styles.wrap, { bottom: insets.bottom + ABOVE_TAB_BAR }]}>
      <Animated.View
        style={[
          styles.toast,
          {
            opacity: anim,
            transform: [
              { translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) },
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
