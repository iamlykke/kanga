import { useCallback, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Modal, Pressable, StyleSheet, View } from 'react-native';

import { makeStyles } from '@/shared/theme';

import { AppText } from './AppText';
import { Button } from './Button';
import { useEnter } from './useEnter';

export interface ConfirmOptions {
  title: string;
  body?: string;
  /** Label of the action button, e.g. «Удалить». Without `onConfirm` it is the only button. */
  confirmLabel?: string;
  /** Red action for things that can't be undone. */
  destructive?: boolean;
  /** Without it the dialog is a notice with a single «Понятно». */
  onConfirm?: () => void;
}

export interface AlertButton {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
}

/**
 * The app's own dialog, used instead of `Alert.alert`: the system one is a square Material box
 * on Android and looks foreign next to the rounded cards. `alert` takes the same arguments as
 * `Alert.alert`; the first non-cancel button becomes the action. Render `dialog` in the screen
 * that calls it, so the dialog opens over that screen, modal routes included.
 */
export function useConfirm(): {
  alert: (title: string, body?: string, buttons?: AlertButton[]) => void;
  dialog: ReactNode;
} {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const alert = useCallback((title: string, body?: string, buttons: AlertButton[] = []) => {
    const action = buttons.find((b) => b.style !== 'cancel');
    setOptions({
      title,
      body,
      confirmLabel: action?.text,
      destructive: action?.style === 'destructive',
      onConfirm: action ? (action.onPress ?? (() => {})) : undefined,
    });
  }, []);
  const dialog = <ConfirmDialog options={options} onClose={() => setOptions(null)} />;
  return { alert, dialog };
}

function ConfirmDialog({
  options,
  onClose,
}: {
  options: ConfirmOptions | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const styles = useStyles();
  const enter = useEnter(options !== null, 150);
  // Keep the last content while the dialog fades out.
  const [shown, setShown] = useState(options);
  if (options && options !== shown) setShown(options);
  const content = options ?? shown;

  const act = () => {
    onClose();
    content?.onConfirm?.();
  };

  return (
    <Modal
      visible={options !== null}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: enter }]}>
        <Pressable
          style={[StyleSheet.absoluteFill, styles.backdrop]}
          onPress={onClose}
          accessibilityLabel={t('common.close')}
        />
      </Animated.View>
      <View style={styles.center} pointerEvents="box-none">
        {content && (
          <Animated.View
            style={[
              styles.card,
              {
                opacity: enter,
                transform: [
                  { scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) },
                ],
              },
            ]}
            accessibilityViewIsModal
          >
            <View style={styles.text}>
              <AppText variant="title" accessibilityRole="header">
                {content.title}
              </AppText>
              {content.body ? (
                <AppText variant="body" tone="secondary">
                  {content.body}
                </AppText>
              ) : null}
            </View>
            <View style={styles.buttons}>
              {content.onConfirm ? (
                <>
                  <Button
                    label={content.confirmLabel ?? t('common.ok')}
                    variant={content.destructive ? 'destructive' : 'primary'}
                    onPress={act}
                  />
                  <Button label={t('common.cancel')} variant="secondary" onPress={onClose} />
                </>
              ) : (
                <Button label={content.confirmLabel ?? t('common.ok')} onPress={onClose} />
              )}
            </View>
          </Animated.View>
        )}
      </View>
    </Modal>
  );
}

const useStyles = makeStyles((t) => ({
  backdrop: { backgroundColor: t.colors.scrim },
  center: { flex: 1, justifyContent: 'center', paddingHorizontal: t.spacing.xl },
  card: {
    backgroundColor: t.colors.surface,
    borderRadius: t.radius.xl,
    padding: t.spacing.xl,
    gap: t.spacing.xl,
  },
  text: { gap: t.spacing.sm },
  buttons: { gap: t.spacing.sm },
}));
