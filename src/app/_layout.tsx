// First, so translations are ready before any module reads them.
import { applyLanguage, resolveLanguage } from '@/shared/i18n';

import {
  Onest_400Regular,
  Onest_500Medium,
  Onest_600SemiBold,
  Onest_700Bold,
  useFonts,
} from '@expo-google-fonts/onest';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { router, Stack } from 'expo-router';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, Platform, StyleSheet, type ColorValue, type StyleProp } from 'react-native';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import { applyStatsChoice } from '@/entities/analytics/sdk';
import { autoBackupIfDue } from '@/entities/backup/service';
import { grantEarlyProIfEligible } from '@/entities/pro/early';
import { effectiveAccent } from '@/entities/pro/model';
import { usePro } from '@/entities/pro/usePro';
import { relocalizeStarterCategories, seedCategoriesIfEmpty } from '@/entities/category/repo';
import { syncRecurring } from '@/entities/recurring/schedule';
import { refreshRatesIfStale } from '@/entities/rates/fetchRates';
import { useRates } from '@/entities/rates/store';
import { useSettings } from '@/entities/settings/store';
import { walletsQuery } from '@/entities/wallet/queries';
import {
  RECONCILE_REMINDER_ID,
  reconcileAllHref,
  syncReconcileReminder,
} from '@/entities/wallet/reconcileSchedule';
import { db } from '@/shared/db/client';
import migrations from '@/shared/db/migrations/migrations';
import { useHydrated } from '@/shared/lib/useHydrated';
import { configureNotifications } from '@/shared/notifications/scheduler';
import { ThemeProvider, useTheme } from '@/shared/theme';
import { ModalHeader } from '@/shared/ui/ModalHeader';
import { StartupError } from '@/shared/ui/StartupError';
import { ToastHost } from '@/shared/ui/Toast';

void SplashScreen.preventAutoHideAsync();
configureNotifications();

const PERSISTED_STORES = [useSettings, useRates] as const;

/**
 * Applies the language from settings: once they load (before any screen renders) and whenever
 * the user picks another one. Untouched starter categories follow the language.
 */
function syncLanguage() {
  const language = resolveLanguage(useSettings.getState().language);
  applyLanguage(language);
  relocalizeStarterCategories(db, language);
  // Scheduled reminders carry their text: schedule them again in the new language.
  syncRecurring(db).catch((e: unknown) => console.warn('[recurring] sync failed', e));
  syncReconcileReminder(db).catch((e: unknown) => console.warn('[reconcile] sync failed', e));
}
useSettings.persist.onFinishHydration(() =>
  applyLanguage(resolveLanguage(useSettings.getState().language)),
);
if (useSettings.persist.hasHydrated())
  applyLanguage(resolveLanguage(useSettings.getState().language));
useSettings.subscribe((state, prev) => {
  if (state.language !== prev.language) syncLanguage();
  if (state.reconcileRemindDays !== prev.reconcileRemindDays) {
    syncReconcileReminder(db).catch((e: unknown) => console.warn('[reconcile] sync failed', e));
  }
});

/**
 * Keeps the splash screen up until the database is migrated, starter categories are seeded and
 * settings are loaded, so no screen ever reads half-ready data (plan.md, startup gate).
 */
function useAppReady(): { ready: boolean; error: Error | undefined } {
  const migration = useMigrations(db, migrations);
  const hydrated = useHydrated(PERSISTED_STORES);
  // On failure the app still starts, in the system font.
  const [fontsLoaded, fontError] = useFonts({
    Onest_400Regular,
    Onest_500Medium,
    Onest_600SemiBold,
    Onest_700Bold,
  });
  const fontsReady = fontsLoaded || fontError !== null;
  const [seeded, setSeeded] = useState(false);
  const [seedError, setSeedError] = useState<Error>();

  useEffect(() => {
    // Settings first: starter categories are seeded in the user's language.
    if (!migration.success || !hydrated) return;
    // Pro for an early install is settled before the first screen, so no lock flashes by.
    grantEarlyProIfEligible()
      .catch((e: unknown) => console.warn('[pro] early grant failed', e))
      .then(() => seedCategoriesIfEmpty(db))
      .then(() => relocalizeStarterCategories(db, resolveLanguage(useSettings.getState().language)))
      .then(() => setSeeded(true))
      .catch((e: unknown) => setSeedError(e instanceof Error ? e : new Error(String(e))));
  }, [migration.success, hydrated]);

  return { ready: seeded && hydrated && fontsReady, error: migration.error ?? seedError };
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
      syncReconcileReminder(db).catch((e: unknown) => console.warn('[reconcile] sync failed', e));
      // A weekly copy into the chosen folder, if one is due (spec 003).
      autoBackupIfDue(db).catch((e: unknown) => console.warn('[backup] auto failed', e));
    };
    refresh();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => subscription.remove();
  }, [enabled]);
}

/**
 * A tap on «Пора сверить кошельки» opens «Сверить все», also when it started the app. Handled
 * once the app is ready, then cleared so it doesn't open again on the next render.
 */
function useReconcileReminderTap(ready: boolean) {
  const response = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (!ready || response?.notification.request.identifier !== RECONCILE_REMINDER_ID) return;
    Notifications.clearLastNotificationResponse();
    const href = reconcileAllHref(
      walletsQuery(db)
        .all()
        .map((w) => w.id),
    );
    if (href) router.push(href);
  }, [ready, response]);
}

/** Starts or stops usage statistics (RuStore) as the user answers; silent until they do. */
function useStatsChoice(ready: boolean) {
  const choice = useSettings((s) => s.usageStats);
  useEffect(() => {
    if (ready && choice !== null) applyStatsChoice(choice);
  }, [ready, choice]);
}

export default function RootLayout() {
  const { ready, error } = useAppReady();
  const pro = usePro();
  const accent = effectiveAccent(
    useSettings((s) => s.accent),
    pro,
  );
  const { i18n } = useTranslation();
  const language = i18n.language;
  useForegroundRefresh(ready);
  useReconcileReminderTap(ready);
  useStatsChoice(ready);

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
        {/* A new language remounts the screens, so memoised rows and money re-render too. */}
        <RootStack key={language} />
        <ToastHost />
      </ThemeProvider>
    </KeyboardProvider>
  );
}

function RootStack() {
  const { t } = useTranslation();
  const theme = useTheme();
  // Modal forms are white sheets (kanga-redesign.pen), header included.
  const modal = {
    presentation: 'modal' as const,
    headerShown: true,
    // Android: a header drawn inside the page, so it slides together with it (see ModalHeader).
    ...(Platform.OS === 'android' && {
      header: ({
        options,
        navigation,
      }: {
        options: {
          title?: string;
          headerRight?: (props: { canGoBack?: boolean }) => ReactNode;
          headerStyle?: StyleProp<{ backgroundColor?: ColorValue }>;
        };
        navigation: { goBack: () => void };
      }) => (
        <ModalHeader
          title={options.title ?? ''}
          onClose={() => navigation.goBack()}
          right={options.headerRight?.({ canGoBack: true })}
          backgroundColor={StyleSheet.flatten(options.headerStyle)?.backgroundColor}
        />
      ),
    }),
    // Android: the sheet slides up and back down whole, with no fade, so the screens never show
    // through each other; the default and fade_from_bottom both cross-fade while closing.
    animation: Platform.OS === 'android' ? ('slide_from_bottom' as const) : ('default' as const),
    headerStyle: { backgroundColor: theme.colors.surface },
    contentStyle: { backgroundColor: theme.colors.surface },
  };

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
      <Stack.Screen name="statistics" />

      {/* The expense sheet draws its own header: ✕ and the date (kanga-redesign.pen). */}
      <Stack.Screen
        name="expense/new"
        options={{ ...modal, headerShown: false, title: t('screens.expenseNew') }}
      />
      <Stack.Screen
        name="expense/[id]"
        options={{ ...modal, headerShown: false, title: t('screens.expenseEdit') }}
      />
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
      <Stack.Screen name="pro" options={{ ...modal, title: t('screens.pro') }} />
    </Stack>
  );
}
