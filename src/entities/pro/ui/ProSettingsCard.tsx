import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { makeStyles, useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui/AppText';
import { Icon } from '@/shared/ui/Icon';

import { usePro } from '../usePro';

/**
 * Top of settings («Settings v3 — строка Pro»). With Pro: a dark card that says so and lists what
 * it gives; it doesn't open anything, so it has no chevron or button shapes. Without: a row that
 * opens the Pro screen.
 */
export function ProSettingsCard() {
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();
  const pro = usePro();

  if (pro) {
    return (
      <View style={styles.ink}>
        <View style={styles.inkHead}>
          <AppText variant="title" tone="onInk" weight="bold">
            {t('screens.pro')}
          </AppText>
          <AppText variant="footnote" tone="onInkMuted">
            {t('pro.cardForever')}
          </AppText>
        </View>
        <AppText variant="body" tone="onInk" style={styles.inkPerks}>
          {t('pro.cardPerks')}
        </AppText>
      </View>
    );
  }

  return (
    <Pressable
      onPress={() => router.push('/pro')}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <View style={styles.tile}>
        <Icon name="wallet-plus-outline" size={22} color={theme.colors.accent} />
      </View>
      <View style={styles.text}>
        <AppText variant="bodyLarge" weight="semibold">
          {t('screens.pro')}
        </AppText>
        <AppText variant="footnote" tone="secondary" numberOfLines={1}>
          {t('pro.rowHint')}
        </AppText>
      </View>
      <Icon name="chevron-right" size={22} color={theme.colors.textMuted} />
    </Pressable>
  );
}

const useStyles = makeStyles((t) => ({
  ink: {
    backgroundColor: t.colors.ink,
    borderRadius: t.radius.lg,
    padding: t.spacing.lg + 2,
    gap: t.spacing.md + 2,
  },
  inkHead: { gap: 2 },
  inkPerks: { lineHeight: 21 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.spacing.md + 2,
    padding: t.spacing.lg,
    borderRadius: t.radius.lg,
    backgroundColor: t.colors.surface,
  },
  rowPressed: { backgroundColor: t.colors.rowPressed },
  tile: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: t.colors.accentTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: 2 },
}));
