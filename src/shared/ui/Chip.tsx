import type { ReactNode } from 'react';
import { Pressable } from 'react-native';

import { makeStyles, useTheme } from '@/shared/theme';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

interface ChipProps {
  label: string;
  /** Small secondary text after the label, e.g. a wallet's currency. */
  hint?: string;
  selected?: boolean;
  onPress: () => void;
  /** Rendered before the label, e.g. a wallet's color dot. */
  leading?: ReactNode;
  trailingIcon?: IconName;
}

export function Chip({ label, hint, selected = false, onPress, leading, trailingIcon }: ChipProps) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.selected,
        pressed && !selected && styles.pressed,
      ]}
    >
      {leading}
      <AppText variant="body" weight={selected ? 'medium' : 'regular'}>
        {label}
      </AppText>
      {hint && (
        <AppText variant="caption" tone="muted">
          {hint}
        </AppText>
      )}
      {trailingIcon && <Icon name={trailingIcon} color={theme.colors.textMuted} />}
    </Pressable>
  );
}

const useStyles = makeStyles((t) => ({
  chip: {
    minHeight: t.hitTarget,
    paddingHorizontal: t.spacing.lg,
    borderRadius: t.radius.pill,
    borderWidth: 1,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.spacing.xs + 2,
  },
  selected: { borderColor: t.colors.accent, backgroundColor: t.colors.accentTint },
  pressed: { backgroundColor: t.colors.surfacePressed },
}));
