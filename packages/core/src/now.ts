import type { Meal } from './food';
import type { Today } from './partner';
import type { Slot } from './types';

/** The single next thing. The app shows it big, so nobody has to think about what comes next. */
export type Now =
  | { kind: 'meal'; meal: Meal; /** Its time has not come yet. */ later: boolean }
  | { kind: 'workout' }
  | { kind: 'done' };

/** When each meal is due, in hours on the user's own clock: from, until. */
const HOURS: Record<Slot, [number, number]> = {
  suhoor: [2, 6],
  breakfast: [5, 11],
  lunch: [12, 16],
  snack: [16, 19],
  extra: [16, 22],
  ftour: [18, 22],
  dinner: [19, 24],
};
const TRAINING_HOURS = [6, 22] as const;
/** While fasting, dinner leaves room for training one or two hours after ftour. */
const DINNER_AFTER_FTOUR = 21;

export function whatNow({ food, workout }: Today, hour: number): Now {
  const fasting = food.meals.some((meal) => meal.slot === 'ftour');
  const from = (slot: Slot) => (fasting && slot === 'dinner' ? DINNER_AFTER_FTOUR : HOURS[slot][0]);
  const open = food.meals.filter((meal) => !meal.eaten).sort((a, b) => from(a.slot) - from(b.slot));
  const due = open.find(({ slot }) => from(slot) <= hour && hour < HOURS[slot][1]);
  if (due) return { kind: 'meal', meal: due, later: false };

  // While fasting, training waits until after ftour.
  const fed = !food.meals.some((meal) => meal.slot === 'ftour' && !meal.eaten);
  const canTrain = hour >= TRAINING_HOURS[0] && hour < TRAINING_HOURS[1];
  if (!workout.done && canTrain && fed) return { kind: 'workout' };

  const next = open.find(({ slot }) => from(slot) > hour);
  return next ? { kind: 'meal', meal: next, later: true } : { kind: 'done' };
}
