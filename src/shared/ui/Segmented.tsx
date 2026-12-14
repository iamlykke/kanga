import { Pressable, View } from 'react-native';

import { makeStyles } from '@/shared/theme';

import { AppText } from './AppText';

interface SegmentedProps<T extends string> {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** Two or three mutually exclusive options: «Неделя / Месяц / Год», «Мои долги / Мне должны». */
export function Segmented<T extends string>({ options, value, onChange }: SegmentedProps<T>) {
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
            style={[styles.segment, selected && styles.selected]}
          >
            <AppText
              variant="body"
              tone={selected ? 'primary' : 'secondary'}
              weight={selected ? 'medium' : 'regular'}
            >
              {option.label}
            </AppText>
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
