import type { ReactNode } from 'react';
import { View } from 'react-native';

import { makeStyles } from '@/shared/theme';

import { AppText } from './AppText';

interface FormRowProps {
  label: string;
  children: ReactNode;
  error?: string;
  /** No visible label, for self-explaining rows of chips; the chips carry their own names. */
  labelHidden?: boolean;
}

/** A labelled form field with an optional error message right under it. */
export function FormRow({ label, children, error, labelHidden = false }: FormRowProps) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      {!labelHidden && (
        <AppText variant="footnote" tone="secondary" weight="medium">
          {label}
        </AppText>
      )}
      {children}
      {error && (
        <AppText variant="footnote" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      )}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  row: { gap: t.spacing.sm },
}));
