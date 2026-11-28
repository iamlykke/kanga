import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { useTheme } from '@/shared/theme';

export default function SettingsLayout() {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.background },
        headerTintColor: theme.colors.textPrimary,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <Stack.Screen name="index" options={{ title: t('settings.title') }} />
      <Stack.Screen name="currencies" options={{ title: t('settings.currencies') }} />
      <Stack.Screen name="base-currency" options={{ title: t('settings.baseCurrency') }} />
      <Stack.Screen name="categories" options={{ title: t('settings.categories') }} />
    </Stack>
  );
}
