import { EFFORTS, type ExerciseItem } from '@besa7a/core';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { amount, fill } from '../src/format';
import { tapped } from '../src/haptics';
import { Mark } from '../src/icons';
import { useStore } from '../src/store';
import { space, useColors } from '../src/theme';
import { Button, Card, Row, Screen, Text } from '../src/ui';

/** The whole session on one page: read it, do it, tap once per round. */
export default function WorkoutScreen() {
  const { t, today, update } = useStore();
  const colors = useColors();
  // What was on screen when the session began: a sync halfway must not change it.
  const [workout] = useState(today?.workout);
  const [round, setRound] = useState(1);
  const [stage, setStage] = useState<'rounds' | 'finisher' | 'effort' | 'done'>('rounds');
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
        <Exercise key={item.id} item={item} />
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

function Exercise({ item }: { item: ExerciseItem }) {
  const { t } = useStore();
  const colors = useColors();
  const [name, how] = t.exercises[item.id];
  return (
    <Card style={styles.exercise}>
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
});
