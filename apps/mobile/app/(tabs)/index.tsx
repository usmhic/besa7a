import {
  FEELS,
  whatNow,
  type DayPatch,
  type Locale,
  type Meal,
  type Messages,
  type Workout,
} from '@besa7a/core';
import { router } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { amount, dayName, fill, number, sleep } from '../../src/format';
import { tapped } from '../../src/haptics';
import { Icon, Mark, type IconName } from '../../src/icons';
import { Exercise, Plate, useCalm } from '../../src/pictures';
import { useStore } from '../../src/store';
import { brand, radius, space, useColors } from '../../src/theme';
import { Button, Card, Row, Screen, Text } from '../../src/ui';

export default function Today() {
  const { t, today, locale, offline, refresh } = useStore();
  const colors = useColors();
  if (!today) {
    return (
      <Screen>
        <Text color={colors.muted}>{offline ? t.errors.network : t.common.loading}</Text>
        {offline ? <Button label={t.common.retry} onPress={refresh} /> : null}
      </Screen>
    );
  }
  return (
    <Screen>
      <Row>
        <Mark size={44} />
        <View style={styles.fill}>
          <Text size="heading">{t.greeting}</Text>
          <Text size="small" color={colors.muted}>
            {dayName(today.date, locale, 'long')}
          </Text>
        </View>
      </Row>
      {offline ? (
        <Text size="small" color={colors.muted} accessibilityLiveRegion="polite">
          {t.common.offline}
        </Text>
      ) : null}
      <NowCard />
      <Ready />
      <Move />
      <Eat />
    </Screen>
  );
}

/** The one next thing, so nobody has to think. Everything below it is detail. */
function NowCard() {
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
    detail = mealFacts(now.meal, t, locale);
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
        <View style={styles.picture}>
          <Plate dish={now.meal.dish} size={210} />
        </View>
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
    <Row>
      <Button
        kind="onDarkPlain"
        label={t.eat.swap}
        onPress={() => update({ meals: { [meal.slot]: { dish: meal.next } } })}
      />
      <Button kind="onDark" label={t.eat.eaten} onPress={() => update(ticked(meal, true))} />
    </Row>
  );
}

/** How the body is doing, in a few words, and why. */
function Ready() {
  const { t, today, locale, update } = useStore();
  const colors = useColors();
  const { ready, signals, feel } = today!;
  const facts: [IconName, string][] = [];
  if (signals.sleepMinutes) facts.push(['moon', sleep(signals.sleepMinutes, t)]);
  if (signals.restingHr) facts.push(['heart', number(Math.round(signals.restingHr), locale)]);
  if (signals.steps) facts.push(['steps', number(signals.steps, locale)]);
  return (
    <Card>
      <View>
        <Text size="heading">{t.ready[ready.level]}</Text>
        <Text color={colors.muted}>
          {ready.reasons.map((reason) => t.reasons[reason]).join(' ')}
        </Text>
      </View>
      {facts.length > 0 ? (
        <Row style={styles.facts}>
          {facts.map(([icon, text]) => (
            <Row key={icon} style={styles.fact}>
              <Icon name={icon} color={colors.muted} size={18} />
              <Text size="strong">{text}</Text>
            </Row>
          ))}
        </Row>
      ) : null}
      {signals.sleepMinutes ? null : (
        <Quick
          label={t.sleepTitle}
          options={SLEEPS.map(([value]) => ({ value, label: t.sleeps[value] }))}
          selected={null}
          onPress={(value) => update({ sleepMinutes: new Map(SLEEPS).get(value) })}
        />
      )}
      <Quick
        label={t.feelTitle}
        options={FEELS.map((value) => ({ value, label: t.feels[value] }))}
        selected={feel ?? null}
        // A second tap takes it back.
        onPress={(value) => update({ feel: feel === value ? null : value })}
      />
    </Card>
  );
}

/** Rough answers are enough: only the difference between short and fine changes the day. */
const SLEEPS: ['bad' | 'short' | 'good', number][] = [
  ['bad', 270],
  ['short', 330],
  ['good', 450],
];

/** One question, one tap, all answers in a row. */
function Quick<T extends string>(props: {
  label: string;
  options: { value: T; label: string }[];
  selected: T | null;
  onPress: (value: T) => Promise<void>;
}) {
  const colors = useColors();
  return (
    <View style={styles.quick}>
      <Text size="small" color={colors.muted}>
        {props.label}
      </Text>
      <Row style={styles.answers} accessibilityRole="radiogroup" accessibilityLabel={props.label}>
        {props.options.map(({ value, label }) => {
          const on = props.selected === value;
          return (
            <Pressable
              key={value}
              accessibilityRole="radio"
              aria-checked={on}
              onPress={() => {
                tapped();
                void props.onPress(value);
              }}
              style={[styles.answer, { backgroundColor: on ? colors.primary : colors.soft }]}
            >
              <Text size="small" center color={on ? colors.onPrimary : colors.ink}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </Row>
    </View>
  );
}

const dishName = (meal: Meal, t: Messages) => t.dishes[meal.dish as keyof Messages['dishes']] ?? '';
const mealFacts = (meal: Meal, t: Messages, locale: Locale) =>
  `${t.portions[meal.portion]} · ${number(meal.kcal, locale)} ${t.common.kcal}`;
/** The dish goes along, so the history keeps what was really eaten. */
const ticked = (meal: Meal, eaten: boolean): DayPatch => ({
  meals: { [meal.slot]: { eaten, dish: meal.dish } },
});
const workoutTitle = ({ kind, sports }: Workout, t: Messages) =>
  kind === 'sport' && sports[0] ? t.sports[sports[0]] : t.kinds[kind];

function WorkoutButton({ onDark }: { onDark?: boolean }) {
  const { t, today, update } = useStore();
  const { kind } = today!.workout;
  const strength = kind === 'strength';
  return (
    <Button
      kind={onDark ? 'onDark' : 'primary'}
      label={strength ? t.move.start : t.move.done}
      onPress={() =>
        strength ? router.push('/workout') : update({ workout: { kind, effort: 'right' } })
      }
    />
  );
}

function Move() {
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

function Eat() {
  const { t, today, locale } = useStore();
  const colors = useColors();
  const { food } = today!;
  return (
    <Section title={t.eat.title}>
      <Text size="small" color={colors.muted}>
        {fill(t.eat.about, {
          kcal: number(food.kcal, locale),
          protein: food.protein,
        })}
      </Text>
      {food.meals.map((meal) => (
        <MealRow key={meal.slot} meal={meal} />
      ))}
      <Text size="small" color={colors.muted}>
        {[...food.notes.map((note) => t.foodNotes[note]), t.eat.estimates].join(' ')}
      </Text>
    </Section>
  );
}

function MealRow({ meal }: { meal: Meal }) {
  const { t, locale, update } = useStore();
  const colors = useColors();
  const name = dishName(meal, t);
  return (
    <Row>
      <Pressable
        accessibilityRole="checkbox"
        aria-checked={meal.eaten}
        accessibilityLabel={`${t.slots[meal.slot]}: ${name}. ${t.eat.eaten}`}
        onPress={() => {
          tapped();
          void update(ticked(meal, !meal.eaten));
        }}
        style={[styles.row, styles.fill]}
      >
        <View>
          <View style={meal.eaten && styles.eaten}>
            <Plate dish={meal.dish} size={76} />
          </View>
          <View style={styles.badge}>
            <Tick on={meal.eaten} />
          </View>
        </View>
        <View style={styles.fill}>
          <Text size="small" color={colors.muted}>
            {t.slots[meal.slot]}
          </Text>
          <Text size="strong">{name}</Text>
          <Text size="small" color={colors.muted}>
            {mealFacts(meal, t, locale)}
          </Text>
        </View>
      </Pressable>
      {meal.eaten ? null : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t.slots[meal.slot]}: ${t.eat.swap}`}
          onPress={() => {
            tapped();
            void update({ meals: { [meal.slot]: { dish: meal.next } } });
          }}
          style={[styles.swap, { backgroundColor: colors.soft }]}
        >
          <Icon name="swap" color={colors.ink} size={20} />
        </Pressable>
      )}
    </Row>
  );
}

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <Card>
    <Text size="heading">{title}</Text>
    {children}
  </Card>
);

function Tick({ on, label }: { on: boolean; label?: string }) {
  const colors = useColors();
  return (
    <View
      accessibilityLabel={label}
      style={[
        styles.tick,
        on
          ? { borderColor: brand.lime, backgroundColor: brand.lime }
          : { borderColor: colors.muted, backgroundColor: colors.surface },
      ]}
    >
      {on ? <Icon name="check" color={brand.ink} size={18} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  picture: { alignItems: 'center' },
  items: { gap: space.s },
  thumb: { backgroundColor: brand.aubergine, borderRadius: 12, overflow: 'hidden' },
  eaten: { opacity: 0.45 },
  // The tick sits on the edge of the plate.
  badge: { position: 'absolute', bottom: -6, end: -8 },
  fill: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  hero: { backgroundColor: brand.aubergine, borderRadius: radius, padding: space.l, gap: space.l },
  facts: { flexWrap: 'wrap', columnGap: space.l, rowGap: space.s },
  fact: { gap: space.s },
  quick: { gap: space.s },
  answers: { gap: space.s },
  answer: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: 14,
    paddingHorizontal: 4,
  },
  tick: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
