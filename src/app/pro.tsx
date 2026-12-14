import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { usePro } from '@/entities/pro/usePro';
import { makeStyles, useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui/AppText';
import { Icon, type IconName } from '@/shared/ui/Icon';
import { Screen } from '@/shared/ui/Screen';

const PERKS: readonly { key: 'wallets' | 'stats' | 'backup' | 'colors'; icon: IconName }[] = [
  { key: 'wallets', icon: 'wallet-outline' },
  { key: 'stats', icon: 'chart-line' },
  { key: 'backup', icon: 'folder-sync-outline' },
  { key: 'colors', icon: 'palette-outline' },
];

/**
 * «Kanga Pro» («Pro v3» in kanga-redesign.pen): what Pro adds. There is no purchase yet, so the
 * bottom says when it comes, or that this install already has Pro. Neither is drawn as a button.
 */
export default function ProScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();
  const pro = usePro();

  return (
    <Screen sheet edges={['bottom']} gap={theme.spacing.xl}>
      <View style={styles.intro}>
        <AppText variant="screenTitle" accessibilityRole="header">
          {t('pro.title')}
        </AppText>
        <AppText tone="secondary">{t('pro.body')}</AppText>
      </View>

      <View style={styles.perks}>
        {PERKS.map(({ key, icon }, i) => (
          <View key={key} style={[styles.perk, i > 0 && styles.divided]}>
            <View style={styles.tile}>
              <Icon name={icon} size={20} color={theme.colors.accent} />
            </View>
            <View style={styles.perkText}>
              <AppText variant="bodyLarge" weight="semibold">
                {t(`pro.perks.${key}.title`)}
              </AppText>
              <AppText variant="footnote" tone="secondary">
                {t(`pro.perks.${key}.hint`)}
              </AppText>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.push} />

      {pro ? (
        <View style={styles.status}>
          <Icon name="check" size={18} color={theme.colors.success} />
          <AppText variant="bodyLarge" weight="semibold" style={{ color: theme.colors.success }}>
            {t('pro.forever')}
          </AppText>
        </View>
      ) : (
        <View style={styles.soon}>
          <AppText variant="bodyLarge" weight="semibold" tone="secondary">
            {t('pro.soon')}
          </AppText>
          <AppText variant="footnote" tone="secondary">
            {t('pro.soonHint')}
          </AppText>
        </View>
      )}
    </Screen>
  );
}

const useStyles = makeStyles((t) => ({
  intro: { gap: t.spacing.sm, paddingTop: t.spacing.xs },
  perks: {
    backgroundColor: t.colors.surfaceMuted,
    borderRadius: t.radius.lg,
    paddingHorizontal: t.spacing.lg,
    paddingVertical: t.spacing.xs,
  },
  perk: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.spacing.md + 2,
    paddingVertical: t.spacing.md + 2,
  },
  divided: { borderTopWidth: 1, borderTopColor: t.colors.border },
  tile: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: t.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  perkText: { flex: 1, gap: 2 },
  push: { flex: 1 },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: t.spacing.sm,
    paddingVertical: t.spacing.lg,
  },
  soon: { alignItems: 'center', gap: t.spacing.xs, paddingVertical: t.spacing.lg },
}));
