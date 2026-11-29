import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { categoriesQuery } from '@/entities/category/queries';
import { db } from '@/shared/db/client';
import { AppText } from '@/shared/ui/AppText';
import { EmptyState } from '@/shared/ui/EmptyState';
import { Fab } from '@/shared/ui/Fab';
import { Screen } from '@/shared/ui/Screen';
import { TabHeader } from '@/shared/ui/TabHeader';
import { View } from 'react-native';

// Temporary Home: proves SQLite, the migration and the category seed work in Expo Go.
// Replaced by the real Home in US3 (T045).
export default function HomeScreen() {
  const { t } = useTranslation();
  const { data: categories } = useLiveQuery(categoriesQuery(db));

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <TabHeader title={t('screens.home')} />
        <EmptyState
          icon="hammer-wrench"
          title={t('placeholder.title')}
          body={t('placeholder.body')}
        />
        <AppText variant="footnote" tone="muted" style={{ textAlign: 'center' }}>
          {t('placeholder.dbReady', { count: categories.length })}
        </AppText>
      </Screen>
      <Fab accessibilityLabel={t('expense.add')} onPress={() => router.push('/expense/new')} />
    </View>
  );
}
