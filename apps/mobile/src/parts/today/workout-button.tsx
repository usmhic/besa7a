import { type Messages, type Workout } from '@besa7a/core';
import { router } from 'expo-router';
import { useStore } from '@/state/store';
import { Button } from '@/ui';

export const workoutTitle = ({ kind, sports }: Workout, t: Messages) =>
  kind === 'sport' && sports[0] ? t.sports[sports[0]] : t.kinds[kind];

export function WorkoutButton({ onDark }: { onDark?: boolean }) {
  const { t, today, update } = useStore();
  const { kind } = today!.workout;
  const strength = kind === 'strength';
  return (
    <Button
      kind={onDark ? 'onDark' : 'primary'}
      label={strength ? t.move.start : t.move.done}
      onPress={() =>
        strength ? router.push('/workout') : update({ workout: { kind, effort: 'right' } })
      }
    />
  );
}
