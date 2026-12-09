import { Pressable } from 'react-native';

import { makeStyles, useTheme } from '@/shared/theme';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

interface InkButtonProps {
  label: string;
  icon?: IconName;
  onPress: () => void;
}

/** A pill button on the dark total card, e.g. «Пополнить» and «Перевод» on Wallets. */
export function InkButton({ label, icon, onPress }: InkButtonProps) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      {icon && <Icon name={icon} size={18} color={theme.colors.onInk} />}
      <AppText
        variant="body"
        weight="semibold"
        tone="onInk"
        numberOfLines={1}
        style={{ fontSize: 14 }}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

const useStyles = makeStyles((t) => ({
  button: {
    flex: 1,
    minHeight: t.hitTarget,
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.inkRaised,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: t.spacing.sm,
    // Tight enough that three buttons (Сверить, Пополнить, Перевод) fit in one row.
    paddingHorizontal: t.spacing.xs,
  },
  pressed: { backgroundColor: t.colors.inkBar },
}));
