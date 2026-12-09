import { useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { makeStyles, useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui/AppText';

/** Width of a view once laid out; charts draw to it. */
function useWidth(): [number, (e: LayoutChangeEvent) => void] {
  const [width, setWidth] = useState(0);
  return [width, (e) => setWidth(Math.round(e.nativeEvent.layout.width))];
}

interface LineChartProps {
  values: readonly number[];
  labels: readonly string[];
  height?: number;
}

/** «Всего денег» over months on the dark card: a line with a soft fill and a dot on today. */
export function LineChart({ values, labels, height = 96 }: LineChartProps) {
  const theme = useTheme();
  const styles = useStyles();
  const [width, onLayout] = useWidth();
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pad = 6;
  const x = (i: number) => (values.length < 2 ? width / 2 : (i / (values.length - 1)) * width);
  const y = (v: number) => pad + (1 - (v - min) / span) * (height - pad * 2);
  const line = values.map((v, i) => `${i === 0 ? 'M' : 'L'} ${x(i)} ${y(v)}`).join(' ');
  const last = values.length - 1;
  const lineColor = theme.colors.onInkAccent;

  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={{ height }} onLayout={onLayout}>
        {width > 0 && values.length > 0 && (
          <Svg width={width} height={height}>
            <Defs>
              <LinearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={theme.colors.accent} stopOpacity={0.35} />
                <Stop offset="1" stopColor={theme.colors.accent} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Path d={`${line} L ${x(last)} ${height} L ${x(0)} ${height} Z`} fill="url(#fill)" />
            <Path
              d={line}
              stroke={lineColor}
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <Circle
              cx={Math.min(x(last), width - 6)}
              cy={y(values[last] ?? 0)}
              r={5}
              fill={lineColor}
              stroke={theme.colors.ink}
              strokeWidth={2}
            />
          </Svg>
        )}
      </View>
      <View style={styles.axis}>
        {labels.map((l, i) => (
          <AppText key={i} variant="caption" tone="onInkMuted">
            {l}
          </AppText>
        ))}
      </View>
    </View>
  );
}

interface PairBarsProps {
  pairs: readonly { income: number; spent: number }[];
  labels: readonly string[];
  height?: number;
}

/** «По месяцам»: income and spending side by side per month, on one scale. */
export function PairBars({ pairs, labels, height = 110 }: PairBarsProps) {
  const theme = useTheme();
  const styles = useStyles();
  const max = Math.max(1, ...pairs.flatMap((p) => [p.income, p.spent]));
  const h = (v: number) => (v > 0 ? Math.max(3, Math.round((v / max) * height)) : 0);
  return (
    <View
      style={styles.bars}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {pairs.map((p, i) => (
        <View key={i} style={styles.barColumn}>
          <View style={[styles.pair, { height }]}>
            <View
              style={[styles.bar, { height: h(p.income), backgroundColor: theme.colors.success }]}
            />
            <View
              style={[styles.bar, { height: h(p.spent), backgroundColor: theme.colors.accent }]}
            />
          </View>
          <AppText variant="caption" tone="secondary">
            {labels[i]}
          </AppText>
        </View>
      ))}
    </View>
  );
}

interface DonutProps {
  slices: readonly { value: number; color: string }[];
  size?: number;
  children?: React.ReactNode;
}

/** The category ring; whatever is passed as children sits in its middle. */
export function Donut({ slices, size = 128, children }: DonutProps) {
  const styles = useStyles();
  const stroke = size * 0.16;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const total = slices.reduce((s, x) => s + x.value, 0) || 1;
  const gap = slices.length > 1 ? 2 : 0;
  // Where each slice starts along the ring: the sum of the slices before it.
  const lengths = slices.map((s) => (s.value / total) * c);
  const starts = lengths.map((_, i) => lengths.slice(0, i).reduce((a, b) => a + b, 0));
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} style={styles.ring}>
        {slices.map((s, i) => (
          <Circle
            key={i}
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={s.color}
            strokeWidth={stroke}
            fill="none"
            strokeDasharray={`${Math.max(0, (lengths[i] ?? 0) - gap)} ${c}`}
            strokeDashoffset={-(starts[i] ?? 0)}
          />
        ))}
      </Svg>
      <View style={styles.center}>{children}</View>
    </View>
  );
}

const useStyles = makeStyles((t) => ({
  axis: { flexDirection: 'row', justifyContent: 'space-between', marginTop: t.spacing.sm },
  bars: { flexDirection: 'row', gap: t.spacing.sm },
  barColumn: { flex: 1, alignItems: 'center', gap: 6 },
  pair: { flexDirection: 'row', alignItems: 'flex-end', gap: 3 },
  bar: { width: 12, borderRadius: 4 },
  // Start at 12 o'clock and go clockwise.
  ring: { transform: [{ rotate: '-90deg' }] },
  center: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
