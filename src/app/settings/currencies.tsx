import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SectionList, View } from 'react-native';

import { useSettings } from '@/entities/settings/store';
import { searchCurrencies } from '@/shared/i18n';
import { CURRENCY_CODES, type CurrencyCode } from '@/shared/lib/currency';
import { makeStyles } from '@/shared/theme';
import { AppText } from '@/shared/ui/AppText';
import { CurrencyRow } from '@/shared/ui/CurrencyRow';
import { Screen } from '@/shared/ui/Screen';
import { TextField } from '@/shared/ui/TextField';

/**
 * «Мои валюты» (data-model.md, Settings.myCurrencies): the chosen ones on top with the base one
 * locked, then everything else. A search filters both parts.
 */
export default function MyCurrenciesScreen() {
  const { t } = useTranslation();
  const styles = useStyles();
  const baseCurrency = useSettings((s) => s.baseCurrency);
  const myCurrencies = useSettings((s) => s.myCurrencies);
  const toggle = useSettings((s) => s.toggleMyCurrency);
  const [query, setQuery] = useState('');

  // The split is fixed while the screen is open, so a ticked currency doesn't jump to the top
  // under the finger; it moves on the next visit.
  const [mineAtOpen] = useState(() => new Set(myCurrencies));
  const sections = useMemo(() => {
    const found = searchCurrencies(CURRENCY_CODES, query);
    return [
      {
        key: 'mine',
        title: t('settings.mySelected'),
        data: found.filter((c) => mineAtOpen.has(c)),
      },
      { key: 'rest', title: t('settings.myOthers'), data: found.filter((c) => !mineAtOpen.has(c)) },
    ].filter((s) => s.data.length > 0);
  }, [query, mineAtOpen, t]);

  const onPress = useCallback((code: CurrencyCode) => toggle(code), [toggle]);

  return (
    <Screen edges={['bottom']} scroll={false}>
      <AppText variant="footnote" tone="secondary" style={styles.hint}>
        {t('settings.myHint')}
      </AppText>
      <TextField
        value={query}
        onChangeText={setQuery}
        placeholder={t('currencyPicker.search')}
        autoCorrect={false}
        autoCapitalize="none"
        icon="magnify"
        accessibilityLabel={t('common.search')}
      />
      <SectionList
        sections={sections}
        keyExtractor={(code) => code}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.list}
        renderSectionHeader={({ section }) => (
          <AppText variant="footnote" tone="secondary" weight="medium" style={styles.section}>
            {section.title}
          </AppText>
        )}
        renderItem={({ item: code, index, section }) => (
          <View
            style={[
              index === 0 && styles.first,
              index === section.data.length - 1 && styles.last,
              styles.clip,
            ]}
          >
            <CurrencyRow
              code={code}
              role="checkbox"
              state={code === baseCurrency ? 'locked' : myCurrencies.includes(code) ? 'on' : 'off'}
              note={code === baseCurrency ? t('settings.base') : undefined}
              onPress={onPress}
            />
          </View>
        )}
        ListEmptyComponent={
          <AppText variant="body" tone="secondary" style={styles.empty}>
            {t('currencyPicker.nothing')}
          </AppText>
        }
      />
    </Screen>
  );
}

const useStyles = makeStyles((t) => ({
  hint: { paddingHorizontal: t.spacing.xs },
  list: { paddingBottom: t.spacing.xxl },
  section: {
    paddingHorizontal: t.spacing.xs,
    paddingTop: t.spacing.lg,
    paddingBottom: t.spacing.sm,
  },
  clip: { overflow: 'hidden' },
  first: { borderTopLeftRadius: t.radius.lg, borderTopRightRadius: t.radius.lg },
  last: { borderBottomLeftRadius: t.radius.lg, borderBottomRightRadius: t.radius.lg },
  empty: { textAlign: 'center', paddingVertical: t.spacing.xl },
}));
