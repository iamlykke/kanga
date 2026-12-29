import { useIsFocused } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { useSettings } from '@/entities/settings/store';
import { PRIVACY_URL_RUSTORE } from '@/shared/config/store';
import { AppText } from '@/shared/ui/AppText';
import { ConsentPolicy, ConsentSheet } from '@/shared/ui/ConsentSheet';

/** Asks once whether to send usage statistics. Nothing is sent before a yes or after a no. */
export function StatsChoiceSheet() {
  const { t } = useTranslation();
  const focused = useIsFocused();
  const unanswered = useSettings((s) => s.usageStats === null);
  const answer = useSettings((s) => s.setUsageStats);
  return (
    <ConsentSheet
      visible={focused && unanswered}
      question={t('usageStats.question')}
      allow={t('usageStats.allow')}
      decline={t('usageStats.decline')}
      onAnswer={answer}
    >
      <AppText variant="body">{t('usageStats.body')}</AppText>
      <ConsentPolicy
        start={t('usageStats.consentStart')}
        link={t('ads.consentLink')}
        end={t('ads.consentEnd')}
        url={PRIVACY_URL_RUSTORE}
      />
    </ConsentSheet>
  );
}
