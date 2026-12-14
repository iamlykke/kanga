import type { ReactNode } from 'react';
import { Pressable } from 'react-native';

import { makeStyles, useTheme } from '@/shared/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

interface AddRowProps {
  /** «Новый кошелёк», «Новый долг». */
  label: string;
  onPress: () => void;
  /** After the label, e.g. the Pro mark when the free limit is reached. */
  trailing?: ReactNode;
}

/** Dashed card at the end of a list that creates a new item. */
export function AddRow({ label, onPress, trailing }: AddRowProps) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Icon name="plus" size={18} color={theme.colors.textSecondary} />
      <AppText variant="body" tone="secondary" weight="medium">
        {label}
      </AppText>
      {trailing}
    </Pressable>
  );
}

const useStyles = makeStyles((t) => ({
  row: {
    minHeight: 56,
    borderRadius: t.radius.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: t.colors.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: t.spacing.sm,
  },
  pressed: { backgroundColor: t.colors.surface },
}));
