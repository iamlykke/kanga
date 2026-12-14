import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { makeStyles, useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui/AppText';
import { Icon } from '@/shared/ui/Icon';

/**
 * «🔒 Pro» next to something a free user can't use yet. Only a label: the row it sits in is what
 * the user taps, and that opens the Pro screen.
 */
export function ProPill() {
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.pill} accessibilityLabel={t('pro.locked')}>
      <Icon name="lock-outline" size={12} color={theme.colors.accent} />
      <AppText variant="caption" tone="accent" weight="semibold">
        {t('pro.mark')}
      </AppText>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 3,
    paddingLeft: 6,
    paddingRight: 8,
    borderRadius: t.radius.pill,
    backgroundColor: t.colors.accentTint,
  },
}));
