import { type Meal } from '@besa7a/core';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Section } from './section';
import { Tick } from './tick';
import { tapped } from '@/device/haptics';
import { fill, number } from '@/domain/format';
import { dishName, servingFacts, ticked } from '@/domain/meals';
import { Plate } from '@/parts/pictures';
import { useStore } from '@/state/store';
import { Row, space, Text, useColors } from '@/ui';

export function Eat() {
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

/** The row opens the meal, the circle ticks it. */
function MealRow({ meal }: { meal: Meal }) {
  const { t, locale, update } = useStore();
  const colors = useColors();
  const name = dishName(meal, t);
  return (
    <Row>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t.slots[meal.slot]}: ${name}`}
        onPress={() => openMeal(meal)}
        style={({ pressed }) => [styles.row, styles.fill, pressed && styles.pressed]}
      >
        <View style={meal.eaten && styles.eaten}>
          <Plate dish={meal.dish} size={76} />
        </View>
        <View style={styles.fill}>
          <Text size="small" color={colors.muted}>
            {t.slots[meal.slot]}
          </Text>
          <Text size="strong">{name}</Text>
          <Text size="small" color={colors.muted}>
            {servingFacts(meal, t, locale)}
          </Text>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="checkbox"
        aria-checked={meal.eaten}
        accessibilityLabel={`${t.eat.eaten}: ${name}`}
        hitSlop={8}
        onPress={() => {
          tapped();
          void update(ticked(meal, !meal.eaten));
        }}
        style={styles.target}
      >
        <Tick on={meal.eaten} />
      </Pressable>
    </Row>
  );
}

export const openMeal = ({ slot }: Meal) =>
  router.push({ pathname: '/meal/[slot]', params: { slot } });

const styles = StyleSheet.create({
  eaten: { opacity: 0.45 },
  pressed: { opacity: 0.6 },
  target: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  fill: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.m },
});
