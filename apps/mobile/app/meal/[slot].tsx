import { useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { number } from '../../src/format';
import { tapped } from '../../src/haptics';
import { dishName, servingFacts, ticked } from '../../src/meals';
import { leave, Sheet } from '../../src/native/sheet';
import { Plate } from '../../src/pictures';
import { useStore } from '../../src/store';
import { radius, space, useColors } from '../../src/theme';
import { Button, Text } from '../../src/ui';

/** One meal, big, and everything else it could be. */
export default function MealSheet() {
  const { slot } = useLocalSearchParams<{ slot: string }>();
  const { t, today, locale, update } = useStore();
  const colors = useColors();
  const meal = today?.food.meals.find((one) => one.slot === slot);
  if (!meal) return null;
  const others = meal.options.filter((option) => option.dish !== meal.dish);
  return (
    <Sheet>
      <View style={styles.top}>
        <Plate dish={meal.dish} size={200} />
        <Text size="small" color={colors.muted}>
          {t.slots[meal.slot]}
        </Text>
        <Text size="heading" center accessibilityLiveRegion="polite">
          {dishName(meal, t)}
        </Text>
        <Text color={colors.muted} center>
          {`${servingFacts(meal, t, locale)} · ${number(meal.protein, locale)} g ${t.common.proteinShort}`}
        </Text>
      </View>
      <Button
        kind={meal.eaten ? 'plain' : 'primary'}
        label={meal.eaten ? t.eat.notEaten : t.eat.eaten}
        onPress={() => {
          void update(ticked(meal, !meal.eaten));
          leave();
        }}
      />
      {meal.eaten || others.length === 0 ? null : (
        <View style={styles.others}>
          <Text size="strong">{t.eat.choose}</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.strip}
            contentContainerStyle={styles.row}
          >
            {others.map((option) => (
              <Pressable
                key={option.dish}
                accessibilityRole="button"
                onPress={() => {
                  tapped();
                  void update({ meals: { [meal.slot]: { dish: option.dish } } });
                }}
                style={({ pressed }) => [
                  styles.option,
                  { backgroundColor: colors.surface, borderColor: colors.line },
                  pressed && styles.pressed,
                ]}
              >
                <Plate dish={option.dish} size={92} />
                <Text size="small" center numberOfLines={3}>
                  {dishName(option, t)}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  top: { alignItems: 'center', gap: 2 },
  others: { gap: space.s },
  strip: { marginHorizontal: -space.l, flexGrow: 0 },
  row: { gap: space.s, paddingHorizontal: space.l },
  option: {
    width: 136,
    alignItems: 'center',
    gap: 4,
    padding: space.s,
    paddingBottom: space.m,
    borderRadius: radius,
    borderWidth: 1,
  },
  pressed: { opacity: 0.6 },
});
