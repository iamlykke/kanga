import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, View } from 'react-native';

import { recurringQuery } from '@/entities/recurring/queries';
import { monthlyCost } from '@/entities/recurring/total';
import { RecurringCard } from '@/entities/recurring/ui/RecurringCard';
import { useRates } from '@/entities/rates/store';
import { useSettings } from '@/entities/settings/store';
import { db } from '@/shared/db/client';
import { today } from '@/shared/lib/dates';
import {
  getNotificationPermission,
  type NotificationPermission,
} from '@/shared/notifications/permissions';
import { makeStyles, useTheme } from '@/shared/theme';
import { AddRow } from '@/shared/ui/AddRow';
import { AppText } from '@/shared/ui/AppText';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Icon } from '@/shared/ui/Icon';
import { Screen } from '@/shared/ui/Screen';
import { TabHeader } from '@/shared/ui/TabHeader';
import { TotalCard } from '@/shared/ui/TotalCard';

export default function RecurringScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();
  const { data: payments } = useLiveQuery(recurringQuery(db));
  const [permission, setPermission] = useState<NotificationPermission>('undetermined');
  const todayDate = today();
  const baseCurrency = useSettings((s) => s.baseCurrency);
  const rates = useRates((s) => s.cache);
  const perMonth = monthlyCost(payments, baseCurrency, rates);

  // Re-checked on every visit: the user may have just come back from the system settings.
  useFocusEffect(
    useCallback(() => {
      void getNotificationPermission().then(setPermission);
    }, []),
  );

  const add = () => router.push('/recurring/new');
  const open = useCallback((id: string) => router.push(`/recurring/${id}`), []);

  return (
    <Screen gap={24}>
      <TabHeader title={t('screens.recurring')} />
      {payments.length === 0 ? (
        <EmptyState
          icon="calendar-sync-outline"
          title={t('recurring.emptyTitle')}
          body={t('recurring.emptyBody')}
          action={{ label: t('recurring.add'), onPress: add }}
        />
      ) : (
        <>
          <TotalCard
            label={t('recurring.perMonth')}
            amountMinor={perMonth.totalMinor}
            currency={baseCurrency}
            approx={perMonth.approx}
            partial={perMonth.partial}
          />
          {permission === 'denied' && (
            <View style={styles.banner}>
              <View style={styles.bannerText}>
                <Icon name="bell-off-outline" color={theme.colors.danger} />
                <View style={styles.bannerCopy}>
                  <AppText variant="body" weight="medium">
                    {t('recurring.deniedTitle')}
                  </AppText>
                  <AppText variant="footnote" tone="secondary">
                    {t('recurring.deniedBody')}
                  </AppText>
                </View>
              </View>
              <Button
                label={t('recurring.openSettings')}
                variant="secondary"
                onPress={() => void Linking.openSettings()}
              />
            </View>
          )}
          <View style={styles.list}>
            {payments.map((payment) => (
              <RecurringCard key={payment.id} payment={payment} today={todayDate} onOpen={open} />
            ))}
            <AddRow label={t('recurring.add')} onPress={add} />
          </View>
        </>
      )}
    </Screen>
  );
}

const useStyles = makeStyles((t) => ({
  list: { gap: 10 },
  banner: {
    backgroundColor: t.colors.surface,
    borderRadius: t.radius.lg,
    padding: t.spacing.lg,
    gap: t.spacing.md,
  },
  bannerText: { flexDirection: 'row', gap: t.spacing.md },
  bannerCopy: { flex: 1, gap: 2 },
}));
