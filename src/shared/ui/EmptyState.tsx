import { View } from 'react-native';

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

/** An invitation, not an apology: names the space and offers the first action. */
export function EmptyState({ icon, title, body, action }: EmptyStateProps) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.wrap}>
      <View style={styles.iconTile}>
        <Icon name={icon} size={28} color={theme.colors.accent} />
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
  wrap: {
    alignItems: 'center',
    paddingVertical: t.spacing.xxl,
    paddingHorizontal: t.spacing.xl,
    gap: t.spacing.sm,
  },
  iconTile: {
    width: 56,
    height: 56,
    borderRadius: t.radius.md,
    backgroundColor: t.colors.accentTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: t.spacing.sm,
  },
  center: { textAlign: 'center' },
  action: { alignSelf: 'stretch', marginTop: t.spacing.md },
}));
