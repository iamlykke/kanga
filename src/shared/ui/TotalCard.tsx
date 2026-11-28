import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { makeStyles } from '@/shared/theme';

import { AppText } from './AppText';

interface TotalCardProps {
  /** «Потрачено в ноябре», «Всего денег». */
  label: string;
  /** Already formatted amount, e.g. «48 320 RSD». */
  value: string;
  /** The total includes converted amounts, so it is prefixed with «≈». */
  approx?: boolean;
  /** Some currencies had no rate and were left out. */
  partial?: boolean;
}

/** The one colored card on a screen, holding exactly one number. */
export function TotalCard({ label, value, approx = false, partial = false }: TotalCardProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const shown = approx ? t('common.approx', { value }) : value;

  return (
    <View style={styles.card} accessible accessibilityLabel={`${label}: ${shown}`}>
      <AppText variant="footnote" tone="onAccentMuted">
        {label}
      </AppText>
      <AppText variant="display" tone="onAccent" adjustsFontSizeToFit numberOfLines={1}>
        {shown}
      </AppText>
      {partial && (
        <AppText variant="caption" tone="onAccentMuted">
          {t('common.withoutOtherCurrencies')}
        </AppText>
      )}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  card: {
    backgroundColor: t.colors.accent,
    borderRadius: t.radius.xl,
    padding: t.spacing.xl - t.spacing.xs,
    gap: t.spacing.xs,
  },
}));
