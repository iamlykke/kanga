import Constants from 'expo-constants';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Pressable, Switch, View } from 'react-native';

import {
  RECONCILE_REMIND_OPTIONS,
  REMIND_DAYS_OPTIONS,
  type ReconcileRemindDays,
  type RemindDaysBefore,
} from '@/entities/settings/model';
import { HAS_ADS, IS_RUSTORE, PRIVACY_URL_RUSTORE } from '@/shared/config/store';
import { i18n, type LanguageChoice } from '@/shared/i18n';
import { BackupSection } from '@/entities/backup/ui/BackupSection';
import { isAccentOpen } from '@/entities/pro/model';
import { usePro } from '@/entities/pro/usePro';
import { ProSettingsCard } from '@/entities/pro/ui/ProSettingsCard';
import { useSettings } from '@/entities/settings/store';
import {
  getNotificationPermission,
  type NotificationPermission,
} from '@/shared/notifications/permissions';
import { ACCENTS, buildTheme, makeStyles, useTheme, type Accent } from '@/shared/theme';
import { AppText } from '@/shared/ui/AppText';
import { Icon, type IconName } from '@/shared/ui/Icon';
import { Screen } from '@/shared/ui/Screen';
import { Segmented } from '@/shared/ui/Segmented';
import { SettingsGroup, SettingsRow } from '@/shared/ui/SettingsRow';

const LANGUAGE_CHOICES: readonly LanguageChoice[] = ['system', 'ru', 'en'];

/** ExchangeRate-API's free endpoint asks for this attribution link. */
const RATES_URL = 'https://www.exchangerate-api.com';
/** The Bank of Russia asks for a link when its data is used. */
const CBR_URL = 'https://www.cbr.ru/currency_base/daily/';
/** The public policy page; the anchor opens the part in the app's language. */
const PRIVACY_URL = 'https://github.com/iamlykke/kanga/blob/main/docs/privacy-policy.md';

export default function SettingsScreen() {
  const { t } = useTranslation();
  const styles = useStyles();
  const baseCurrency = useSettings((s) => s.baseCurrency);
  const myCurrencies = useSettings((s) => s.myCurrencies);
  const remindDays = useSettings((s) => s.defaultRemindDaysBefore);
  const setRemindDays = useSettings((s) => s.setDefaultRemindDaysBefore);
  const reconcileDays = useSettings((s) => s.reconcileRemindDays);
  const setReconcileDays = useSettings((s) => s.setReconcileRemindDays);
  const language = useSettings((s) => s.language);
  const setLanguage = useSettings((s) => s.setLanguage);
  const startTab = useSettings((s) => s.startTab);
  const setStartTab = useSettings((s) => s.setStartTab);
  const [permission, setPermission] = useState<NotificationPermission>('undetermined');

  useFocusEffect(
    useCallback(() => {
      void getNotificationPermission().then(setPermission);
    }, []),
  );

  const notificationsValue =
    permission === 'granted'
      ? t('settings.notificationsOn')
      : permission === 'denied'
        ? t('settings.notificationsOff')
        : t('settings.notificationsAsk');

  return (
    <Screen edges={['bottom']}>
      {!IS_RUSTORE && <ProSettingsCard />}

      <SettingsGroup title={t('settings.groupCurrencies')}>
        <SettingsRow
          icon="cash-multiple"
          label={t('settings.baseCurrency')}
          value={baseCurrency}
          onPress={() => router.push('/settings/base-currency')}
        />
        <SettingsRow
          icon="format-list-checks"
          label={t('settings.currencies')}
          value={myCurrencies.join(', ')}
          onPress={() => router.push('/settings/currencies')}
        />
      </SettingsGroup>

      <SettingsGroup title={t('settings.groupExpenses')}>
        <SettingsRow
          icon="shape-outline"
          label={t('settings.categories')}
          onPress={() => router.push('/settings/categories')}
        />
        <CountDecreasesRow />
      </SettingsGroup>

      <SettingsGroup title={t('settings.groupLook')}>
        <AccentRow />
        <View style={styles.inline}>
          <SettingsRow icon="home-outline" label={t('settings.startTab')} />
          <View style={styles.segmented}>
            <Segmented
              options={(['home', 'wallets'] as const).map((tab) => ({
                value: tab,
                label: t(`settings.startTabs.${tab}`),
              }))}
              value={startTab}
              onChange={setStartTab}
            />
          </View>
        </View>
        <View style={styles.inline}>
          <SettingsRow icon="translate" label={t('settings.language')} />
          <View style={styles.segmented}>
            <Segmented
              options={LANGUAGE_CHOICES.map((choice) => ({
                value: choice,
                label: t(`settings.languages.${choice}`),
              }))}
              value={language}
              onChange={setLanguage}
            />
          </View>
        </View>
      </SettingsGroup>

      <SettingsGroup title={t('settings.groupReminders')}>
        <View style={styles.inline}>
          <SettingsRow icon="bell-outline" label={t('settings.defaultRemind')} />
          <View style={styles.segmented}>
            <Segmented
              options={REMIND_DAYS_OPTIONS.map((d) => ({
                value: String(d) as `${RemindDaysBefore}`,
                label: t(`recurring.remindOptions.${d}`),
              }))}
              value={String(remindDays) as `${RemindDaysBefore}`}
              onChange={(v) => setRemindDays(Number(v) as RemindDaysBefore)}
            />
          </View>
        </View>
        <View style={styles.inline}>
          <SettingsRow icon="scale-balance" label={t('settings.remindReconcile')} />
          <View style={styles.segmented}>
            <Segmented
              options={RECONCILE_REMIND_OPTIONS.map((d) => ({
                value: String(d) as `${ReconcileRemindDays}`,
                label: t(`settings.reconcileRemindOptions.${d}`),
              }))}
              value={String(reconcileDays) as `${ReconcileRemindDays}`}
              onChange={(v) => setReconcileDays(Number(v) as ReconcileRemindDays)}
            />
          </View>
        </View>
        <SettingsRow
          icon={permission === 'denied' ? 'bell-off-outline' : 'bell-check-outline'}
          label={t('settings.notifications')}
          value={notificationsValue}
          // Only a refusal needs a way out: the system won't ask again, so we send to settings.
          onPress={permission === 'denied' ? () => void Linking.openSettings() : undefined}
          external
        />
      </SettingsGroup>

      <BackupSection />

      {IS_RUSTORE && (
        <SettingsGroup title={t('usageStats.group')}>
          <UsageStatsRow />
        </SettingsGroup>
      )}

      {HAS_ADS && (
        <SettingsGroup title={t('ads.group')}>
          <AdsByInterestRow />
        </SettingsGroup>
      )}

      <SettingsGroup title={t('settings.groupAbout')}>
        {IS_RUSTORE && (
          <SettingsRow
            icon="swap-horizontal"
            label={t('settings.rates')}
            value={t('settings.ratesCbr')}
            onPress={() => void Linking.openURL(CBR_URL)}
            external
          />
        )}
        <SettingsRow
          icon="swap-horizontal"
          label={t(IS_RUSTORE ? 'settings.ratesOther' : 'settings.rates')}
          value={t('settings.ratesSource')}
          onPress={() => void Linking.openURL(RATES_URL)}
          external
        />
        <SettingsRow
          icon="shield-lock-outline"
          label={t('settings.privacy')}
          onPress={() =>
            void Linking.openURL(
              IS_RUSTORE
                ? PRIVACY_URL_RUSTORE
                : `${PRIVACY_URL}#${i18n.language.startsWith('ru') ? 'русский' : 'english'}`,
            )
          }
          external
        />
        <SettingsRow
          icon="information-outline"
          label={t('settings.version')}
          value={Constants.expoConfig?.version ?? '—'}
        />
      </SettingsGroup>
    </Screen>
  );
}

/** «Сверки как траты»: balances that went down at a reconciliation count as spent on Home. */
function CountDecreasesRow() {
  const { t } = useTranslation();
  return (
    <ToggleRow
      icon="scale-balance"
      label={t('settings.countDecreases')}
      hint={t('settings.countDecreasesHint')}
      on={useSettings((s) => s.countDecreases)}
      onChange={useSettings((s) => s.setCountDecreases)}
    />
  );
}

/** RuStore: the answer from StatsChoiceSheet, open to change. Off while there is no answer. */
function UsageStatsRow() {
  const { t } = useTranslation();
  return (
    <ToggleRow
      icon="chart-line"
      label={t('usageStats.setting')}
      hint={t('usageStats.settingHint')}
      on={useSettings((s) => s.usageStats === true)}
      onChange={useSettings((s) => s.setUsageStats)}
    />
  );
}

/** RuStore: the answer from AdChoiceSheet, open to change. Off while there is no answer. */
function AdsByInterestRow() {
  const { t } = useTranslation();
  return (
    <ToggleRow
      icon="bullhorn-outline"
      label={t('ads.setting')}
      hint={t('ads.settingHint')}
      on={useSettings((s) => s.adsByInterest === true)}
      onChange={useSettings((s) => s.setAdsByInterest)}
    />
  );
}

interface ToggleRowProps {
  icon: IconName;
  label: string;
  hint: string;
  on: boolean;
  onChange: (on: boolean) => void;
}

function ToggleRow({ icon, label, hint, on, onChange }: ToggleRowProps) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      onPress={() => onChange(!on)}
      accessibilityRole="switch"
      accessibilityState={{ checked: on }}
      accessibilityLabel={label}
      accessibilityHint={hint}
      style={styles.switchRow}
    >
      <Icon name={icon} size={22} color={theme.colors.textSecondary} />
      <View style={styles.switchText}>
        <AppText variant="bodyLarge">{label}</AppText>
        <AppText variant="footnote" tone="secondary">
          {hint}
        </AppText>
      </View>
      <Switch
        value={on}
        onValueChange={onChange}
        trackColor={{ false: theme.colors.borderStrong, true: theme.colors.accent }}
        thumbColor={theme.colors.surface}
        importantForAccessibility="no"
      />
    </Pressable>
  );
}

/**
 * «Акцентный цвет»: one swatch per accent; the whole app recolours as soon as one is tapped. Pro
 * colours are faded with a lock for free users, and a tap on one opens the Pro screen.
 */
function AccentRow() {
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();
  const pro = usePro();
  const accent = useSettings((s) => s.accent);
  const setAccent = useSettings((s) => s.setAccent);

  return (
    <View style={styles.accentBlock}>
      <View style={styles.accentRow}>
        <Icon name="palette-outline" size={22} color={theme.colors.textSecondary} />
        <AppText variant="bodyLarge" style={styles.accentLabel} numberOfLines={1}>
          {t('settings.accent')}
        </AppText>
        {!pro && (
          <AppText variant="footnote" tone="secondary">
            {t('pro.accentsHint')}
          </AppText>
        )}
      </View>
      <View style={styles.swatches} accessibilityRole="radiogroup">
        {ACCENTS.map((option: Accent) => {
          const open = isAccentOpen(option, pro);
          const selected = option === accent;
          const name = t(`settings.accents.${option}`);
          return (
            <Pressable
              key={option}
              onPress={() => (open ? setAccent(option) : router.push('/pro'))}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={open ? name : `${name}, ${t('pro.locked')}`}
              hitSlop={4}
              style={[styles.swatchRing, selected && { borderColor: theme.colors.textPrimary }]}
            >
              <View
                style={[
                  styles.swatch,
                  { backgroundColor: buildTheme(option).colors.accent },
                  !open && styles.swatchLocked,
                ]}
              />
              {!open && (
                <View style={styles.lock}>
                  <Icon name="lock-outline" size={13} color={theme.colors.textPrimary} />
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.spacing.md,
    minHeight: 64,
    paddingHorizontal: t.spacing.lg,
    paddingVertical: t.spacing.md,
  },
  switchText: { flex: 1, gap: 2 },
  accentBlock: { paddingHorizontal: t.spacing.lg, paddingBottom: t.spacing.lg },
  accentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.spacing.md,
    minHeight: 56,
  },
  accentLabel: { flex: 1 },
  // Eight swatches spread over the card's width; on a 360 dp phone they just fit, edge to edge.
  swatches: { flexDirection: 'row', justifyContent: 'space-between' },
  // A 2 px ring with a 2 px gap marks the chosen accent, like the colour picker in forms.
  swatchRing: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatch: { width: 28, height: 28, borderRadius: 14 },
  swatchLocked: { opacity: 0.35 },
  lock: { position: 'absolute' },
  inline: { paddingBottom: t.spacing.lg },
  segmented: { paddingHorizontal: t.spacing.lg },
}));
