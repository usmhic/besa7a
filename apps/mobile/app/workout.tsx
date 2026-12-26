import {
  EFFORTS,
  MOVES,
  secondsOf,
  sessionSteps,
  type ExerciseItem,
  type Step,
  type Workout,
} from '@besa7a/core';

import { useCallback, useEffect, useState } from 'react';
import { BackHandler, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useScreenOn } from '../src/awake';
import { Ring, useCountdown } from '../src/countdown';
import { amount, fill } from '../src/format';
import { finished, tapped } from '../src/haptics';
import { Icon, Mark } from '../src/icons';
import { ask } from '../src/native/ask';
import { leave } from '../src/native/sheet';
import { Exercise, useCalm } from '../src/pictures';
import { useStore } from '../src/store';
import { brand, radius, space, useColors } from '../src/theme';
import { Button, Row, Screen, Text } from '../src/ui';

export default function WorkoutScreen() {
  const { today } = useStore();
  // What was planned when the session began: a sync halfway must not change it.
  const [workout] = useState(today?.workout);
  return workout && workout.items.length > 0 ? <Session workout={workout} /> : null;
}

/** One thing at a time, big enough to read with the phone on the floor. */
function Session({ workout }: { workout: Workout }) {
  const { t } = useStore();
  useScreenOn();
  const [steps] = useState(() => sessionSteps(workout));
  const [index, setIndex] = useState(0);
  const step = steps[index];

  const next = useCallback(() => {
    tapped();
    setIndex((now) => now + 1);
  }, []);
  const back = () => {
    tapped();
    // A rest is not worth going back to.
    setIndex(steps[index - 1]?.kind === 'rest' ? index - 2 : index - 1);
  };
  const close = async () => {
    const started = index > 0 && step != null;
    const sure =
      !started ||
      (await ask({
        title: t.move.leave,
        text: t.move.leaveBody,
        yes: t.move.leaveYes,
        no: t.move.keepOn,
      }));
    if (sure) leave();
  };
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    // Its back gesture asks first, like the cross does.
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      void close();
      return true;
    });
    return () => listener.remove();
  });

  if (!step) return <Finish onBack={back} />;
  const top = <Progress steps={steps} index={index} rounds={workout.rounds} onClose={close} />;
  if (step.kind === 'rest') {
    const after = steps[index + 1];
    return (
      <Rest
        key={index}
        top={top}
        seconds={step.seconds}
        next={after?.kind === 'exercise' ? after.item : null}
        onEnd={next}
      />
    );
  }
  return (
    <Screen
      bare
      footer={
        <Row>
          {index > 0 ? <Button kind="plain" label={t.common.back} onPress={back} /> : null}
          <Button label={index === steps.length - 1 ? t.move.finish : t.move.done} onPress={next} />
        </Row>
      }
    >
      {top}
      <ExerciseStep key={index} item={step.item} first={index === 0} />
    </Screen>
  );
}

function Progress(props: { steps: Step[]; index: number; rounds: number; onClose: () => void }) {
  const { steps, index, rounds, onClose } = props;
  const { t } = useStore();
  const colors = useColors();
  const step = steps[index];
  const title =
    step?.kind !== 'exercise'
      ? t.move.rest
      : step.finisher
        ? t.move.finisher
        : fill(t.move.roundOf, { n: step.round, total: rounds });
  return (
    <View style={styles.top}>
      <Row>
        <Text size="strong" style={styles.fill} accessibilityLiveRegion="polite">
          {title}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.common.close}
          hitSlop={8}
          onPress={onClose}
          style={[styles.close, { backgroundColor: colors.soft }]}
        >
          <Icon name="close" color={colors.ink} size={20} />
        </Pressable>
      </Row>
      <Row style={styles.bars} aria-hidden>
        {steps.map((one, at) =>
          one.kind === 'exercise' ? (
            <View
              key={at}
              style={[styles.bar, { backgroundColor: at <= index ? colors.primary : colors.line }]}
            />
          ) : (
            // Rounds stand apart.
            <View key={at} style={styles.gap} />
          ),
        )}
      </Row>
    </View>
  );
}

function ExerciseStep({ item, first }: { item: ExerciseItem; first: boolean }) {
  const { t, today } = useStore();
  const colors = useColors();
  const calm = useCalm();
  const [playing, setPlaying] = useState(false);
  useEffect(() => setPlaying(!calm), [calm]);
  const stop = useCallback(() => setPlaying(false), []);
  // What must be known before starting, for someone with a condition.
  const alerts = today?.care?.alerts ?? [];
  const [name, how] = t.exercises[item.id];
  const seconds = secondsOf(item);
  const hints = [
    first ? t.move.warmup : '',
    item.loaded ? t.move.loadHint : '',
    t.move.stopIfPain,
  ].filter(Boolean);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name}: ${playing ? t.move.pause : t.move.play}`}
        onPress={() => setPlaying(!playing)}
        style={styles.stage}
      >
        <Exercise id={item.id} playing={playing} onEnd={stop} />
        <Row style={styles.caption}>
          <Text size="small" color={brand.lime} style={styles.fill}>
            {MOVES[item.id].muscles.map((muscle) => t.muscles[muscle]).join(' · ')}
          </Text>
          <Icon name={playing ? 'pause' : 'play'} color={brand.lime} />
        </Row>
      </Pressable>
      <View style={styles.words}>
        <Text size="title">{name}</Text>
        <Text size="heading" color={colors.primary}>
          {[amount(item, t), item.heavier ? t.move.heavier : ''].filter(Boolean).join(' · ')}
        </Text>
      </View>
      {seconds ? <Timer seconds={seconds} /> : null}
      <Text>{how}</Text>
      {first
        ? alerts.map((alert) => (
            <Text key={alert} size="strong">
              {t.careAlerts[alert]}
            </Text>
          ))
        : null}
      <Text size="small" color={colors.muted}>
        {hints.join(' ')}
      </Text>
    </>
  );
}

/** For a plank, nobody should have to count. */
function Timer({ seconds }: { seconds: number }) {
  const { t } = useStore();
  const colors = useColors();
  const [running, setRunning] = useState(false);
  const left = useCountdown(seconds, running, () => setRunning(false));
  if (running) {
    return (
      <View style={styles.timer}>
        <Ring left={left} total={seconds} size={120} />
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        tapped();
        setRunning(true);
      }}
      style={({ pressed }) => [
        styles.start,
        { backgroundColor: colors.soft, opacity: pressed ? 0.6 : 1 },
      ]}
    >
      <Icon name="timer" color={colors.ink} />
      <Text size="strong">{t.move.timer}</Text>
    </Pressable>
  );
}

function Rest(props: {
  top: React.ReactNode;
  seconds: number;
  next: ExerciseItem | null;
  onEnd: () => void;
}) {
  const { top, seconds, next, onEnd } = props;
  const { t } = useStore();
  const left = useCountdown(seconds, true, onEnd);
  return (
    <Screen bare footer={<Button label={t.move.skip} onPress={onEnd} />}>
      {top}
      <View style={styles.rest}>
        <Ring left={left} total={seconds} size={200} />
        {next ? (
          <>
            <Text size="strong" color="#ffffff" center>
              {fill(t.move.upNext, { name: t.exercises[next.id][0] })}
            </Text>
            <Exercise id={next.id} width={190} />
          </>
        ) : null}
      </View>
    </Screen>
  );
}

function Finish({ onBack }: { onBack: () => void }) {
  const { t, update } = useStore();
  const [done, setDone] = useState(false);
  if (done) {
    return (
      <Screen bare footer={<Button label={t.common.close} onPress={() => leave()} />}>
        <View style={styles.center}>
          <Mark size={140} />
          <Text size="title" center accessibilityLiveRegion="polite">
            {t.move.wellDone}
          </Text>
        </View>
      </Screen>
    );
  }
  return (
    <Screen bare footer={<Button kind="plain" label={t.common.back} onPress={onBack} />}>
      <View style={styles.center}>
        <Text size="title" center>
          {t.move.howWasIt}
        </Text>
      </View>
      {EFFORTS.map((effort) => (
        <Button
          key={effort}
          label={t.efforts[effort]}
          onPress={async () => {
            await update({ workout: { kind: 'strength', effort } });
            finished();
            setDone(true);
          }}
        />
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, minWidth: 0 },
  top: { gap: space.m },
  close: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bars: { gap: 4 },
  bar: { flex: 1, height: 6, borderRadius: 3 },
  gap: { width: 6 },
  stage: { backgroundColor: brand.aubergine, borderRadius: radius, overflow: 'hidden' },
  caption: { paddingHorizontal: space.m, paddingBottom: space.m },
  words: { gap: 2 },
  start: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
    minHeight: 48,
    borderRadius: 24,
    paddingHorizontal: space.l,
  },
  timer: {
    alignItems: 'center',
    backgroundColor: brand.aubergine,
    borderRadius: radius,
    paddingVertical: space.l,
  },
  rest: {
    alignItems: 'center',
    gap: space.l,
    backgroundColor: brand.aubergine,
    borderRadius: radius,
    paddingVertical: space.xl,
    paddingHorizontal: space.l,
  },
  center: { alignItems: 'center', gap: space.l, paddingVertical: 56 },
});
