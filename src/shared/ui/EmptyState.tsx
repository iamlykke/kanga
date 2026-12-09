import { Image, View } from 'react-native';

import { makeStyles, useTheme } from '@/shared/theme';

import { AppText } from './AppText';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';

interface EmptyStateProps {
  icon: IconName;
  title: string;
  body?: string;
  action?: { label: string; onPress: () => void };
}

const KANGA = require('../../../assets/images/kanga-symbol.png') as number;

/**
 * An invitation, not an apology: names the space and offers the first action. The Kanga mark
 * (the pouch with a coin) sits on the app-icon colour, with the section's icon in the corner.
 */
export function EmptyState({ icon, title, body, action }: EmptyStateProps) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.wrap}>
      <View style={styles.art} accessibilityElementsHidden importantForAccessibility="no">
        <View style={styles.mark}>
          <Image source={KANGA} style={styles.symbol} resizeMode="contain" />
        </View>
        <View style={styles.badge}>
          <Icon name={icon} size={20} color={theme.colors.accent} />
        </View>
      </View>
      <AppText variant="title" style={styles.center}>
        {title}
      </AppText>
      {body && (
        <AppText variant="body" tone="secondary" style={styles.center}>
          {body}
        </AppText>
      )}
      {action && (
        <View style={styles.action}>
          <Button label={action.label} onPress={action.onPress} />
        </View>
      )}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  // Fills the space left in the screen and sits in its middle, not pressed to the top.
  wrap: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: t.spacing.xxl,
    paddingHorizontal: t.spacing.xl,
    gap: t.spacing.sm,
  },
  art: { width: 112, height: 112, marginBottom: t.spacing.md },
  mark: {
    width: 112,
    height: 112,
    borderRadius: 36,
    backgroundColor: t.colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  symbol: { width: 104, height: 104 },
  badge: {
    position: 'absolute',
    right: -6,
    bottom: -6,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: t.colors.surface,
    borderWidth: 3,
    borderColor: t.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { textAlign: 'center' },
  action: { alignSelf: 'stretch', marginTop: t.spacing.md },
}));
