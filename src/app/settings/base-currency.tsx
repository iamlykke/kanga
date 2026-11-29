import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, View } from 'react-native';

import { useSettings } from '@/entities/settings/store';
import { searchCurrencies } from '@/shared/i18n';
import { CURRENCY_CODES, type CurrencyCode } from '@/shared/lib/currency';
import { makeStyles } from '@/shared/theme';
import { AppText } from '@/shared/ui/AppText';
import { CurrencyRow } from '@/shared/ui/CurrencyRow';
import { Screen } from '@/shared/ui/Screen';
import { TextField } from '@/shared/ui/TextField';

/**
 * Base currency (data-model.md, Settings.baseCurrency): totals are converted into it. «Мои валюты»
 * come first since that's where the choice almost always is; picking one also adds it there.
 */
export default function BaseCurrencyScreen() {
  const { t } = useTranslation();
  const styles = useStyles();
  const baseCurrency = useSettings((s) => s.baseCurrency);
  const myCurrencies = useSettings((s) => s.myCurrencies);
  const setBaseCurrency = useSettings((s) => s.setBaseCurrency);
  const [query, setQuery] = useState('');

  const items = useMemo(() => {
    const mine = new Set(myCurrencies);
    const ordered = [...myCurrencies, ...CURRENCY_CODES.filter((c) => !mine.has(c))];
    return searchCurrencies(ordered, query);
  }, [myCurrencies, query]);

  const choose = useCallback(
    (code: CurrencyCode) => {
      setBaseCurrency(code);
      router.back();
    },
    [setBaseCurrency],
  );

  return (
    <Screen edges={['bottom']} scroll={false}>
      <AppText variant="footnote" tone="secondary" style={styles.hint}>
        {t('settings.baseHint')}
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
      <FlatList
        data={items}
        keyExtractor={(code) => code}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
        renderItem={({ item: code, index }) => (
          <View
            style={[
              styles.clip,
              index === 0 && styles.first,
              index === items.length - 1 && styles.last,
            ]}
          >
            <CurrencyRow
              code={code}
              role="radio"
              state={code === baseCurrency ? 'on' : 'off'}
              onPress={choose}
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
  list: { paddingTop: t.spacing.xs, paddingBottom: t.spacing.xxl },
  clip: { overflow: 'hidden' },
  first: { borderTopLeftRadius: t.radius.lg, borderTopRightRadius: t.radius.lg },
  last: { borderBottomLeftRadius: t.radius.lg, borderBottomRightRadius: t.radius.lg },
  empty: { textAlign: 'center', paddingVertical: t.spacing.xl },
}));
