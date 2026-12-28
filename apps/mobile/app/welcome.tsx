import { LOCALE_NAMES, LOCALES, type Messages } from '@besa7a/core';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useBack } from '@/device/back';
import { Form } from '@/native/form';
import { Segments } from '@/native/segments';
import { LoginFields } from '@/parts/login-fields';
import { Exercise, Plate, useCalm } from '@/parts/pictures';
import {
  BodyFields,
  bodyIsFilled,
  FoodFields,
  fromDraft,
  GoalFields,
  HealthFields,
  TrainFields,
  type Draft,
} from '@/parts/profile-fields';
import { useStore } from '@/state/store';
import {
  brand,
  Button,
  Buttons,
  Columns,
  Logo,
  Page,
  radius,
  Row,
  Screen,
  space,
  Text,
  useColors,
  useLayout,
} from '@/ui';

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
  const { one, short, small } = useLayout();
  const [step, setStep] = useState(-1);
  const [returning, setReturning] = useState(false);
  const [draft, setDraft] = useState(EMPTY);
  const change = (part: Partial<Draft>) => setDraft((now) => ({ ...now, ...part }));
  const title = STEPS[step];
  const back = returning ? () => setReturning(false) : () => setStep(step - 1);
  useBack(returning || title ? back : undefined);

  if (returning) {
    return (
      <Screen bare>
        <Logo height={40} />
        <Text size="title">{t.me.signIn}</Text>
        <LoginFields label={t.me.signIn} submit={signIn} />
        <Button kind="plain" label={t.common.back} onPress={back} />
      </Screen>
    );
  }

  if (!title) {
    const begin = <Button key="begin" label={t.welcome.start} onPress={() => setStep(0)} />;
    const known = (
      <Button
        key="known"
        kind="plain"
        label={t.welcome.haveAccount}
        onPress={() => setReturning(true)}
      />
    );
    return (
      <Screen
        bare
        wide
        footer={
          // On its side a phone has no height for buttons under each other.
          short ? <Buttons>{[known, begin]}</Buttons> : <>{[begin, known]}</>
        }
      >
        <Segments
          label={t.me.language}
          options={LOCALES.map((value) => ({ value, label: LOCALE_NAMES[value] }))}
          selected={locale}
          onSelect={setLocale}
        />
        <Columns
          main={
            <View style={styles.stage}>
              <Exercise
                id="gobletSquat"
                width={short ? 240 : small ? 190 : '100%'}
                playing={!calm}
              />
              <View style={styles.plate}>
                <Plate dish="veggieCouscous" size={128} />
              </View>
              <View style={styles.mark}>
                <Logo height={34} onDark />
              </View>
            </View>
          }
          side={
            <View style={styles.hero}>
              <Text size="title">{t.welcome.title}</Text>
              <Text color={colors.muted}>{t.welcome.body}</Text>
            </View>
          }
        />
      </Screen>
    );
  }

  const last = step === STEPS.length - 1;
  return (
    <Page
      bare
      footer={
        <Buttons>
          <Button kind="plain" label={t.common.back} onPress={back} />
          <Button
            label={last ? t.welcome.finish : t.common.next}
            disabled={step === 1 && !bodyIsFilled(draft)}
            onPress={() => (last ? start(fromDraft(draft)) : setStep(step + 1))}
          />
        </Buttons>
      }
    >
      <View style={[styles.top, one]}>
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
  stage: {
    alignItems: 'center',
    backgroundColor: brand.aubergine,
    borderRadius: radius,
    marginBottom: space.l,
  },
  plate: { position: 'absolute', bottom: -36, end: -8 },
  mark: { position: 'absolute', top: space.m, start: space.m },
  hero: { gap: space.s, paddingTop: space.s },
  top: {
    width: '100%',
    alignSelf: 'center',
    paddingBottom: space.m,
    gap: space.m,
  },
  progress: { gap: space.s },
  dot: { flex: 1, height: 6, borderRadius: 3 },
});
