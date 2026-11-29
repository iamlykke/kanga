import { memo } from 'react';
import { Pressable, View } from 'react-native';

import { currencyName } from '@/shared/i18n';
import type { CurrencyCode } from '@/shared/lib/currency';
import { makeStyles, useTheme } from '@/shared/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

interface CurrencyRowProps {
  code: CurrencyCode;
  /** `on` / `off` for a selectable item; `locked` is always on and can't be changed. */
  state: 'on' | 'off' | 'locked';
  /** Quiet note after the name, e.g. «основная». */
  note?: string;
  role: 'checkbox' | 'radio';
  onPress: (code: CurrencyCode) => void;
}

/** Code, Russian name and a check on the right; the same row for both currency screens. */
export const CurrencyRow = memo(function CurrencyRow({
  code,
  state,
  note,
  role,
  onPress,
}: CurrencyRowProps) {
  const theme = useTheme();
  const styles = useStyles();
  const checked = state !== 'off';
  return (
    <Pressable
      onPress={() => onPress(code)}
      disabled={state === 'locked'}
      accessibilityRole={role}
      accessibilityState={{ checked, disabled: state === 'locked' }}
      accessibilityLabel={`${code}, ${currencyName(code)}${note ? `, ${note}` : ''}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <AppText variant="bodyLarge" weight="medium" style={styles.code}>
        {code}
      </AppText>
      <View style={styles.text}>
        <AppText variant="body" tone="secondary" numberOfLines={1}>
          {currencyName(code)}
        </AppText>
        {note ? (
          <AppText variant="footnote" tone="muted">
            {note}
          </AppText>
        ) : null}
      </View>
      <Icon
        name={state === 'locked' ? 'lock-outline' : checked ? 'check-circle' : 'circle-outline'}
        size={22}
        color={checked && state !== 'locked' ? theme.colors.accent : theme.colors.textMuted}
      />
    </Pressable>
  );
});

const useStyles = makeStyles((t) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.spacing.md,
    minHeight: 56,
    paddingHorizontal: t.spacing.lg,
    backgroundColor: t.colors.surface,
  },
  pressed: { backgroundColor: t.colors.surfacePressed },
  code: { width: 48, fontVariant: ['tabular-nums'] },
  text: { flex: 1, minWidth: 0 },
}));
