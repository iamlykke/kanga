import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Modal, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { currencyName } from '@/shared/i18n';
import { CURRENCY_CODES, type CurrencyCode } from '@/shared/lib/currency';
import { makeStyles, useTheme } from '@/shared/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';
import { TextField } from './TextField';

interface CurrencyPickerProps {
  visible: boolean;
  selected: CurrencyCode;
  onSelect: (currency: CurrencyCode) => void;
  onClose: () => void;
}

/** Full currency list with search, opened from «Другая». */
export function CurrencyPicker({ visible, selected, onSelect, onClose }: CurrencyPickerProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const styles = useStyles();
  const [query, setQuery] = useState('');

  const items = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('ru');
    return CURRENCY_CODES.filter(
      (code) =>
        q === '' ||
        code.toLowerCase().includes(q) ||
        currencyName(code).toLocaleLowerCase('ru').includes(q),
    );
  }, [query]);

  const close = () => {
    setQuery('');
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={close}
    >
      <SafeAreaView style={styles.sheet} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <AppText variant="title" accessibilityRole="header">
            {t('currencyPicker.title')}
          </AppText>
          <Pressable
            onPress={close}
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
            style={styles.close}
          >
            <Icon name="close" color={theme.colors.textSecondary} />
          </Pressable>
        </View>
        <TextField
          value={query}
          onChangeText={setQuery}
          placeholder={t('currencyPicker.search')}
          autoCorrect={false}
          autoCapitalize="none"
          accessibilityLabel={t('common.search')}
        />
        <FlatList
          data={items}
          keyExtractor={(code) => code}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <AppText variant="body" tone="secondary" style={styles.empty}>
              {t('currencyPicker.nothing')}
            </AppText>
          }
          renderItem={({ item: code }) => {
            const isSelected = code === selected;
            return (
              <Pressable
                onPress={() => {
                  onSelect(code);
                  close();
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
              >
                <AppText variant="bodyLarge" weight="medium" style={styles.code}>
                  {code}
                </AppText>
                <AppText variant="body" tone="secondary" style={styles.name} numberOfLines={1}>
                  {currencyName(code)}
                </AppText>
                {isSelected && <Icon name="check" color={theme.colors.accent} />}
              </Pressable>
            );
          }}
        />
      </SafeAreaView>
    </Modal>
  );
}

const useStyles = makeStyles((t) => ({
  sheet: {
    flex: 1,
    backgroundColor: t.colors.surface,
    paddingHorizontal: t.spacing.lg,
    gap: t.spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: t.spacing.md,
  },
  close: {
    width: t.hitTarget,
    height: t.hitTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: { paddingBottom: t.spacing.xl },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.spacing.md,
    minHeight: 52,
    paddingHorizontal: t.spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: t.colors.surfaceMuted,
  },
  rowPressed: { backgroundColor: t.colors.surfaceMuted },
  code: { width: 48, fontVariant: ['tabular-nums'] },
  name: { flex: 1 },
  empty: { textAlign: 'center', paddingVertical: t.spacing.xl },
}));
