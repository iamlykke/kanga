import { Pressable, View } from 'react-native';

import { makeStyles, useTheme } from '@/shared/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

interface SegmentedProps<T extends string> {
  /** `locked`: drawn with a lock and read out with `lockedHint`; the screen decides what a tap does. */
  options: readonly { value: T; label: string; locked?: boolean }[];
  lockedHint?: string;
  value: T;
  onChange: (value: T) => void;
}

/** Two or three mutually exclusive options: «Неделя / Месяц / Год», «Мои долги / Мне должны». */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  lockedHint,
}: SegmentedProps<T>) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.track} accessibilityRole="radiogroup">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={
              option.locked && lockedHint ? `${option.label}, ${lockedHint}` : undefined
            }
            style={[styles.segment, selected && styles.selected]}
          >
            <AppText
              variant="body"
              tone={selected ? 'primary' : 'secondary'}
              weight={selected ? 'medium' : 'regular'}
            >
              {option.label}
            </AppText>
            {option.locked && (
              <Icon name="lock-outline" size={14} color={theme.colors.textSecondary} />
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  track: {
    flexDirection: 'row',
    // One step darker than the screen, so the unselected options still read as a control.
    backgroundColor: t.colors.surfacePressed,
    borderRadius: t.radius.pill,
    padding: 4,
  },
  segment: {
    flex: 1,
    minHeight: t.hitTarget,
    borderRadius: t.radius.pill,
    flexDirection: 'row',
    gap: t.spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: {
    backgroundColor: t.colors.surface,
    shadowColor: t.colors.ink,
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
}));
