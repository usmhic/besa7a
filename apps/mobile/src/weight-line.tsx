import { dayNumber, type Week } from '@besa7a/core';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { dayName, number } from './format';
import { useStore } from './store';
import { useColors } from './theme';
import { Row, Text } from './ui';

const HEIGHT = 110;
const EDGE = 8;

/** Weight over time, oldest first. The two ends carry the numbers; the line carries the direction. */
export function WeightLine({ weights }: { weights: Week['weights'] }) {
  const { t, locale } = useStore();
  const colors = useColors();
  const [width, setWidth] = useState(0);
  const first = weights[0]!;
  const last = weights.at(-1)!;
  const values = weights.map((point) => point.weightKg);
  // At least 2 kg from top to bottom, so ordinary ups and downs do not look dramatic.
  const middle = (Math.max(...values) + Math.min(...values)) / 2;
  const range = Math.max(2, Math.max(...values) - Math.min(...values));
  const days = Math.max(1, dayNumber(last.date) - dayNumber(first.date));
  const points = weights.map(({ date, weightKg }) => ({
    x: EDGE + ((dayNumber(date) - dayNumber(first.date)) / days) * (width - 2 * EDGE),
    y: HEIGHT / 2 - ((weightKg - middle) / range) * (HEIGHT - 2 * EDGE),
  }));
  const end = points.at(-1)!;
  const label = (point: Week['weights'][number]) =>
    `${number(point.weightKg, locale)} ${t.common.kg}`;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${dayName(first.date, locale, 'long')}: ${label(first)}. ${dayName(last.date, locale, 'long')}: ${label(last)}.`}
    >
      {/* Time runs left to right in every language, like the numbers. */}
      <View style={styles.chart} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        {width > 0 ? (
          <Svg width={width} height={HEIGHT}>
            <Path
              d={points.map(({ x, y }, i) => `${i ? 'L' : 'M'}${x} ${y}`).join('')}
              stroke={colors.primary}
              strokeWidth={2.5}
              strokeLinejoin="round"
              strokeLinecap="round"
              fill="none"
            />
            <Circle cx={end.x} cy={end.y} r={5} fill={colors.primary} />
          </Svg>
        ) : null}
      </View>
      <Row style={styles.labels}>
        <Text size="small" color={colors.muted}>
          {label(first)}
        </Text>
        <Text size="strong">{label(last)}</Text>
      </Row>
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { height: HEIGHT, direction: 'ltr' },
  labels: { justifyContent: 'space-between', direction: 'ltr' },
});
