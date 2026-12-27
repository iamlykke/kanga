import { useIsFocused } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { useSettings } from '@/entities/settings/store';
import { PRIVACY_URL_RUSTORE } from '@/shared/config/store';
import { AppText } from '@/shared/ui/AppText';
import { ConsentPolicy, ConsentSheet } from '@/shared/ui/ConsentSheet';

/**
 * Asks once whether ads may follow the user's interests (design/screens/consent.png). Ads stay
 * either way, and none load before the answer. Waits for StatsChoiceSheet, so one shows at a time.
 */
export function AdChoiceSheet() {
  const { t } = useTranslation();
  const focused = useIsFocused();
  const unanswered = useSettings((s) => s.adsByInterest === null && s.usageStats !== null);
  const answer = useSettings((s) => s.setAdsByInterest);
  return (
    <ConsentSheet
      visible={focused && unanswered}
      question={t('ads.question')}
      allow={t('ads.allow')}
      decline={t('ads.decline')}
      onAnswer={answer}
    >
      <AppText variant="body">{t('ads.body')}</AppText>
      <AppText variant="body">{t('ads.records')}</AppText>
      {/* RuStore 4.9 wants explicit consent to send device data, and ads show after either answer:
          so it is asked for in plain sight, above the buttons. */}
      <ConsentPolicy
        start={t('ads.consentStart')}
        link={t('ads.consentLink')}
        end={t('ads.consentEnd')}
        url={PRIVACY_URL_RUSTORE}
      />
    </ConsentSheet>
  );
}
