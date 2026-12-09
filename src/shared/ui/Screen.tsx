import type { ReactNode } from 'react';
import { View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { makeStyles } from '@/shared/theme';

import { SheetContext } from './Sheet';

interface ScreenProps {
  children: ReactNode;
  /** Scrollable content; lists should pass `false` and render their own FlatList. */
  scroll?: boolean;
  /** Modal sheets already sit below the status bar. */
  edges?: readonly Edge[];
  /** Floats above the content and doesn't scroll with it, e.g. a `Fab`. */
  overlay?: ReactNode;
  /** Space between blocks; tabs use 24 like the mockups, forms keep 16. */
  gap?: number;
  /** A modal form: white background, and grey fields without outlines inside. */
  sheet?: boolean;
}

export function Screen({
  children,
  scroll = true,
  edges = ['top'],
  overlay,
  gap,
  sheet = false,
}: ScreenProps) {
  const styles = useStyles();
  return (
    <SheetContext.Provider value={sheet}>
      <SafeAreaView style={[styles.safe, sheet && styles.sheet]} edges={edges}>
        {scroll ? (
          // Keeps the focused input above the keyboard; on edge-to-edge Android (SDK 54+)
          // the window no longer resizes for the keyboard by itself.
          <KeyboardAwareScrollView
            contentContainerStyle={[styles.content, gap !== undefined && { gap }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            bottomOffset={24}
          >
            {children}
          </KeyboardAwareScrollView>
        ) : (
          <View style={[styles.content, styles.fill, gap !== undefined && { gap }]}>
            {children}
          </View>
        )}
        {overlay}
      </SafeAreaView>
    </SheetContext.Provider>
  );
}

const useStyles = makeStyles((t) => ({
  safe: { flex: 1, backgroundColor: t.colors.background },
  sheet: { backgroundColor: t.colors.surface },
  // 20 from the screen edges, as in kanga-redesign.pen.
  // flexGrow lets an empty state below the header take the rest of the screen and centre itself.
  content: {
    flexGrow: 1,
    paddingHorizontal: t.spacing.lg + t.spacing.xs,
    paddingBottom: t.spacing.xxl,
    gap: t.spacing.lg,
  },
  fill: { flex: 1 },
}));
