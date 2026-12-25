import {
  drawDish,
  drawExercise,
  PLATE_SIZE,
  secondsOf,
  STILL,
  viewOf,
  type ExerciseId,
  type Shape,
} from '@besa7a/core';
import { memo, useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import Svg, { Path } from 'react-native-svg';

/** Decorative: the name next to a picture says what it shows. */
const Shapes = ({ shapes }: { shapes: Shape[] }) =>
  shapes.map(({ d, fill = 'none', stroke, width }, i) => (
    <Path
      key={i}
      d={d}
      fill={fill}
      stroke={stroke}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ));

/** A dish seen from above. */
export const Plate = memo(function Plate({ dish, size }: { dish: string; size: number }) {
  const shapes = useMemo(() => drawDish(dish), [dish]);
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${PLATE_SIZE} ${PLATE_SIZE}`} aria-hidden>
      <Shapes shapes={shapes} />
    </Svg>
  );
});

const REPETITIONS = 5;
const FRAME_MS = 1000 / 24;

/** Moves through a few repetitions, then rests: a session is long and so is a battery's day. */
export function Exercise(props: {
  id: ExerciseId;
  height: number;
  width?: number;
  playing?: boolean;
  onEnd?: () => void;
}) {
  const { id, height, width, playing = false, onEnd } = props;
  const [t, setT] = useState(STILL);
  useEffect(() => {
    if (!playing) {
      setT(STILL);
      return;
    }
    const start = Date.now();
    const timer = setInterval(() => {
      const done = (Date.now() - start) / 1000 / secondsOf(id);
      if (done < REPETITIONS) setT((STILL + done) % 1);
      else onEnd?.();
    }, FRAME_MS);
    return () => clearInterval(timer);
  }, [id, playing, onEnd]);
  return (
    <Svg
      width={width ?? '100%'}
      height={height}
      viewBox={viewOf(id).join(' ')}
      preserveAspectRatio="xMidYMax meet"
      aria-hidden
    >
      <Shapes shapes={drawExercise(id, t)} />
    </Svg>
  );
}

/** Starts nothing by itself for people who asked their phone for less motion. */
export function useCalm(): boolean {
  const [calm, setCalm] = useState(true);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setCalm, () => undefined);
  }, []);
  return calm;
}
