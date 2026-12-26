import type { ExerciseItem, Workout } from './workout';

/** One thing to do in a session: an exercise, or a rest between two rounds. */
export type Step =
  | { kind: 'exercise'; item: ExerciseItem; round: number; finisher: boolean }
  | { kind: 'rest'; seconds: number };

export const REST_SECONDS = 60;

/** A workout as people do it: one thing after the other. */
export function sessionSteps({ items, rounds, finisher }: Workout): Step[] {
  const steps: Step[] = [];
  for (let round = 1; round <= rounds; round++) {
    if (round > 1) steps.push({ kind: 'rest', seconds: REST_SECONDS });
    for (const item of items) steps.push({ kind: 'exercise', item, round, finisher: false });
  }
  if (finisher) {
    steps.push({ kind: 'rest', seconds: REST_SECONDS });
    steps.push({ kind: 'exercise', item: finisher, round: rounds, finisher: true });
  }
  return steps;
}

export const secondsOf = ({ amount, unit }: ExerciseItem): number | null =>
  unit === 'reps' ? null : unit === 'minutes' ? amount * 60 : amount;
