import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Modal, Platform, Pressable, View } from 'react-native';

import { errorText } from '@/shared/i18n';
import type { CurrencyCode } from '@/shared/lib/currency';
import { parseAmountInput } from '@/shared/lib/money';
import { makeStyles } from '@/shared/theme';

import { AmountInput } from './AmountInput';
import { AppText } from './AppText';
import { Button } from './Button';

interface AmountPromptSheetProps {
  visible: boolean;
  title: string;
  currency: CurrencyCode;
  /** Text to start from, e.g. the current balance when correcting it. */
  initialText?: string;
  /** Top-ups need a positive amount; a new balance may be zero. */
  allowZero?: boolean;
  onSubmit: (amountMinor: number) => void;
  onClose: () => void;
}

/** Bottom sheet that asks for one amount: «На сколько пополнить», «Сколько сейчас в кошельке». */
export function AmountPromptSheet({
  visible,
  title,
  currency,
  initialText = '',
  allowZero = false,
  onSubmit,
  onClose,
}: AmountPromptSheetProps) {
  const { t } = useTranslation();
  const styles = useStyles();
  const [text, setText] = useState(initialText);
  const [error, setError] = useState<string>();

  const close = () => {
    setText(initialText);
    setError(undefined);
    onClose();
  };

  const submit = () => {
    if (text.trim() === '') return setError('errors.amountRequired');
    const minor = parseAmountInput(text, currency);
    if (minor === null) return setError('errors.amountInvalid');
    if (minor === 0 && !allowZero) return setError('errors.amountPositive');
    onSubmit(minor);
    close();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close} accessibilityLabel={t('common.close')} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.wrap}
        pointerEvents="box-none"
      >
        <View style={styles.sheet}>
          <AppText variant="title" accessibilityRole="header">
            {title}
          </AppText>
          <AmountInput
            value={text}
            onChangeText={(value) => {
              setText(value);
              setError(undefined);
            }}
            currency={currency}
            size="hero"
            autoFocus
            invalid={error !== undefined}
            accessibilityLabel={title}
          />
          {error && (
            <AppText variant="footnote" tone="danger" style={styles.error}>
              {errorText(error)}
            </AppText>
          )}
          <Button label={t('common.save')} onPress={submit} />
          <Button label={t('common.cancel')} variant="secondary" onPress={close} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const useStyles = makeStyles((t) => ({
  backdrop: { ...absoluteFill, backgroundColor: t.colors.scrim },
  wrap: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: t.colors.surface,
    borderTopLeftRadius: t.radius.xl,
    borderTopRightRadius: t.radius.xl,
    padding: t.spacing.xl,
    gap: t.spacing.md,
  },
  error: { textAlign: 'center' },
}));

const absoluteFill = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 } as const;
