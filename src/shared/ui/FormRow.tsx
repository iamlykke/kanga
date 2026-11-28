import type { ReactNode } from 'react';
import { View } from 'react-native';

import { makeStyles } from '@/shared/theme';

import { AppText } from './AppText';

interface FormRowProps {
  label: string;
  children: ReactNode;
  error?: string;
}

/** A labelled form field with an optional error message right under it. */
export function FormRow({ label, children, error }: FormRowProps) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <AppText variant="footnote" tone="secondary" weight="medium">
        {label}
      </AppText>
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
