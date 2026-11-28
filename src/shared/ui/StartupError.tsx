import { useTranslation } from 'react-i18next';

import { EmptyState } from './EmptyState';
import { Screen } from './Screen';

/** Shown instead of the app when the database can't be migrated; never a blank screen. */
export function StartupError() {
  const { t } = useTranslation();
  return (
    <Screen scroll={false}>
      <EmptyState
        icon="alert-circle-outline"
        title={t('startup.errorTitle')}
        body={t('startup.errorBody')}
      />
    </Screen>
  );
}
