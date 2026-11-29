import type { ReactNode } from 'react';
import { View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { makeStyles } from '@/shared/theme';

interface ScreenProps {
  children: ReactNode;
  /** Scrollable content; lists should pass `false` and render their own FlatList. */
  scroll?: boolean;
  /** Modal sheets already sit below the status bar. */
  edges?: readonly Edge[];
  /** Floats above the content and doesn't scroll with it, e.g. a `Fab`. */
  overlay?: ReactNode;
}

export function Screen({ children, scroll = true, edges = ['top'], overlay }: ScreenProps) {
  const styles = useStyles();
  return (
    <SafeAreaView style={styles.safe} edges={edges}>
      {scroll ? (
        // Keeps the focused input above the keyboard; on edge-to-edge Android (SDK 54+)
        // the window no longer resizes for the keyboard by itself.
        <KeyboardAwareScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bottomOffset={24}
        >
          {children}
        </KeyboardAwareScrollView>
      ) : (
        <View style={[styles.content, styles.fill]}>{children}</View>
      )}
      {overlay}
    </SafeAreaView>
  );
}

const useStyles = makeStyles((t) => ({
  safe: { flex: 1, backgroundColor: t.colors.background },
  content: { paddingHorizontal: t.spacing.lg, paddingBottom: t.spacing.xxl, gap: t.spacing.lg },
  fill: { flex: 1 },
}));
