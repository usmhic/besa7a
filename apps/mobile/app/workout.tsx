import { sessionSteps, type Workout } from '@besa7a/core';
import { useCallback, useEffect, useState } from 'react';
import { BackHandler, Platform } from 'react-native';
import { useScreenOn } from '@/device/awake';
import { tapped } from '@/device/haptics';
import { ask } from '@/native/ask';
import { leave } from '@/native/sheet';
import { ExerciseStep } from '@/parts/session/exercise-step';
import { Finish } from '@/parts/session/finish';
import { Progress } from '@/parts/session/progress';
import { Rest } from '@/parts/session/rest';
import { useStore } from '@/state/store';
import { Button, Row, Screen } from '@/ui';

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
      wide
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
