import { View } from 'react-native';

import { makeStyles, useTheme } from '@/shared/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

interface DeltaChipProps {
  /** The change against the earlier moment, e.g. a percent or an amount; only its sign is used. */
  change: number;
  label: string;
  /**
   * Which direction is good news. Spending going down is (`down`); money in wallets going down
   * isn't (`up`).
   */
  goodWhen?: 'up' | 'down';
  /** The trend arrow; off where the label already carries a sign, like «−5 000 RSD». */
  arrow?: boolean;
}

/**
 * A change on the dark total card: «На 12 % меньше, чем в октябре» on Home, «−18 400 RSD
 * с 1 ноября» on Wallets. Green for good news, red otherwise.
 */
export function DeltaChip({ change, label, goodWhen = 'down', arrow = true }: DeltaChipProps) {
  const theme = useTheme();
  const styles = useStyles();
  const good = goodWhen === 'down' ? change <= 0 : change >= 0;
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
      {/* The arrow follows the number, the colour follows whether that's good. */}
      {arrow && change !== 0 && (
        <Icon name={change < 0 ? 'trending-down' : 'trending-up'} size={14} color={color} />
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
