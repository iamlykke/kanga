import { Pressable, Switch, View } from 'react-native';

import { makeStyles, useTheme } from '@/shared/theme';

import { AppText } from './AppText';
import { useOnSheet } from './Sheet';

interface SwitchRowProps {
  title: string;
  hint?: string;
  value: boolean;
  onChange: (value: boolean) => void;
}

/** A labelled on/off setting; the whole row toggles, not only the switch. */
export function SwitchRow({ title, hint, value, onChange }: SwitchRowProps) {
  const theme = useTheme();
  const styles = useStyles();
  const onSheet = useOnSheet();
  return (
    <Pressable
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={title}
      accessibilityHint={hint}
      style={({ pressed }) => [styles.row, onSheet && styles.sheet, pressed && styles.pressed]}
    >
      <View style={styles.text}>
        <AppText variant="bodyLarge" weight="medium">
          {title}
        </AppText>
        {hint && (
          <AppText variant="footnote" tone="secondary">
            {hint}
          </AppText>
        )}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: theme.colors.borderStrong, true: theme.colors.accent }}
        thumbColor={theme.colors.surface}
        importantForAccessibility="no"
      />
    </Pressable>
  );
}

const useStyles = makeStyles((t) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.spacing.md,
    minHeight: 64,
    paddingHorizontal: t.spacing.lg,
    paddingVertical: t.spacing.md,
    borderRadius: t.radius.md,
    // Same as a text field: white with an outline, visible on the warm screen.
    backgroundColor: t.colors.surface,
    borderWidth: 1,
    borderColor: t.colors.borderStrong,
  },
  sheet: { backgroundColor: t.colors.background, borderColor: t.colors.background },
  pressed: { backgroundColor: t.colors.surfacePressed },
  text: { flex: 1, gap: 2 },
}));
