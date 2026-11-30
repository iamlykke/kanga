import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View, type ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { makeStyles, useTheme } from '@/shared/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

interface ModalHeaderProps {
  title: string;
  onClose: () => void;
  /** E.g. the settings gear of a wallet. */
  right?: ReactNode;
  /** The page's colour, so the header doesn't stand out as a separate bar. White by default. */
  backgroundColor?: ColorValue;
}

/**
 * The header of a modal screen on Android, drawn inside the screen: ✕, the title, an optional
 * action. The system header is a separate layer that slides apart from the page while the sheet
 * closes; this one moves with it. Same look as the expense form's own header.
 */
export function ModalHeader({ title, onClose, right, backgroundColor }: ModalHeaderProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.bar,
        { paddingTop: insets.top + 8 },
        backgroundColor ? { backgroundColor } : null,
      ]}
    >
      <Pressable
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={t('common.close')}
        hitSlop={4}
        style={({ pressed }) => [
          styles.button,
          // On a grey page the ✕ circle turns white, so it stays visible.
          backgroundColor === theme.colors.background && styles.buttonOnGrey,
          pressed && styles.pressed,
        ]}
      >
        <Icon name="close" size={20} color={theme.colors.textPrimary} />
      </Pressable>
      <AppText
        variant="bodyLarge"
        weight="semibold"
        numberOfLines={1}
        accessibilityRole="header"
        style={styles.title}
      >
        {title}
      </AppText>
      <View style={styles.side}>{right}</View>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.spacing.md,
    paddingHorizontal: t.spacing.lg + t.spacing.xs,
    paddingBottom: t.spacing.sm,
    backgroundColor: t.colors.surface,
  },
  button: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: t.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonOnGrey: { backgroundColor: t.colors.surface },
  pressed: { backgroundColor: t.colors.surfacePressed },
  title: { flex: 1, textAlign: 'center' },
  // Keeps the title centred whether or not there is an action on the right.
  side: { minWidth: 40, alignItems: 'flex-end' },
}));
