import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { makeStyles, PRESSED_LIFT, useTheme } from '@/shared/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

interface TabHeaderProps {
  title: string;
  /** Makes the title a button with a chevron, e.g. the month switcher on Home. */
  onTitlePress?: () => void;
  titleHint?: string;
}

/** Screen title with the settings gear; settings live here instead of a fifth tab. */
export function TabHeader({ title, onTitlePress, titleHint }: TabHeaderProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.row}>
      {onTitlePress ? (
        <Pressable
          onPress={onTitlePress}
          accessibilityRole="button"
          accessibilityLabel={title}
          accessibilityHint={titleHint}
          hitSlop={8}
          style={({ pressed }) => [styles.titleButton, pressed && styles.titlePressed]}
        >
          <AppText variant="screenTitle" accessibilityRole="header">
            {title}
          </AppText>
          <Icon name="chevron-down" size={24} color={theme.colors.textSecondary} />
        </Pressable>
      ) : (
        <AppText variant="screenTitle" accessibilityRole="header">
          {title}
        </AppText>
      )}
      {/* Statistics sits left of settings on every tab (spec 002, FR-207). */}
      <View style={styles.actions}>
        <Pressable
          onPress={() => router.push('/statistics')}
          accessibilityRole="button"
          accessibilityLabel={t('stats.open')}
          hitSlop={4}
          style={({ pressed }) => [styles.gear, pressed && styles.gearPressed]}
        >
          <Icon name="chart-line" size={20} color={theme.colors.textPrimary} />
        </Pressable>
        <Pressable
          onPress={() => router.push('/settings')}
          accessibilityRole="button"
          accessibilityLabel={t('settings.open')}
          hitSlop={4}
          style={({ pressed }) => [styles.gear, pressed && styles.gearPressed]}
        >
          <Icon name="cog-outline" size={20} color={theme.colors.textPrimary} />
        </Pressable>
      </View>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: t.spacing.xs,
    minHeight: t.hitTarget + t.spacing.sm,
  },
  // A white circle, as in kanga-redesign.pen.
  gear: {
    width: t.hitTarget,
    height: t.hitTarget,
    borderRadius: t.hitTarget / 2,
    backgroundColor: t.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gearPressed: PRESSED_LIFT,
  actions: { flexDirection: 'row', gap: t.spacing.sm },
  titleButton: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.xs },
  titlePressed: { opacity: 0.6 },
}));
