import type { ReactNode } from 'react';
import { Linking, View } from 'react-native';

import { makeStyles } from '@/shared/theme';

import { AppText } from './AppText';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';

interface ConsentSheetProps {
  visible: boolean;
  question: string;
  children: ReactNode;
  allow: string;
  decline: string;
  onAnswer: (yes: boolean) => void;
}

/** A yes-or-no question that waits for an answer: only its two buttons close it. */
export function ConsentSheet({
  visible,
  question,
  children,
  allow,
  decline,
  onAnswer,
}: ConsentSheetProps) {
  const styles = useStyles();
  return (
    <BottomSheet
      visible={visible}
      title={question}
      footer={
        <View>
          <Button label={allow} onPress={() => onAnswer(true)} />
          <Button
            label={decline}
            variant="secondary"
            size="compact"
            onPress={() => onAnswer(false)}
          />
        </View>
      }
    >
      <View style={styles.body}>{children}</View>
    </BottomSheet>
  );
}

/** The last paragraph, ending with a link to the privacy policy. */
export function ConsentPolicy({
  start,
  link,
  end,
  url,
}: {
  start: string;
  link: string;
  end: string;
  url: string;
}) {
  return (
    <AppText variant="body">
      {start}
      <AppText
        variant="body"
        tone="accent"
        accessibilityRole="link"
        onPress={() => void Linking.openURL(url)}
      >
        {link}
      </AppText>
      {end}
    </AppText>
  );
}

const useStyles = makeStyles((t) => ({
  body: { gap: t.spacing.md },
}));
