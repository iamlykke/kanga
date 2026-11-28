import { forwardRef } from 'react';
import { TextInput, type TextInputInstance, type TextInputProps } from 'react-native';

import { makeStyles, useTheme } from '@/shared/theme';

interface TextFieldProps extends TextInputProps {
  invalid?: boolean;
}

export const TextField = forwardRef<TextInputInstance, TextFieldProps>(function TextField(
  { invalid = false, style, ...rest },
  ref,
) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <TextInput
      ref={ref}
      placeholderTextColor={theme.colors.textMuted}
      selectionColor={theme.colors.accent}
      style={[styles.input, invalid && styles.invalid, style]}
      {...rest}
    />
  );
});

const useStyles = makeStyles((t) => ({
  input: {
    minHeight: 52,
    borderRadius: t.radius.md,
    backgroundColor: t.colors.surfaceMuted,
    paddingHorizontal: t.spacing.lg,
    fontSize: t.font.size.bodyLarge,
    color: t.colors.textPrimary,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  invalid: { borderColor: t.colors.danger },
}));
