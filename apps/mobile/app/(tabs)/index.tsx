import { FEELS, type Meal } from '@besa7a/core';
import { router } from 'expo-router';
import { type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { amount, dayName, fill, number, sleep } from '../../src/format';
import { tapped } from '../../src/haptics';
import { Icon, Mark, type IconName } from '../../src/icons';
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
      <Ready />
      <Move />
      <Eat />
    </Screen>
  );
}

/** How the body is doing, in one word, and why. */
function Ready() {
  const { t, today, locale, update } = useStore();
  const { ready, signals, feel } = today!;
  const facts: [IconName, string][] = [];
  if (signals.sleepMinutes) facts.push(['moon', sleep(signals.sleepMinutes, t)]);
  if (signals.restingHr) facts.push(['heart', number(Math.round(signals.restingHr), locale)]);
  if (signals.steps) facts.push(['steps', number(signals.steps, locale)]);
  return (
    <View style={styles.hero}>
      <View>
        <Text size="title" color={brand.lime}>
          {t.ready[ready.level]}
        </Text>
        <Text color="#ffffff">{ready.reasons.map((reason) => t.reasons[reason]).join(' ')}</Text>
      </View>
      {facts.length > 0 ? (
        <Row style={styles.facts}>
          {facts.map(([icon, text]) => (
            <Row key={icon} style={styles.fact}>
              <Icon name={icon} color={brand.lime} size={18} />
              <Text size="strong" color="#ffffff">
                {text}
              </Text>
            </Row>
          ))}
        </Row>
      ) : null}
      <View style={styles.feel}>
        <Text size="small" color="#e3d3ea">
          {t.feelTitle}
        </Text>
        <Row style={styles.feels} accessibilityRole="radiogroup" accessibilityLabel={t.feelTitle}>
          {FEELS.map((value) => {
            const on = feel === value;
            return (
              <Pressable
                key={value}
                accessibilityRole="radio"
                aria-checked={on}
                onPress={() => {
                  tapped();
                  // A second tap takes it back.
                  void update({ feel: on ? null : value });
                }}
                style={[styles.feelChoice, on && { backgroundColor: brand.lime }]}
              >
                <Text size="small" center color={on ? brand.ink : '#ffffff'}>
                  {t.feels[value]}
                </Text>
              </Pressable>
            );
          })}
        </Row>
      </View>
    </View>
  );
}

function Move() {
  const { t, today, update } = useStore();
  const colors = useColors();
  const { workout } = today!;
  const strength = workout.kind === 'strength';
  const facts = [`${workout.minutes} ${t.common.min}`];
  if (strength && workout.rounds > 1) {
    facts.push(fill(t.move.rounds, { n: workout.rounds }));
  }
  return (
    <Section title={t.move.title}>
      <Row>
        <View style={styles.fill}>
          <Text size="strong">{t.kinds[workout.kind]}</Text>
          <Text size="small" color={colors.muted}>
            {facts.join(' · ')}
          </Text>
        </View>
        {workout.done ? <Tick on label={t.move.done} /> : null}
      </Row>
      <View>
        {workout.items.map((item) => (
          <Text key={item.id} size="small" color={colors.muted}>
            {strength
              ? t.exercises[item.id][0]
              : `${t.exercises[item.id][0]}, ${amount(item, t)}. ${t.exercises[item.id][1]}`}
          </Text>
        ))}
      </View>
      {workout.notes.length > 0 && !workout.done ? (
        <Text size="small">{workout.notes.map((note) => t.workoutNotes[note]).join(' ')}</Text>
      ) : null}
      {workout.done ? (
        <Button kind="plain" label={t.move.undo} onPress={() => update({ workout: null })} />
      ) : (
        <Button
          label={strength ? t.move.start : t.move.done}
          onPress={() =>
            strength
              ? router.push('/workout')
              : update({ workout: { kind: workout.kind, effort: 'right' } })
          }
        />
      )}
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
  const name = t.dishes[meal.dish as keyof typeof t.dishes];
  return (
    <Row>
      <Pressable
        accessibilityRole="checkbox"
        aria-checked={meal.eaten}
        accessibilityLabel={`${t.slots[meal.slot]}: ${name}. ${t.eat.eaten}`}
        onPress={() => {
          tapped();
          // The dish goes along, so the history keeps what was really eaten.
          void update({ meals: { [meal.slot]: { eaten: !meal.eaten, dish: meal.dish } } });
        }}
        style={[styles.row, styles.fill]}
      >
        <Tick on={meal.eaten} />
        <View style={styles.fill}>
          <Text size="small" color={colors.muted}>
            {t.slots[meal.slot]}
          </Text>
          <Text size="strong">{name}</Text>
          <Text size="small" color={colors.muted}>
            {`${t.portions[meal.portion]} · ${number(meal.kcal, locale)} ${t.common.kcal}`}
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
        { borderColor: on ? brand.lime : colors.muted },
        on && { backgroundColor: brand.lime },
      ]}
    >
      {on ? <Icon name="check" color={brand.ink} size={18} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  hero: { backgroundColor: brand.aubergine, borderRadius: radius, padding: space.l, gap: space.l },
  facts: { flexWrap: 'wrap', columnGap: space.l, rowGap: space.s },
  fact: { gap: space.s },
  feel: { gap: space.s },
  feels: { gap: space.s },
  feelChoice: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: 14,
    paddingHorizontal: 4,
    backgroundColor: '#5a2b70',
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
