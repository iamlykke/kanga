import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/shared/ui/PlaceholderScreen';

export default function WalletsScreen() {
  const { t } = useTranslation();
  return <PlaceholderScreen tabTitle={t('screens.wallets')} />;
}
