import Constants from 'expo-constants';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, View } from 'react-native';

import { REMIND_DAYS_OPTIONS, type RemindDaysBefore } from '@/entities/settings/model';
import { useSettings } from '@/entities/settings/store';
import {
  getNotificationPermission,
  type NotificationPermission,
} from '@/shared/notifications/permissions';
import { makeStyles } from '@/shared/theme';
import { Screen } from '@/shared/ui/Screen';
import { Segmented } from '@/shared/ui/Segmented';
import { SettingsGroup, SettingsRow } from '@/shared/ui/SettingsRow';

/** ExchangeRate-API's free endpoint asks for this attribution link. */
const RATES_URL = 'https://www.exchangerate-api.com';

export default function SettingsScreen() {
  const { t } = useTranslation();
  const styles = useStyles();
  const baseCurrency = useSettings((s) => s.baseCurrency);
  const myCurrencies = useSettings((s) => s.myCurrencies);
  const remindDays = useSettings((s) => s.defaultRemindDaysBefore);
  const setRemindDays = useSettings((s) => s.setDefaultRemindDaysBefore);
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
        <SettingsRow
          icon={permission === 'denied' ? 'bell-off-outline' : 'bell-check-outline'}
          label={t('settings.notifications')}
          value={notificationsValue}
          // Only a refusal needs a way out: the system won't ask again, so we send to settings.
          onPress={permission === 'denied' ? () => void Linking.openSettings() : undefined}
          external
        />
      </SettingsGroup>

      <SettingsGroup title={t('settings.groupAbout')}>
        <SettingsRow
          icon="swap-horizontal"
          label={t('settings.rates')}
          value={t('settings.ratesSource')}
          onPress={() => void Linking.openURL(RATES_URL)}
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

const useStyles = makeStyles((t) => ({
  inline: { paddingBottom: t.spacing.lg },
  segmented: { paddingHorizontal: t.spacing.lg },
}));
