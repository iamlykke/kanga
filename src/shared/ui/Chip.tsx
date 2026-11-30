import type { ReactNode } from 'react';
import { Pressable } from 'react-native';

import { makeStyles, PRESSED_LIFT, useTheme } from '@/shared/theme';

import { AppText } from './AppText';
import { useOnSheet } from './Sheet';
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
  /** On a white sheet: an idle chip is grey without an outline, as in the expense form. */
  onSheet?: boolean;
}

export function Chip({
  label,
  hint,
  selected = false,
  onPress,
  leading,
  trailingIcon,
  onSheet: onSheetProp,
}: ChipProps) {
  const onSheet = useOnSheet() || onSheetProp === true;
  const theme = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={3}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.chip,
        onSheet && styles.sheet,
        selected && styles.selected,
        pressed && !selected && (onSheet ? styles.pressed : PRESSED_LIFT),
      ]}
    >
      {leading}
      <AppText
        variant="body"
        weight="medium"
        tone={selected ? 'onInk' : 'primary'}
        style={{ fontSize: 14 }}
      >
        {label}
      </AppText>
      {hint && (
        <AppText variant="caption" tone={selected ? 'onInkMuted' : 'muted'}>
          {hint}
        </AppText>
      )}
      {trailingIcon && (
        <Icon
          name={trailingIcon}
          color={selected ? theme.colors.onInkMuted : theme.colors.textMuted}
        />
      )}
    </Pressable>
  );
}

const useStyles = makeStyles((t) => ({
  chip: {
    // 38 high with 14 on the sides, as in kanga-redesign.pen; hitSlop makes up the 44.
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: t.radius.pill,
    borderWidth: 1,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.spacing.sm,
  },
  // Selected chips are solid ink, the one strong mark in a row of white chips (v2).
  selected: { borderColor: t.colors.ink, backgroundColor: t.colors.ink },
  sheet: { backgroundColor: t.colors.background, borderColor: t.colors.background },
  pressed: { backgroundColor: t.colors.surfacePressed, borderColor: t.colors.surfacePressed },
}));
