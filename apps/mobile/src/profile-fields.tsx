import { AVOIDS, GOALS, LEVELS, PLACES, SEXES, SPORTS, type Profile } from '@besa7a/core';
import { StyleSheet, Switch, View } from 'react-native';
import { useStore } from './store';
import { space, useColors } from './theme';
import { Card, Choices, Field, Row, Text, toNumber } from './ui';

/** A profile while it is being typed: numbers are still text. */
export type Draft = Omit<Profile, 'birthYear' | 'heightCm' | 'weightKg'> &
  Record<'birthYear' | 'heightCm' | 'weightKg', string>;

export const toDraft = (profile: Profile): Draft => ({
  ...profile,
  birthYear: String(profile.birthYear),
  heightCm: String(profile.heightCm),
  weightKg: String(profile.weightKg),
});
export const fromDraft = (draft: Draft): Profile => ({
  ...draft,
  birthYear: toNumber(draft.birthYear),
  heightCm: toNumber(draft.heightCm),
  weightKg: toNumber(draft.weightKg),
});
export const bodyIsFilled = (draft: Draft): boolean =>
  [draft.birthYear, draft.heightCm, draft.weightKg].every((text) => toNumber(text) > 0);

interface Props {
  draft: Draft;
  change: (part: Partial<Draft>) => void;
}

const options = <T extends string>(values: readonly T[], labels: Record<T, string>) =>
  values.map((value) => ({ value, label: labels[value] }));

const toggled = <T,>(list: readonly T[], item: T): T[] =>
  list.includes(item) ? list.filter((other) => other !== item) : [...list, item];

export function GoalFields({ draft, change, label }: Props & { label?: string }) {
  const { t } = useStore();
  return (
    <Choices
      label={label}
      options={options(GOALS, t.goals)}
      selected={[draft.goal]}
      onPress={(goal) => change({ goal })}
    />
  );
}

export function BodyFields({ draft, change }: Props) {
  const { t } = useStore();
  return (
    <>
      <Choices
        label={t.fields.sex}
        options={options(SEXES, t.sexes)}
        selected={[draft.sex]}
        onPress={(sex) => change({ sex })}
      />
      <Field
        label={t.fields.birthYear}
        value={draft.birthYear}
        onChangeText={(birthYear) => change({ birthYear })}
        inputMode="numeric"
        maxLength={4}
        placeholder="1995"
      />
      <Row style={styles.pair}>
        <Field
          label={t.fields.height}
          suffix={t.common.cm}
          value={draft.heightCm}
          onChangeText={(heightCm) => change({ heightCm })}
          inputMode="numeric"
          maxLength={3}
          placeholder="170"
          style={styles.half}
        />
        <Field
          label={t.fields.weight}
          suffix={t.common.kg}
          value={draft.weightKg}
          onChangeText={(weightKg) => change({ weightKg })}
          inputMode="decimal"
          maxLength={5}
          placeholder="70"
          style={styles.half}
        />
      </Row>
    </>
  );
}

export function TrainFields({ draft, change }: Props) {
  const { t } = useStore();
  return (
    <>
      <Choices
        label={t.fields.place}
        options={options(PLACES, t.places)}
        selected={[draft.place]}
        onPress={(place) => change({ place })}
      />
      <Choices
        label={t.fields.level}
        options={options(LEVELS, t.levels)}
        selected={[draft.level]}
        onPress={(level) => change({ level })}
      />
      <Choices
        label={t.fields.days}
        options={[2, 3, 4, 5].map((value) => ({ value, label: String(value) }))}
        selected={[draft.daysPerWeek]}
        onPress={(daysPerWeek) => change({ daysPerWeek })}
      />
      <Choices
        multiple
        label={t.fields.sports}
        options={options(SPORTS, t.sports)}
        selected={draft.sports}
        onPress={(sport) => change({ sports: toggled(draft.sports, sport) })}
      />
    </>
  );
}

export function FoodFields({ draft, change, label }: Props & { label?: string }) {
  const { t } = useStore();
  const colors = useColors();
  return (
    <>
      <Choices
        multiple
        label={label}
        options={options(AVOIDS, t.avoids)}
        selected={draft.avoid}
        onPress={(item) => change({ avoid: toggled(draft.avoid, item) })}
      />
      <Card>
        <Row>
          <View style={styles.half}>
            <Text size="strong">{t.fields.fasting}</Text>
            <Text size="small" color={colors.muted}>
              {t.fields.fastingHint}
            </Text>
          </View>
          <Switch
            accessibilityLabel={t.fields.fasting}
            value={draft.fasting}
            onValueChange={(fasting) => change({ fasting })}
            trackColor={{ true: colors.primary, false: colors.line }}
          />
        </Row>
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  pair: { alignItems: 'flex-end', gap: space.m },
  half: { flex: 1, minWidth: 0 },
});
