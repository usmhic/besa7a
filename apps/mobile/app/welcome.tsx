import { LOCALE_NAMES, LOCALES, type Messages } from '@besa7a/core';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Mark } from '../src/icons';
import { LoginFields } from '../src/login-fields';
import { Form } from '../src/native/form';
import { Segments } from '../src/native/segments';
import {
  BodyFields,
  bodyIsFilled,
  FoodFields,
  fromDraft,
  GoalFields,
  HealthFields,
  TrainFields,
  type Draft,
} from '../src/profile-fields';
import { Exercise, Plate, useCalm } from '../src/pictures';
import { useStore } from '../src/store';
import { brand, radius, space, useColors } from '../src/theme';
import { Button, Buttons, Page, Row, Screen, Text } from '../src/ui';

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
  conditions: [],
  sugarMedicine: false,
  fasting: false,
};
const STEPS = [
  'goalTitle',
  'bodyTitle',
  'trainTitle',
  'healthTitle',
  'foodTitle',
] as const satisfies readonly (keyof Messages['welcome'])[];

export default function Welcome() {
  const { t, locale, setLocale, start, signIn } = useStore();
  const colors = useColors();
  const calm = useCalm();
  const [step, setStep] = useState(-1);
  const [returning, setReturning] = useState(false);
  const [draft, setDraft] = useState(EMPTY);
  const change = (part: Partial<Draft>) => setDraft((now) => ({ ...now, ...part }));
  const title = STEPS[step];

  if (returning) {
    return (
      <Screen bare>
        <Text size="title">{t.me.signIn}</Text>
        <LoginFields label={t.me.signIn} submit={signIn} />
        <Button kind="plain" label={t.common.back} onPress={() => setReturning(false)} />
      </Screen>
    );
  }

  if (!title) {
    return (
      <Screen
        bare
        footer={
          <>
            <Button label={t.welcome.start} onPress={() => setStep(0)} />
            <Button kind="plain" label={t.welcome.haveAccount} onPress={() => setReturning(true)} />
          </>
        }
      >
        <Segments
          label={t.me.language}
          options={LOCALES.map((value) => ({ value, label: LOCALE_NAMES[value] }))}
          selected={locale}
          onSelect={setLocale}
        />
        <View style={styles.stage}>
          <Exercise id="gobletSquat" playing={!calm} />
          <View style={styles.plate}>
            <Plate dish="veggieCouscous" size={128} />
          </View>
          <View style={styles.mark}>
            <Mark size={52} />
          </View>
        </View>
        <View style={styles.hero}>
          <Text size="title">{t.welcome.title}</Text>
          <Text color={colors.muted}>{t.welcome.body}</Text>
        </View>
      </Screen>
    );
  }

  const last = step === STEPS.length - 1;
  return (
    <Page
      bare
      footer={
        <Buttons>
          <Button kind="plain" label={t.common.back} onPress={() => setStep(step - 1)} />
          <Button
            label={last ? t.welcome.finish : t.common.next}
            disabled={step === 1 && !bodyIsFilled(draft)}
            onPress={() => (last ? start(fromDraft(draft)) : setStep(step + 1))}
          />
        </Buttons>
      }
    >
      <View style={styles.top}>
        <Row style={styles.progress} accessibilityLabel={`${step + 1} / ${STEPS.length}`}>
          {STEPS.map((name, index) => (
            <View
              key={name}
              style={[
                styles.dot,
                { backgroundColor: index <= step ? colors.primary : colors.line },
              ]}
            />
          ))}
        </Row>
        <Text size="title">{t.welcome[title]}</Text>
        {title === 'healthTitle' ? <Text color={colors.muted}>{t.welcome.healthHint}</Text> : null}
        {last ? <Text color={colors.muted}>{t.welcome.foodHint}</Text> : null}
      </View>
      {/* A new form for each step starts at its top. */}
      <Form key={title}>
        {step === 0 ? <GoalFields draft={draft} change={change} /> : null}
        {step === 1 ? (
          <BodyFields draft={draft} change={change} footer={t.welcome.bodyHint} />
        ) : null}
        {step === 2 ? <TrainFields draft={draft} change={change} /> : null}
        {title === 'healthTitle' ? <HealthFields draft={draft} change={change} /> : null}
        {last ? <FoodFields draft={draft} change={change} footer={t.welcome.consent} /> : null}
      </Form>
    </Page>
  );
}

const styles = StyleSheet.create({
  stage: { backgroundColor: brand.aubergine, borderRadius: radius, marginBottom: space.l },
  plate: { position: 'absolute', bottom: -36, end: -8 },
  mark: { position: 'absolute', top: space.m, start: space.m },
  hero: { gap: space.s, paddingTop: space.s },
  top: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    paddingHorizontal: space.l,
    paddingBottom: space.m,
    gap: space.m,
  },
  progress: { gap: space.s },
  dot: { flex: 1, height: 6, borderRadius: 3 },
});
