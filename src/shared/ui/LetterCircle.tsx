import { View } from 'react-native';

import { makeStyles, useTheme, type UserColor } from '@/shared/theme';

import { AppText } from './AppText';

interface LetterCircleProps {
  name: string;
  color: UserColor;
  size?: number;
}

/** First character of the name, uppercased; handles emoji and Cyrillic as one character. */
export function firstLetter(name: string): string {
  const [first = ''] = Array.from(name.trim());
  return first.toLocaleUpperCase('ru');
}

/**
 * Rounded tile with a letter, used for recurring payments (the user picks the color); the same
 * shape as wallet and category tiles.
 */
export function LetterCircle({ name, color, size = 44 }: LetterCircleProps) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <View
      style={[
        styles.circle,
        { width: size, height: size, borderRadius: Math.round(size * 0.32) },
        { backgroundColor: theme.colors.user[color].solid },
      ]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <AppText variant="bodyLarge" tone="onAccent" weight="semibold" style={styles.letter}>
        {firstLetter(name)}
      </AppText>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  circle: { alignItems: 'center', justifyContent: 'center' },
  // Centers the glyph optically; Android adds font padding above text by default.
  letter: { includeFontPadding: false, textAlign: 'center', textAlignVertical: 'center' },
}));
