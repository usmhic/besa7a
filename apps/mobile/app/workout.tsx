import { EFFORTS, musclesOf, type ExerciseId, type ExerciseItem } from '@besa7a/core';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { amount, fill } from '../src/format';
import { tapped } from '../src/haptics';
import { Icon, Mark } from '../src/icons';
import { Exercise, useCalm } from '../src/pictures';
import { useStore } from '../src/store';
import { brand, space, useColors } from '../src/theme';
import { Button, Card, Row, Screen, Text } from '../src/ui';

/** The whole session on one page: read it, do it, tap once per round. */
export default function WorkoutScreen() {
  const { t, today, update } = useStore();
  const colors = useColors();
  // What was on screen when the session began: a sync halfway must not change it.
  const [workout] = useState(today?.workout);
  const [round, setRound] = useState(1);
  const [stage, setStage] = useState<'rounds' | 'finisher' | 'effort' | 'done'>('rounds');
  // One movement at a time. The first starts by itself.
  const calm = useCalm();
  const [shown, setShown] = useState<ExerciseId | null>(null);
  const stop = useCallback(() => setShown(null), []);
  const first = workout?.items[0]?.id;
  useEffect(() => {
    if (!calm && first) setShown(first);
  }, [calm, first]);
  const close = () => router.replace('/');
  if (!workout) return null;

  const next = () => {
    tapped();
    if (stage === 'rounds' && round < workout.rounds) setRound(round + 1);
    else if (stage === 'rounds' && workout.finisher) setStage('finisher');
    else setStage('effort');
  };

  if (stage === 'done') {
    return (
      <Screen footer={<Button label={t.common.close} onPress={close} />}>
        <View style={styles.center}>
          <Mark size={140} />
          <Text size="title" center accessibilityLiveRegion="polite">
            {t.move.wellDone}
          </Text>
        </View>
      </Screen>
    );
  }
  if (stage === 'effort') {
    return (
      <Screen
        footer={<Button kind="plain" label={t.common.back} onPress={() => setStage('rounds')} />}
      >
        <View style={styles.center}>
          <Text size="title" center>
            {t.move.howWasIt}
          </Text>
        </View>
        {EFFORTS.map((effort) => (
          <Button
            key={effort}
            label={t.efforts[effort]}
            onPress={async () => {
              await update({ workout: { kind: 'strength', effort } });
              setStage('done');
            }}
          />
        ))}
      </Screen>
    );
  }

  const items = stage === 'finisher' ? [workout.finisher!] : workout.items;
  const last = stage === 'finisher' || (round === workout.rounds && !workout.finisher);
  return (
    <Screen
      footer={
        <Row>
          <Button kind="plain" label={t.common.close} onPress={close} />
          <Button label={last ? t.move.finish : t.move.nextRound} onPress={next} />
        </Row>
      }
    >
      <Text size="title" accessibilityLiveRegion="polite">
        {stage === 'finisher'
          ? t.move.finisher
          : fill(t.move.roundOf, { n: round, total: workout.rounds })}
      </Text>
      {stage === 'rounds' && round === 1 ? <Text color={colors.muted}>{t.move.warmup}</Text> : null}
      {items.map((item) => (
        <ExerciseCard
          key={item.id}
          item={item}
          playing={shown === item.id}
          onPlay={() => setShown(shown === item.id ? null : item.id)}
          onEnd={stop}
        />
      ))}
      <Text size="small" color={colors.muted}>
        {[
          items.some((item) => item.loaded) ? t.move.loadHint : '',
          stage === 'rounds' ? t.move.restHint : '',
          t.move.stopIfPain,
        ]
          .filter(Boolean)
          .join(' ')}
      </Text>
    </Screen>
  );
}

function ExerciseCard(props: {
  item: ExerciseItem;
  playing: boolean;
  onPlay: () => void;
  onEnd: () => void;
}) {
  const { item, playing, onPlay, onEnd } = props;
  const { t } = useStore();
  const colors = useColors();
  const [name, how] = t.exercises[item.id];
  return (
    <Card style={styles.exercise}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name}: ${playing ? t.move.pause : t.move.play}`}
        onPress={onPlay}
        style={styles.stage}
      >
        <Exercise id={item.id} height={190} playing={playing} onEnd={onEnd} />
        <View style={styles.play}>
          <Icon name={playing ? 'pause' : 'play'} color={brand.lime} />
        </View>
        <Row style={styles.muscles}>
          {musclesOf(item.id).map((muscle) => (
            <Text key={muscle} size="small" color={brand.lime}>
              {t.muscles[muscle]}
            </Text>
          ))}
        </Row>
      </Pressable>
      <Text size="heading">{name}</Text>
      <Text size="strong">
        {[amount(item, t), item.heavier ? t.move.heavier : ''].filter(Boolean).join(' · ')}
      </Text>
      <Text color={colors.muted}>{how}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', gap: space.l, paddingVertical: 56 },
  exercise: { gap: 2 },
  stage: {
    backgroundColor: brand.aubergine,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: space.m,
  },
  play: { position: 'absolute', top: 12, end: 12 },
  muscles: { position: 'absolute', top: 12, start: 14, columnGap: 10, flexWrap: 'wrap', end: 48 },
});
