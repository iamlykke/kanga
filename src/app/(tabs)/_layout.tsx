import { Tabs } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';

import { useTheme } from '@/shared/theme';
import { Icon, type IconName } from '@/shared/ui/Icon';
import { TabBarButton } from '@/shared/ui/TabBarButton';

const TAB_ICONS: Record<string, { active: IconName; idle: IconName }> = {
  index: { active: 'home', idle: 'home-outline' },
  wallets: { active: 'wallet', idle: 'wallet-outline' },
  recurring: { active: 'repeat', idle: 'repeat' },
  debts: { active: 'account-multiple', idle: 'account-multiple-outline' },
};

export default function TabsLayout() {
  const { t } = useTranslation();
  const theme = useTheme();

  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        // A short cross-fade, just enough that switching tabs doesn't feel like a cut.
        animation: 'fade',
        transitionSpec: { animation: 'timing', config: { duration: 150 } },
        sceneStyle: { backgroundColor: theme.colors.background },
        tabBarActiveTintColor: theme.colors.accent,
        tabBarInactiveTintColor: theme.colors.textMuted,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.border,
        },
        tabBarLabelStyle: { fontSize: theme.font.size.caption },
        tabBarButton: (props) => <TabBarButton {...props} />,
        tabBarIcon: ({ focused }) => {
          const icons = TAB_ICONS[route.name];
          return icons ? (
            <Icon
              name={focused ? icons.active : icons.idle}
              size={24}
              color={focused ? theme.colors.accent : theme.colors.textMuted}
            />
          ) : null;
        },
      })}
    >
      <Tabs.Screen name="index" options={{ title: t('tabs.home') }} />
      <Tabs.Screen name="wallets" options={{ title: t('tabs.wallets') }} />
      <Tabs.Screen name="recurring" options={{ title: t('tabs.recurring') }} />
      <Tabs.Screen name="debts" options={{ title: t('tabs.debts') }} />
    </Tabs>
  );
}
