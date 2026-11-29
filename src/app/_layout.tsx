import '@/shared/i18n';

import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState } from 'react-native';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import { seedCategoriesIfEmpty } from '@/entities/category/repo';
import { syncRecurring } from '@/entities/recurring/schedule';
import { refreshRatesIfStale } from '@/entities/rates/fetchRates';
import { useRates } from '@/entities/rates/store';
import { useSettings } from '@/entities/settings/store';
import { db } from '@/shared/db/client';
import migrations from '@/shared/db/migrations/migrations';
import { useHydrated } from '@/shared/lib/useHydrated';
import { configureNotifications } from '@/shared/notifications/scheduler';
import { ThemeProvider, useTheme } from '@/shared/theme';
import { StartupError } from '@/shared/ui/StartupError';

void SplashScreen.preventAutoHideAsync();
configureNotifications();

const PERSISTED_STORES = [useSettings, useRates] as const;

/**
 * Keeps the splash screen up until the database is migrated, starter categories are seeded and
 * settings are loaded, so no screen ever reads half-ready data (plan.md, startup gate).
 */
function useAppReady(): { ready: boolean; error: Error | undefined } {
  const migration = useMigrations(db, migrations);
  const hydrated = useHydrated(PERSISTED_STORES);
  const [seeded, setSeeded] = useState(false);
  const [seedError, setSeedError] = useState<Error>();

  useEffect(() => {
    if (!migration.success) return;
    seedCategoriesIfEmpty(db)
      .then(() => setSeeded(true))
      .catch((e: unknown) => setSeedError(e instanceof Error ? e : new Error(String(e))));
  }, [migration.success]);

  return { ready: seeded && hydrated, error: migration.error ?? seedError };
}

/**
 * On start and whenever the app comes back to the foreground: refresh exchange rates, move past
 * recurring dates forward and top their reminders back up.
 */
function useForegroundRefresh(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const refresh = () => {
      void refreshRatesIfStale();
      syncRecurring(db).catch((e: unknown) => console.warn('[recurring] sync failed', e));
    };
    refresh();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => subscription.remove();
  }, [enabled]);
}

export default function RootLayout() {
  const { ready, error } = useAppReady();
  const accent = useSettings((s) => s.accent);
  useForegroundRefresh(ready);

  useEffect(() => {
    if (ready || error) void SplashScreen.hideAsync();
  }, [ready, error]);

  if (error) {
    console.error('[startup]', error);
    return (
      <ThemeProvider>
        <StartupError />
      </ThemeProvider>
    );
  }
  if (!ready) return null;

  return (
    <KeyboardProvider statusBarTranslucent navigationBarTranslucent>
      <ThemeProvider accent={accent}>
        <StatusBar style="dark" />
        <RootStack />
      </ThemeProvider>
    </KeyboardProvider>
  );
}

function RootStack() {
  const { t } = useTranslation();
  const theme = useTheme();
  const modal = { presentation: 'modal' as const, headerShown: true };

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.colors.background },
        headerStyle: { backgroundColor: theme.colors.background },
        headerTintColor: theme.colors.textPrimary,
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="settings" />

      <Stack.Screen name="expense/new" options={{ ...modal, title: t('screens.expenseNew') }} />
      <Stack.Screen name="expense/[id]" options={{ ...modal, title: t('screens.expenseEdit') }} />
      <Stack.Screen name="wallet/new" options={{ ...modal, title: t('screens.walletNew') }} />
      <Stack.Screen name="wallet/[id]" options={{ ...modal, title: t('screens.walletDetail') }} />
      <Stack.Screen
        name="wallet/edit/[id]"
        options={{ ...modal, title: t('screens.walletEdit') }}
      />
      <Stack.Screen name="wallet/amount/[id]" options={{ ...modal, title: '' }} />
      <Stack.Screen name="transfer/new" options={{ ...modal, title: t('screens.transferNew') }} />
      <Stack.Screen name="recurring/new" options={{ ...modal, title: t('screens.recurringNew') }} />
      <Stack.Screen
        name="recurring/[id]"
        options={{ ...modal, title: t('screens.recurringEdit') }}
      />
      <Stack.Screen name="category/new" options={{ ...modal, title: t('screens.categoryNew') }} />
      <Stack.Screen name="category/[id]" options={{ ...modal, title: t('screens.categoryEdit') }} />
      <Stack.Screen name="debt/new" options={{ ...modal, title: t('screens.debtNew') }} />
      <Stack.Screen name="debt/[id]" options={{ ...modal, title: t('screens.debtEdit') }} />
    </Stack>
  );
}
