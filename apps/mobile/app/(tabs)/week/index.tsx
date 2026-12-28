import { localDate, mean, present, type Week } from '@besa7a/core';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { api } from '@/api';
import { dayName, fill, number, sleep } from '@/domain/format';
import { toNumber } from '@/domain/number';
import { WeightLine } from '@/parts/weight-line';
import { useStore } from '@/state/store';
import {
  brand,
  Button,
  Card,
  Field,
  Icon,
  radius,
  Row,
  Screen,
  space,
  Text,
  useColors,
  Columns,
} from '@/ui';

export default function WeekScreen() {
  const { t, locale, token, today, update } = useStore();
  const colors = useColors();
  const [week, setWeek] = useState<Week | null>(null);
  const [failed, setFailed] = useState(false);
  const [weight, setWeight] = useState('');

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setWeek(await api.week(token, localDate()));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [token]);
  // Again on each visit, and when something was ticked on the other tab.
  useFocusEffect(
    useCallback(() => {
      void load();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [load, today]),
  );

  if (!week) {
    return (
      <Screen>
        <Text color={colors.muted}>{failed ? t.errors.network : t.common.loading}</Text>
        {failed ? <Button label={t.common.retry} onPress={load} /> : null}
      </Screen>
    );
  }

  const workouts = week.days.filter((day) => day.workout === 'strength').length;
  const slept = present(week.days.map((day) => day.sleepMinutes));
  const walked = present(week.days.map((day) => day.steps));
  const meals = week.days.reduce((sum, day) => sum + day.mealsEaten, 0);
  const facts: [string, string][] = [
    [t.week.workouts, `${workouts} / ${week.workoutsGoal}`],
    [t.week.meals, String(meals)],
    [t.week.sleep, slept.length ? sleep(Math.round(mean(slept)), t) : t.week.none],
    [t.week.steps, walked.length ? number(Math.round(mean(walked)), locale) : t.week.none],
  ];

  return (
    <Screen wide onRefresh={load}>
      <Columns
        main={
          <>
            <View style={styles.hero}>
              <Text size="title" color={brand.lime}>
                {fill(t.week.level, { n: week.shape.level })}
              </Text>
              <View style={styles.track}>
                <View
                  style={[styles.bar, { width: `${Math.max(4, week.shape.progress * 100)}%` }]}
                />
              </View>
              <Text color="#ffffff">
                {fill(week.shape.left === 1 ? t.week.lastOne : t.week.left, {
                  n: week.shape.left,
                  next: week.shape.level + 1,
                })}
              </Text>
            </View>
            <Card>
              <Text size="heading">{t.week.title}</Text>
              <Row style={styles.days}>
                {week.days.map((day) => {
                  const trained = day.workout === 'strength' || day.workout === 'sport';
                  const moved = day.workout != null;
                  return (
                    <View key={day.date} style={styles.day}>
                      <View
                        accessibilityLabel={`${dayName(day.date, locale, 'long')}: ${
                          day.workout ? t.kinds[day.workout] : t.week.none
                        }`}
                        style={[
                          styles.dot,
                          { borderColor: moved ? brand.lime : colors.line },
                          trained && { backgroundColor: brand.lime },
                        ]}
                      >
                        {trained ? <Icon name="check" color={brand.ink} size={18} /> : null}
                      </View>
                      <Text size="small" color={colors.muted} center>
                        {dayName(day.date, locale, 'narrow')}
                      </Text>
                    </View>
                  );
                })}
              </Row>
              {facts.map(([label, value]) => (
                <Row key={label} style={styles.fact}>
                  <Text color={colors.muted}>{label}</Text>
                  <Text size="strong">{value}</Text>
                </Row>
              ))}
            </Card>
          </>
        }
        side={
          <Card>
            <Text size="heading">{t.week.weight}</Text>
            {week.weights.length > 1 ? (
              <WeightLine weights={week.weights} />
            ) : (
              <Text color={colors.muted}>{t.week.noWeight}</Text>
            )}
            <Row style={styles.add}>
              <Field
                label={t.week.addWeight}
                suffix={t.common.kg}
                value={weight}
                onChangeText={setWeight}
                inputMode="decimal"
                maxLength={5}
              />
              <View style={styles.save}>
                <Button
                  label={t.common.save}
                  disabled={!(toNumber(weight) >= 35 && toNumber(weight) <= 300)}
                  onPress={async () => {
                    await update({ weightKg: toNumber(weight) });
                    setWeight('');
                    await load();
                  }}
                />
              </View>
            </Row>
          </Card>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: brand.aubergine, borderRadius: radius, padding: space.l, gap: space.m },
  track: { height: 12, borderRadius: 6, backgroundColor: '#5a2b70', overflow: 'hidden' },
  bar: { height: 12, borderRadius: 6, backgroundColor: brand.lime },
  days: { justifyContent: 'space-between', gap: 4 },
  // Seven fit on the narrowest phone too.
  day: { flex: 1, maxWidth: 34, gap: 4 },
  dot: {
    aspectRatio: 1,
    borderRadius: 17,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fact: { justifyContent: 'space-between' },
  save: { minWidth: 120 },
  add: { alignItems: 'flex-end', gap: space.s },
});
