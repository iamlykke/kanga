import { forwardRef } from 'react';
import { TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

import { makeStyles, useTheme } from '@/shared/theme';

import { Icon, type IconName } from './Icon';
import { useOnSheet } from './Sheet';

interface TextFieldProps extends TextInputProps {
  invalid?: boolean;
  /** Leading icon, e.g. a pencil for the note field. */
  icon?: IconName;
}

export const TextField = forwardRef<TextInputInstance, TextFieldProps>(function TextField(
  { invalid = false, icon, style, ...rest },
  ref,
) {
  const theme = useTheme();
  const styles = useStyles();
  const onSheet = useOnSheet();
  const input = (
    <TextInput
      ref={ref}
      placeholderTextColor={theme.colors.textMuted}
      selectionColor={theme.colors.accent}
      style={[
        styles.input,
        onSheet && styles.sheet,
        icon && styles.withIcon,
        invalid && styles.invalid,
        style,
      ]}
      {...rest}
    />
  );
  if (!icon) return input;
  return (
    <View style={styles.wrap}>
      <View style={styles.icon} pointerEvents="none">
        <Icon name={icon} color={theme.colors.textSecondary} />
      </View>
      {input}
    </View>
  );
});

const useStyles = makeStyles((t) => ({
  input: {
    minHeight: 52,
    borderRadius: t.radius.md,
    backgroundColor: t.colors.surface,
    paddingHorizontal: t.spacing.lg,
    fontSize: t.font.size.bodyLarge,
    fontFamily: t.font.family['400'],
    color: t.colors.textPrimary,
    borderWidth: 1,
    // White with a visible outline, so a field reads both on the light screen and on white sheets.
    borderColor: t.colors.border,
  },
  sheet: { backgroundColor: t.colors.background, borderColor: t.colors.background },
  invalid: { borderColor: t.colors.danger },
  wrap: { justifyContent: 'center' },
  icon: { position: 'absolute', left: t.spacing.lg, zIndex: 1 },
  withIcon: { paddingLeft: t.spacing.lg + 20 + t.spacing.md },
}));
