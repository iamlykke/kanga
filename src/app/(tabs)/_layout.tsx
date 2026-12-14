import { router } from 'expo-router';
import { useEffect } from 'react';
import { Tabs } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';
import { Platform } from 'react-native';

import { useNewWallet } from '@/entities/pro/useNewWallet';
import { useSettings } from '@/entities/settings/store';
import { useTheme } from '@/shared/theme';
import { TabBar, type TabConfig } from '@/shared/ui/TabBar';

/** Once per app start: «Открывать на Кошельках» moves there from the default first tab. */
let startTabApplied = false;

export default function TabsLayout() {
  const { t } = useTranslation();
  const theme = useTheme();
  const newWallet = useNewWallet();

  useEffect(() => {
    if (startTabApplied) return;
    startTabApplied = true;
    if (useSettings.getState().startTab === 'wallets') router.navigate('/wallets');
  }, []);

  const tabs: Record<string, TabConfig> = {
    index: {
      label: t('tabs.home'),
      icon: 'receipt-text-outline',
      activeIcon: 'receipt-text',
      action: { icon: 'plus', label: t('expense.add'), onPress: () => router.push('/expense/new') },
    },
    wallets: {
      label: t('tabs.wallets'),
      icon: 'wallet-outline',
      activeIcon: 'wallet',
      // «Перевод» lives on the total card, so «+» here adds a wallet, like «+» on every tab.
      // Past the free limit «+» opens the Pro screen, like «Новый кошелёк» on the tab.
      action: { icon: 'plus', label: t('wallet.add'), onPress: newWallet.open },
    },
    recurring: {
      label: t('tabs.recurring'),
      icon: 'repeat',
      activeIcon: 'repeat',
      action: {
        icon: 'plus',
        label: t('recurring.add'),
        onPress: () => router.push('/recurring/new'),
      },
    },
    debts: {
      label: t('tabs.debts'),
      icon: 'account-multiple-outline',
      activeIcon: 'account-multiple',
      action: { icon: 'plus', label: t('debt.add'), onPress: () => router.push('/debt/new') },
    },
  };

  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} tabs={tabs} />}
      screenOptions={{
        headerShown: false,
        // iOS: a short cross-fade. Android switches instantly, like its own bottom navigation:
        // a cross-fade there shows both screens through each other for a moment.
        animation: Platform.OS === 'android' ? 'none' : 'fade',
        transitionSpec: { animation: 'timing', config: { duration: 150 } },
        sceneStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('tabs.home') }} />
      <Tabs.Screen name="wallets" options={{ title: t('tabs.wallets') }} />
      <Tabs.Screen name="recurring" options={{ title: t('tabs.recurring') }} />
      <Tabs.Screen name="debts" options={{ title: t('tabs.debts') }} />
    </Tabs>
  );
}
