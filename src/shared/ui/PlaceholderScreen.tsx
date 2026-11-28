import { useTranslation } from 'react-i18next';

import { EmptyState } from './EmptyState';
import { Screen } from './Screen';
import { TabHeader } from './TabHeader';

interface PlaceholderScreenProps {
  /** Tab screens show their title and the settings gear; modals get their title from the stack. */
  tabTitle?: string;
}

/** Temporary content for routes whose screens come in later phases. */
export function PlaceholderScreen({ tabTitle }: PlaceholderScreenProps) {
  const { t } = useTranslation();
  return (
    <Screen edges={tabTitle ? ['top'] : []}>
      {tabTitle && <TabHeader title={tabTitle} />}
      <EmptyState
        icon="hammer-wrench"
        title={t('placeholder.title')}
        body={t('placeholder.body')}
      />
    </Screen>
  );
}
