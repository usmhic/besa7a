import { MOVES, type ExerciseId } from '@besa7a/core';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Image, View } from 'react-native';
import { DISH_PICTURES, MOVE_PICTURES, SHEET } from './pictures.generated';

/** Pictures are decorative: the name next to one says what it shows. */
export function Plate({ dish, size }: { dish: string; size: number }) {
  const source = DISH_PICTURES[dish as keyof typeof DISH_PICTURES];
  return <Image source={source} style={{ width: size, height: size }} aria-hidden alt="" />;
}

const REPETITIONS = 5;
/** The most telling position, which is also the still picture: the end of the movement. */
const END = 0.5;

/** Which picture of the sheet to show; `t` goes from 0 to 1 for a repetition. */
function frameAt(id: ExerciseId, t: number): number {
  const { frames, loop } = MOVE_PICTURES[id];
  // Walking goes on and on, everything else goes there and back, slower at both ends.
  if (loop) return Math.floor(((t + 1 - END) % 1) * frames);
  return Math.round(((1 - Math.cos(t * 2 * Math.PI)) / 2) * (frames - 1));
}

/** Moves through a few repetitions, then rests: a session is long and so is a battery's day. */
export function Exercise(props: {
  id: ExerciseId;
  width?: number | '100%';
  playing?: boolean;
  onEnd?: () => void;
}) {
  const { id, width = '100%', playing = false, onEnd } = props;
  const { still, sheet } = MOVE_PICTURES[id];
  const [ready, setReady] = useState(false);
  const [frame, setFrame] = useState(() => frameAt(id, END));
  useEffect(() => setReady(false), [id, playing]);
  useEffect(() => {
    if (!playing || !ready) return;
    const start = Date.now();
    let request = requestAnimationFrame(function tick() {
      const done = (Date.now() - start) / 1000 / MOVES[id].seconds;
      if (done >= REPETITIONS) return onEnd?.();
      setFrame(frameAt(id, (END + done) % 1));
      request = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(request);
  }, [id, playing, ready, onEnd]);
  return (
    <View
      // Pictures do not mirror in Arabic.
      style={{ width, aspectRatio: SHEET.ratio, overflow: 'hidden', direction: 'ltr' }}
      aria-hidden
    >
      {playing && ready ? null : (
        <Image source={still} style={{ width: '100%', height: '100%' }} alt="" />
      )}
      {playing ? (
        <Image
          source={sheet}
          alt=""
          resizeMode="stretch"
          onLoad={() => setReady(true)}
          style={{
            position: 'absolute',
            opacity: ready ? 1 : 0,
            width: `${SHEET.columns * 100}%`,
            height: `${SHEET.rows * 100}%`,
            left: `${-(frame % SHEET.columns) * 100}%`,
            top: `${-Math.floor(frame / SHEET.columns) * 100}%`,
          }}
        />
      ) : null}
    </View>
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
