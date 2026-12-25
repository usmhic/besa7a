import { type Messages } from '@besa7a/core';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { LanguageChoice } from '../src/language';
import { Mark } from '../src/icons';
import { LoginFields } from '../src/login-fields';
import {
  BodyFields,
  bodyIsFilled,
  FoodFields,
  fromDraft,
  GoalFields,
  TrainFields,
  type Draft,
} from '../src/profile-fields';
import { useStore } from '../src/store';
import { space, useColors } from '../src/theme';
import { Button, Row, Screen, Text } from '../src/ui';

const EMPTY: Draft = {
  goal: 'fit',
  sex: 'other',
  birthYear: '',
  heightCm: '',
  weightKg: '',
  daysPerWeek: 3,
  place: 'gym',
  level: 'new',
  sports: [],
  avoid: [],
  fasting: false,
};
const STEPS = [
  'goalTitle',
  'bodyTitle',
  'trainTitle',
  'foodTitle',
] as const satisfies readonly (keyof Messages['welcome'])[];

export default function Welcome() {
  const { t, start, signIn } = useStore();
  const colors = useColors();
  const [step, setStep] = useState(-1);
  const [returning, setReturning] = useState(false);
  const [draft, setDraft] = useState(EMPTY);
  const change = (part: Partial<Draft>) => setDraft((now) => ({ ...now, ...part }));
  const title = STEPS[step];

  if (returning) {
    return (
      <Screen>
        <Text size="title">{t.me.signIn}</Text>
        <LoginFields label={t.me.signIn} submit={signIn} />
        <Button kind="plain" label={t.common.back} onPress={() => setReturning(false)} />
      </Screen>
    );
  }

  if (!title) {
    return (
      <Screen
        footer={
          <>
            <Button label={t.welcome.start} onPress={() => setStep(0)} />
            <Button kind="plain" label={t.welcome.haveAccount} onPress={() => setReturning(true)} />
          </>
        }
      >
        <LanguageChoice />
        <View style={styles.hero}>
          <Mark size={112} />
          <Text size="title" center>
            {t.welcome.title}
          </Text>
          <Text color={colors.muted} center>
            {t.welcome.body}
          </Text>
        </View>
      </Screen>
    );
  }

  const last = step === STEPS.length - 1;
  return (
    <Screen
      footer={
        <Row>
          <Button kind="plain" label={t.common.back} onPress={() => setStep(step - 1)} />
          <Button
            label={last ? t.welcome.finish : t.common.next}
            disabled={step === 1 && !bodyIsFilled(draft)}
            onPress={() => (last ? start(fromDraft(draft)) : setStep(step + 1))}
          />
        </Row>
      }
    >
      <Row style={styles.progress} accessibilityLabel={`${step + 1} / ${STEPS.length}`}>
        {STEPS.map((name, index) => (
          <View
            key={name}
            style={[styles.dot, { backgroundColor: index <= step ? colors.primary : colors.line }]}
          />
        ))}
      </Row>
      <Text size="title">{t.welcome[title]}</Text>
      {step === 0 ? <GoalFields draft={draft} change={change} /> : null}
      {step === 1 ? (
        <>
          <Text color={colors.muted}>{t.welcome.bodyHint}</Text>
          <BodyFields draft={draft} change={change} />
        </>
      ) : null}
      {step === 2 ? <TrainFields draft={draft} change={change} /> : null}
      {last ? (
        <>
          <Text color={colors.muted}>{t.welcome.foodHint}</Text>
          <FoodFields draft={draft} change={change} />
          <Text size="small" color={colors.muted}>
            {t.welcome.medical}
          </Text>
          <Text size="small" color={colors.muted}>
            {t.welcome.consent}
          </Text>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: space.l, paddingTop: 56 },
  progress: { gap: space.s },
  dot: { flex: 1, height: 6, borderRadius: 3 },
});
