import { View } from 'react-native';

import { makeStyles, useTheme } from '@/shared/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

interface DeltaChipProps {
  /** Whole percent against the earlier period: negative is less spending. */
  percent: number;
  label: string;
}

/** «На 12 % меньше, чем в октябре» on the dark total card: green when spending fell. */
export function DeltaChip({ percent, label }: DeltaChipProps) {
  const theme = useTheme();
  const styles = useStyles();
  const good = percent <= 0;
  const color = good ? theme.colors.onInkSuccess : theme.colors.onInkDanger;

  return (
    <View
      style={[
        styles.chip,
        {
          backgroundColor: good ? theme.colors.onInkSuccessTint : theme.colors.onInkDangerTint,
        },
      ]}
    >
      {percent !== 0 && (
        <Icon name={good ? 'trending-down' : 'trending-up'} size={14} color={color} />
      )}
      <AppText variant="footnote" weight="medium" style={{ color }} numberOfLines={1}>
        {label}
      </AppText>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  chip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.spacing.xs,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: t.radius.pill,
    maxWidth: '100%',
  },
}));
