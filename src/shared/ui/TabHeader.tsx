import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { makeStyles, useTheme } from '@/shared/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

interface TabHeaderProps {
  title: string;
}

/** Screen title with the settings gear; settings live here instead of a fifth tab. */
export function TabHeader({ title }: TabHeaderProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <AppText variant="screenTitle" accessibilityRole="header">
        {title}
      </AppText>
      <Pressable
        onPress={() => router.push('/settings')}
        accessibilityRole="button"
        accessibilityLabel={t('settings.open')}
        hitSlop={4}
        style={({ pressed }) => [styles.gear, pressed && styles.gearPressed]}
      >
        <Icon name="cog-outline" size={24} color={theme.colors.textSecondary} />
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: t.spacing.sm,
    minHeight: t.hitTarget + t.spacing.sm,
  },
  gear: {
    width: t.hitTarget,
    height: t.hitTarget,
    borderRadius: t.hitTarget / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gearPressed: { backgroundColor: t.colors.surface },
}));
