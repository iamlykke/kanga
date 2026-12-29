import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { makeStyles } from '@/shared/theme';

import { AppText } from './AppText';
import { useEnter } from './useEnter';

interface BottomSheetProps {
  visible: boolean;
  title: string;
  /** Left out when the sheet needs an answer: then only its own buttons close it. */
  onClose?: () => void;
  children: ReactNode;
  /** Stays in sight under the scrolled content, e.g. the answers to a question. */
  footer?: ReactNode;
}

/** A sheet from the bottom over a dimmed screen; tap outside or Back closes it, given `onClose`. */
export function BottomSheet({ visible, title, onClose, children, footer }: BottomSheetProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const enter = useEnter(visible);
  return (
    // Translucent bars, as in ConfirmDialog: on Android the dim then covers the status and
    // navigation bars too, and the sheet reaches the bottom edge instead of stopping above them.
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => onClose?.()}
    >
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: enter }]}>
        <Pressable
          style={[StyleSheet.absoluteFill, styles.backdrop]}
          onPress={onClose}
          disabled={!onClose}
          accessible={!!onClose}
          accessibilityLabel={onClose && t('common.close')}
        />
      </Animated.View>
      <View style={styles.wrap} pointerEvents="box-none">
        <Animated.View
          style={[
            styles.sheet,
            !onClose && styles.question,
            // A text button at the end of the footer brings room of its own.
            { paddingBottom: insets.bottom + (footer ? 4 : 24) },
            {
              transform: [
                { translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [48, 0] }) },
              ],
            },
          ]}
        >
          {onClose && <View style={styles.handle} />}
          <AppText variant="title" accessibilityRole="header">
            {title}
          </AppText>
          <ScrollView style={styles.content} showsVerticalScrollIndicator={!!footer}>
            {children}
          </ScrollView>
          {footer}
        </Animated.View>
      </View>
    </Modal>
  );
}

const useStyles = makeStyles((t) => ({
  backdrop: { backgroundColor: t.colors.scrim },
  wrap: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '80%',
    backgroundColor: t.colors.surface,
    borderTopLeftRadius: t.radius.xl,
    borderTopRightRadius: t.radius.xl,
    paddingHorizontal: t.spacing.xl,
    paddingTop: t.spacing.md,
    gap: t.spacing.lg,
  },
  // No handle above the title: the same room as at the sides. Taller, to fit small screens.
  question: { paddingTop: t.spacing.xl, maxHeight: '92%' },
  content: { flexGrow: 0, flexShrink: 1 },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: t.colors.border,
  },
}));
