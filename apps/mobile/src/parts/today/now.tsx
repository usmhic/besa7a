import { type Meal, otherDish, whatNow } from '@besa7a/core';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { openMeal } from './eat';
import { WorkoutButton, workoutTitle } from './workout-button';
import { dishName, servingFacts, ticked } from '@/domain/meals';
import { Exercise, Plate, useCalm } from '@/parts/pictures';
import { useStore } from '@/state/store';
import { brand, Button, Buttons, radius, space, Text } from '@/ui';

/** The one next thing, so nobody has to think. Everything below it is detail. */
export function NowCard() {
  const { t, today, locale } = useStore();
  const { workout } = today!;
  const now = whatNow(today!, new Date().getHours());
  const later = now.kind === 'meal' && now.later;
  const calm = useCalm();
  const [moving, setMoving] = useState(true);
  const stop = useCallback(() => setMoving(false), []);
  let title = t.now.allDone;
  let detail = t.now.allDoneBody;
  if (now.kind === 'meal') {
    title = dishName(now.meal, t);
    detail = servingFacts(now.meal, t, locale);
  }
  if (now.kind === 'workout') {
    title = workoutTitle(workout, t);
    detail = `${workout.minutes} ${t.common.min}`;
  }
  return (
    <View style={styles.hero}>
      {now.kind === 'done' ? null : (
        <Text size="strong" color="#e3d3ea">
          {[
            later ? t.now.later : t.now.title,
            now.kind === 'meal' ? t.slots[now.meal.slot] : t.move.title,
          ].join(' · ')}
        </Text>
      )}
      {now.kind === 'meal' ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={title}
          onPress={() => openMeal(now.meal)}
          style={styles.picture}
        >
          <Plate dish={now.meal.dish} size={210} />
        </Pressable>
      ) : null}
      {now.kind === 'workout' && workout.items[0] ? (
        <View style={styles.picture}>
          <Exercise id={workout.items[0].id} width={270} playing={!calm && moving} onEnd={stop} />
        </View>
      ) : null}
      <View>
        <Text size="title" color={brand.lime}>
          {title}
        </Text>
        <Text color="#ffffff">{detail}</Text>
      </View>
      {now.kind === 'meal' && !later ? <NowMeal meal={now.meal} /> : null}
      {now.kind === 'workout' ? <WorkoutButton onDark /> : null}
    </View>
  );
}

function NowMeal({ meal }: { meal: Meal }) {
  const { t, update } = useStore();
  return (
    <Buttons>
      <Button
        kind="onDarkPlain"
        label={t.eat.swap}
        onPress={() => update({ meals: { [meal.slot]: { dish: otherDish(meal) } } })}
      />
      <Button kind="onDark" label={t.eat.eaten} onPress={() => update(ticked(meal, true))} />
    </Buttons>
  );
}

const styles = StyleSheet.create({
  picture: { alignItems: 'center' },
  hero: { backgroundColor: brand.aubergine, borderRadius: radius, padding: space.l, gap: space.l },
});
