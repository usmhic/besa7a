import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { finished } from './haptics';
import { brand } from './theme';
import { Text } from './ui';

/** Counts by the clock, so it is still right after a look at another app. */
export function useCountdown(seconds: number, running: boolean, onEnd: () => void): number {
  const [left, setLeft] = useState(seconds);
  const end = useRef(onEnd);
  end.current = onEnd;
  useEffect(() => {
    setLeft(seconds);
    if (!running) return;
    const until = Date.now() + seconds * 1000;
    const timer = setInterval(() => {
      const now = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setLeft(now);
      if (now > 0) return;
      clearInterval(timer);
      finished();
      end.current();
    }, 200);
    return () => clearInterval(timer);
  }, [seconds, running]);
  return left;
}

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** The time left, in a ring that empties. On aubergine. */
export function Ring({ left, total, size }: { left: number; total: number; size: number }) {
  const width = size / 16;
  const radius = (size - width) / 2;
  const round = 2 * Math.PI * radius;
  const circle = { cx: size / 2, cy: size / 2, r: radius, strokeWidth: width, fill: 'none' };
  return (
    <View
      style={{ width: size, height: size, direction: 'ltr' }}
      accessibilityRole="timer"
      accessibilityLabel={clock(left)}
    >
      <Svg width={size} height={size} style={styles.ring}>
        <Circle {...circle} stroke="#5a2b70" />
        <Circle
          {...circle}
          stroke={brand.lime}
          strokeLinecap="round"
          strokeDasharray={round}
          strokeDashoffset={round * (1 - left / total)}
        />
      </Svg>
      <View style={styles.time}>
        <Text
          size="title"
          color="#ffffff"
          center
          style={{ fontSize: size / 4, lineHeight: size / 2.6, fontVariant: ['tabular-nums'] }}
        >
          {clock(left)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // It starts at the top.
  ring: { transform: [{ rotate: '-90deg' }] },
  time: { ...StyleSheet.absoluteFill, justifyContent: 'center' },
});
