import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { makeStyles, useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui/AppText';
import { Icon, type IconName } from '@/shared/ui/Icon';
import { Screen } from '@/shared/ui/Screen';

// Only «Категории» for now; currencies, reminders and «О приложении» come with US7 (T060).
export default function SettingsScreen() {
  const { t } = useTranslation();
  const styles = useStyles();
  return (
    <Screen edges={['bottom']}>
      <View style={styles.card}>
        <SettingsRow
          icon="shape-outline"
          label={t('settings.categories')}
          onPress={() => router.push('/settings/categories')}
        />
      </View>
    </Screen>
  );
}

function SettingsRow({
  icon,
  label,
  onPress,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Icon name={icon} size={22} color={theme.colors.textSecondary} />
      <AppText variant="bodyLarge" style={styles.label}>
        {label}
      </AppText>
      <Icon name="chevron-right" size={22} color={theme.colors.textMuted} />
    </Pressable>
  );
}

const useStyles = makeStyles((t) => ({
  card: { backgroundColor: t.colors.surface, borderRadius: t.radius.lg, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.spacing.md,
    minHeight: 56,
    paddingHorizontal: t.spacing.lg,
  },
  pressed: { backgroundColor: t.colors.surfaceMuted },
  label: { flex: 1 },
}));
