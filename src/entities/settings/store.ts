import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { CurrencyCode } from '@/shared/lib/currency';
import type { LanguageChoice } from '@/shared/i18n';
import type { Accent } from '@/shared/theme/tokens';
import { persistOptions } from '@/shared/lib/persist';

import {
  defaultSettings,
  persistedSettings,
  settingsSchema,
  withBaseFirst,
  type ReconcileRemindDays,
  type RemindDaysBefore,
  type Settings,
} from './model';

interface SettingsActions {
  /** The user picked a base currency in settings; it also joins «Мои валюты». */
  setBaseCurrency: (currency: CurrencyCode) => void;
  /** First wallet created: adopt its currency unless the user already chose one (T035). */
  adoptFirstWalletCurrency: (currency: CurrencyCode) => void;
  toggleMyCurrency: (currency: CurrencyCode) => void;
  setDefaultRemindDaysBefore: (days: RemindDaysBefore) => void;
  setLastUsedWallet: (walletId: string | null) => void;
  setAccent: (accent: Accent) => void;
  setLanguage: (language: LanguageChoice) => void;
  setStartTab: (tab: Settings['startTab']) => void;
  setCountDecreases: (count: boolean) => void;
  setReconcileRemindDays: (days: ReconcileRemindDays) => void;
  /** A wallet was reconciled or created: the reconcile reminder counts from now. */
  markReconciled: (now?: Date) => void;
  /** Pro for an early install; only ever turned on. */
  setEarlyPro: (on: boolean) => void;
  /** The answer to «Показывать рекламу по вашим интересам?» (RuStore). */
  setAdsByInterest: (on: boolean) => void;
  /** The answer to «Отправлять статистику использования?» (RuStore). */
  setUsageStats: (on: boolean) => void;
  setBackup: (
    patch: Partial<Pick<Settings, 'backupDirUri' | 'autoBackup' | 'lastBackupAt' | 'backupError'>>,
  ) => void;
}

export type SettingsState = Settings & SettingsActions;

export const useSettings = create<SettingsState>()(
  persist(
    (set, get) => ({
      ...defaultSettings(),

      setBaseCurrency: (currency) =>
        set({
          baseCurrency: currency,
          baseCurrencyChosen: true,
          myCurrencies: withBaseFirst(currency, get().myCurrencies),
        }),

      adoptFirstWalletCurrency: (currency) => {
        if (get().baseCurrencyChosen) return;
        set({
          baseCurrency: currency,
          myCurrencies: withBaseFirst(currency, get().myCurrencies),
        });
      },

      toggleMyCurrency: (currency) => {
        const { baseCurrency, myCurrencies } = get();
        if (currency === baseCurrency) return; // the base currency can't be removed
        set({
          myCurrencies: myCurrencies.includes(currency)
            ? myCurrencies.filter((c) => c !== currency)
            : [...myCurrencies, currency],
        });
      },

      setDefaultRemindDaysBefore: (days) => set({ defaultRemindDaysBefore: days }),

      setLastUsedWallet: (walletId) => set({ lastUsedWalletId: walletId }),

      setAccent: (accent) => set({ accent }),

      setLanguage: (language) => set({ language }),

      setStartTab: (startTab) => set({ startTab }),

      setCountDecreases: (countDecreases) => set({ countDecreases }),

      setReconcileRemindDays: (reconcileRemindDays) => set({ reconcileRemindDays }),

      markReconciled: (now = new Date()) => set({ lastReconciledAt: now.toISOString() }),

      setEarlyPro: (earlyPro) => set({ earlyPro }),

      setAdsByInterest: (adsByInterest) => set({ adsByInterest }),

      setUsageStats: (usageStats) => set({ usageStats }),

      setBackup: (patch) => set(patch),
    }),
    persistOptions('et.settings.v1', settingsSchema, (s: SettingsState) => persistedSettings(s)),
  ),
);
