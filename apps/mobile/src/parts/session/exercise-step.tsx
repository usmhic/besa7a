import { type ExerciseItem, MOVES, secondsOf } from '@besa7a/core';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { tapped } from '@/device/haptics';
import { amount, fill } from '@/domain/format';
import { Ring, useCountdown } from '@/parts/countdown';
import { Exercise, useCalm } from '@/parts/pictures';
import { useStore } from '@/state/store';
import { brand, Columns, Icon, radius, Row, space, Text, useColors, useLayout } from '@/ui';

export function ExerciseStep({ item, first }: { item: ExerciseItem; first: boolean }) {
  const { t, today } = useStore();
  const colors = useColors();
  const calm = useCalm();
  const { short } = useLayout();
  const [playing, setPlaying] = useState(false);
  useEffect(() => setPlaying(!calm), [calm]);
  const stop = useCallback(() => setPlaying(false), []);
  // What must be known before starting, for someone with a condition.
  const alerts = today?.care?.alerts ?? [];
  const [name, how] = t.exercises[item.id];
  const seconds = secondsOf(item);
  const hints = [
    first ? t.move.warmup : '',
    item.loaded ? t.move.loadHint : '',
    t.move.stopIfPain,
  ].filter(Boolean);
  return (
    <Columns
      main={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${name}: ${playing ? t.move.pause : t.move.play}`}
          onPress={() => setPlaying(!playing)}
          style={styles.stage}
        >
          <View style={styles.picture}>
            <Exercise id={item.id} width={short ? 240 : '100%'} playing={playing} onEnd={stop} />
          </View>
          <Row style={styles.caption}>
            <Text size="small" color={brand.lime} style={styles.fill}>
              {MOVES[item.id].muscles.map((muscle) => t.muscles[muscle]).join(' · ')}
            </Text>
            <Icon name={playing ? 'pause' : 'play'} color={brand.lime} />
          </Row>
        </Pressable>
      }
      side={
        <>
          <View style={styles.words}>
            <Text size="title">{name}</Text>
            <Text size="heading" color={colors.primary}>
              {[amount(item, t), item.heavier ? t.move.heavier : ''].filter(Boolean).join(' · ')}
            </Text>
          </View>
          {seconds ? <Timer seconds={seconds} /> : null}
          <Text>{how}</Text>
          {first
            ? alerts.map((alert) => (
                <Text key={alert} size="strong">
                  {t.careAlerts[alert]}
                </Text>
              ))
            : null}
          <Text size="small" color={colors.muted}>
            {hints.join(' ')}
          </Text>
        </>
      }
    />
  );
}

/** For a plank, nobody should have to count. */
function Timer({ seconds }: { seconds: number }) {
  const { t } = useStore();
  const colors = useColors();
  const [running, setRunning] = useState(false);
  const left = useCountdown(seconds, running, () => setRunning(false));
  if (running) {
    return (
      <View style={styles.timer}>
        <Ring left={left} total={seconds} size={120} />
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        tapped();
        setRunning(true);
      }}
      style={({ pressed }) => [
        styles.start,
        { backgroundColor: colors.soft, opacity: pressed ? 0.6 : 1 },
      ]}
    >
      <Icon name="timer" color={colors.ink} />
      <Text size="strong">{t.move.timer}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, minWidth: 0 },
  stage: { backgroundColor: brand.aubergine, borderRadius: radius, overflow: 'hidden' },
  picture: { alignItems: 'center' },
  caption: { paddingHorizontal: space.m, paddingBottom: space.m },
  words: { gap: 2 },
  start: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
    minHeight: 48,
    borderRadius: 24,
    paddingHorizontal: space.l,
  },
  timer: {
    alignItems: 'center',
    backgroundColor: brand.aubergine,
    borderRadius: radius,
    paddingVertical: space.l,
  },
});
