import type { ReactNode } from 'react';
import { View } from 'react-native';

import { makeStyles, useTheme } from '@/shared/theme';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';
import { PressableSurface } from './PressableSurface';

interface SettingsRowProps {
  icon: IconName;
  label: string;
  /** Current value on the right, muted: «RSD», «Включены». */
  value?: string;
  /** Opens a screen (chevron) or a link (arrow out); without it the row is plain text. */
  onPress?: () => void;
  external?: boolean;
}

/** One row of a settings group: icon, label, value, and a chevron when it leads somewhere. */
export function SettingsRow({ icon, label, value, onPress, external = false }: SettingsRowProps) {
  const theme = useTheme();
  const styles = useStyles();
  const content = (
    <>
      <Icon name={icon} size={22} color={theme.colors.textSecondary} />
      <AppText variant="bodyLarge" style={styles.label} numberOfLines={1}>
        {label}
      </AppText>
      {value ? (
        <AppText variant="body" tone="muted" numberOfLines={1} style={styles.value}>
          {value}
        </AppText>
      ) : null}
      {onPress ? (
        <Icon
          name={external ? 'open-in-new' : 'chevron-right'}
          size={external ? 18 : 22}
          color={theme.colors.textMuted}
        />
      ) : null}
    </>
  );

  if (!onPress) {
    return (
      <View style={styles.row} accessible accessibilityLabel={value ? `${label}: ${value}` : label}>
        {content}
      </View>
    );
  }
  return (
    <PressableSurface
      onPress={onPress}
      accessibilityRole={external ? 'link' : 'button'}
      accessibilityLabel={value ? `${label}: ${value}` : label}
      // A row inside a white card: a grey highlight, not the card's dip.
      tone="screen"
      style={styles.row}
    >
      {content}
    </PressableSurface>
  );
}

interface SettingsGroupProps {
  title: string;
  children: ReactNode;
}

/** A titled white card holding settings rows. */
export function SettingsGroup({ title, children }: SettingsGroupProps) {
  const styles = useStyles();
  return (
    <View style={styles.group}>
      <AppText
        variant="footnote"
        tone="secondary"
        weight="medium"
        accessibilityRole="header"
        style={styles.title}
      >
        {title}
      </AppText>
      <View style={styles.card}>{children}</View>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  group: { gap: t.spacing.sm },
  title: { paddingHorizontal: t.spacing.xs },
  card: { backgroundColor: t.colors.surface, borderRadius: t.radius.lg, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.spacing.md,
    minHeight: 56,
    paddingHorizontal: t.spacing.lg,
  },
  label: { flex: 1 },
  value: { flexShrink: 1, maxWidth: '45%' },
}));
