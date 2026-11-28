import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { makeStyles } from '@/shared/theme';

interface ScreenProps {
  children: ReactNode;
  /** Scrollable content; lists should pass `false` and render their own FlatList. */
  scroll?: boolean;
  /** Modal sheets already sit below the status bar. */
  edges?: readonly Edge[];
}

export function Screen({ children, scroll = true, edges = ['top'] }: ScreenProps) {
  const styles = useStyles();
  return (
    <SafeAreaView style={styles.safe} edges={edges}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, styles.fill]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const useStyles = makeStyles((t) => ({
  safe: { flex: 1, backgroundColor: t.colors.background },
  content: { paddingHorizontal: t.spacing.lg, paddingBottom: t.spacing.xxl, gap: t.spacing.lg },
  fill: { flex: 1 },
}));
