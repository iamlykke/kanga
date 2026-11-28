import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/shared/ui/PlaceholderScreen';

export default function DebtsScreen() {
  const { t } = useTranslation();
  return <PlaceholderScreen tabTitle={t('screens.debts')} />;
}
