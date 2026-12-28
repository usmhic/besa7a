import { whatNow } from '@besa7a/core';
import { StyleSheet, View } from 'react-native';
import { Section } from './section';
import { Tick } from './tick';
import { WorkoutButton, workoutTitle } from './workout-button';
import { amount, fill } from '@/domain/format';
import { Exercise } from '@/parts/pictures';
import { useStore } from '@/state/store';
import { brand, Button, Row, space, Text, useColors } from '@/ui';

export function Move() {
  const { t, today, update } = useStore();
  const colors = useColors();
  const { workout } = today!;
  const strength = workout.kind === 'strength';
  // The button is already in the card on top then.
  const isNext = whatNow(today!, new Date().getHours()).kind === 'workout';
  const facts = [`${workout.minutes} ${t.common.min}`];
  if (strength && workout.rounds > 1) facts.push(fill(t.move.rounds, { n: workout.rounds }));
  const others = workout.sports.slice(1).map((sport) => t.sports[sport]);
  return (
    <Section title={t.move.title}>
      <Row>
        <View style={styles.fill}>
          <Text size="strong">{workoutTitle(workout, t)}</Text>
          <Text size="small" color={colors.muted}>
            {facts.join(' · ')}
          </Text>
          {others.length > 0 ? (
            <Text size="small" color={colors.muted}>
              {`${t.move.or} ${others.join(' · ')}`}
            </Text>
          ) : null}
        </View>
        {workout.done ? <Tick on label={t.move.done} /> : null}
      </Row>
      {workout.items.length > 0 ? (
        <View style={styles.items}>
          {workout.items.map((item) => (
            <Row key={item.id}>
              <View style={styles.thumb}>
                <Exercise id={item.id} width={76} />
              </View>
              <Text size="small" color={colors.muted} style={styles.fill}>
                {strength
                  ? t.exercises[item.id][0]
                  : `${t.exercises[item.id][0]}, ${amount(item, t)}. ${t.exercises[item.id][1]}`}
              </Text>
            </Row>
          ))}
        </View>
      ) : null}
      {workout.notes.length > 0 && !workout.done ? (
        <Text size="small">{workout.notes.map((note) => t.workoutNotes[note]).join(' ')}</Text>
      ) : null}
      {workout.recorded ? <Text size="small">{t.move.recorded}</Text> : null}
      {workout.done && !workout.recorded ? (
        <Button kind="plain" label={t.move.undo} onPress={() => update({ workout: null })} />
      ) : null}
      {workout.done || isNext ? null : <WorkoutButton />}
    </Section>
  );
}

const styles = StyleSheet.create({
  items: { gap: space.s },
  thumb: { backgroundColor: brand.aubergine, borderRadius: 12, overflow: 'hidden' },
  fill: { flex: 1, minWidth: 0 },
});
