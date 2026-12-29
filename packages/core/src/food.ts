import { takesSugarMedicine } from './care';
import { dayNumber } from './dates';
import { dishById, dishesFor } from './dishes';
import { mean, present } from './signals';
import { SLOTS, type Day, type Goal, type Profile, type Slot } from './types';

export type FoodNote =
  | 'fromWatch'
  | 'estimated'
  | 'movedALot'
  | 'trendLess'
  | 'trendMore'
  | 'noLossNeeded'
  | 'noLossMedicine';

export type Portion = 'small' | 'normal' | 'large' | 'double';

/** A dish with the portion that fits this person and this meal. */
export interface Serving {
  dish: string;
  portion: Portion;
  /** How much of a normal plate, in quarters. */
  plates: number;
  kcal: number;
  protein: number;
}

export interface Meal extends Serving {
  slot: Slot;
  eaten: boolean;
  /** Everything this meal could be, the chosen dish included. */
  options: Serving[];
}

/** The dish you get by tapping "something else". */
export function otherDish(meal: Meal): string {
  const index = meal.options.findIndex((option) => option.dish === meal.dish);
  return meal.options[(index + 1) % meal.options.length]!.dish;
}

export interface Food {
  kcal: number;
  protein: number;
  meals: Meal[];
  notes: FoodNote[];
}

const SHARES: Record<'usual' | 'fasting', [Slot, number][]> = {
  usual: [
    ['breakfast', 0.27],
    ['lunch', 0.35],
    ['snack', 0.1],
    ['dinner', 0.28],
  ],
  fasting: [
    ['ftour', 0.4],
    ['dinner', 0.3],
    ['suhoor', 0.3],
  ],
};

/** Watches tend to overstate the energy you burn, so part of it is left out. */
const WATCH_TRUST = 0.8;
const WATCH_MIN_DAYS = 5;
const EXTRA_SNACK_KCAL = 200;

export const bmi = (profile: Pick<Profile, 'heightCm'>, weightKg: number): number =>
  weightKg / (profile.heightCm / 100) ** 2;

export function latestWeight(profile: Profile, days: Day[]): number {
  return present(days.map((day) => day.weightKg)).at(-1) ?? profile.weightKg;
}

/** Mifflin-St Jeor, the usual formula for energy at rest. */
export function restingKcal(profile: Profile, weightKg: number, date: string): number {
  const age = Number(date.slice(0, 4)) - profile.birthYear;
  const bySex = { male: 5, female: -161, other: -78 }[profile.sex];
  return 10 * weightKg + 6.25 * profile.heightCm - 5 * age + bySex;
}

/** Weight change in % of body weight per week (least squares), or null when there is too little to tell. */
export function weightTrend(date: string, days: Day[]): number | null {
  const now = dayNumber(date);
  const points = days
    .filter((day) => day.weightKg != null && now - dayNumber(day.date) <= 28)
    .map((day) => ({ x: dayNumber(day.date), y: day.weightKg! }));
  if (points.length < 4 || points.at(-1)!.x - points[0]!.x < 14) return null;
  const x = mean(points.map((point) => point.x));
  const y = mean(points.map((point) => point.y));
  const spread = points.reduce((sum, point) => sum + (point.x - x) ** 2, 0);
  const slope = points.reduce((sum, point) => sum + (point.x - x) * (point.y - y), 0) / spread;
  return (slope * 7 * 100) / y;
}

/** A small nudge when the scale does not follow the goal. Never more than 150 kcal either way. */
function trendNudge(goal: Goal, trend: number | null): number {
  if (trend == null) return 0;
  if (goal === 'lose') return trend < -1 ? 150 : trend > -0.1 ? -100 : 0;
  if (goal === 'muscle') return trend < 0.05 ? 150 : trend > 0.5 ? -100 : 0;
  return trend < -0.4 ? 100 : trend > 0.4 ? -100 : 0;
}

/** Moves one dish further each day, so every meal goes through its whole list. */
const pick = (date: string, slot: Slot, count: number): number =>
  (dayNumber(date) + 2 * SLOTS.indexOf(slot)) % count;

const portionName = (plates: number): Portion =>
  plates < 1 ? 'small' : plates === 1 ? 'normal' : plates < 1.75 ? 'large' : 'double';

/** `off` are dishes that nobody is offered for now. What someone has already eaten stays. */
export function planFood(
  profile: Profile,
  today: Day,
  history: Day[],
  off: readonly string[] = [],
): Food {
  const notes: FoodNote[] = [];
  const days = [...history, today];
  const weight = latestWeight(profile, days);
  const resting = restingKcal(profile, weight, today.date);
  const now = dayNumber(today.date);

  const burned = present(
    history.filter((day) => now - dayNumber(day.date) <= 14).map((day) => day.activeKcal),
  ).filter((kcal) => kcal > 50);
  const usualBurn = burned.length >= WATCH_MIN_DAYS ? mean(burned) : null;
  const spent =
    usualBurn != null
      ? (resting + usualBurn * WATCH_TRUST) * 1.1
      : resting * (1.35 + 0.04 * profile.daysPerWeek);
  notes.push(usualBurn != null ? 'fromWatch' : 'estimated');

  let { goal } = profile;
  if (goal === 'lose' && bmi(profile, weight) < 20) {
    // Below a healthy weight there is nothing to lose, whatever the goal says.
    goal = 'fit';
    notes.push('noLossNeeded');
  } else if (goal === 'lose' && takesSugarMedicine(profile)) {
    // Eating less on the same dose can make blood sugar drop. That is for a doctor to plan.
    goal = 'fit';
    notes.push('noLossMedicine');
  }

  let target = spent;
  if (goal === 'lose') target -= Math.min(500, spent * 0.15);
  if (goal === 'muscle') target += Math.min(350, spent * 0.1);
  const nudge = trendNudge(goal, weightTrend(today.date, days));
  if (nudge !== 0) notes.push(nudge > 0 ? 'trendMore' : 'trendLess');
  target += nudge;
  // Never below what the body uses at rest, nor below the usual safe minimums.
  target = Math.max(target, resting, profile.sex === 'male' ? 1500 : 1200);

  const movedALot =
    (usualBurn != null && (today.activeKcal ?? 0) >= usualBurn + 250) ||
    (today.steps ?? 0) >= 15_000;
  if (movedALot) notes.push('movedALot');

  const shares = SHARES[profile.fasting ? 'fasting' : 'usual'].map(
    ([slot, share]) => [slot, target * share] as const,
  );
  if (movedALot) shares.push(['extra', EXTRA_SNACK_KCAL] as const);

  const meals = shares.map(([slot, kcal]): Meal => {
    const log = today.meals[slot];
    const suitable = dishesFor(slot, profile.avoid, profile.conditions);
    const offered = suitable.filter(
      ({ id }) => !off.includes(id) || (log?.eaten && log.dish === id),
    );
    // `leavesEnough` prevents it, but a meal without a dish would be worse than one that is off.
    const dishes = offered.length > 0 ? offered : suitable;
    const chosen = dishById(log?.dish);
    let index = chosen ? dishes.findIndex((dish) => dish.id === chosen.id) : -1;
    if (index < 0) {
      // Goes through the whole list, so a dish that is off changes no other day.
      const turn = pick(today.date, slot, suitable.length);
      const next = [...suitable.slice(turn), ...suitable].find((dish) => dishes.includes(dish))!;
      index = dishes.indexOf(next);
    }
    const options = dishes.map((dish): Serving => {
      const plates = Math.min(2.5, Math.max(0.5, Math.round((kcal / dish.kcal) * 4) / 4));
      return {
        dish: dish.id,
        portion: portionName(plates),
        plates,
        kcal: Math.round((dish.kcal * plates) / 10) * 10,
        protein: Math.round(dish.protein * plates),
      };
    });
    return { slot, ...options[index]!, eaten: log?.eaten ?? false, options };
  });

  return {
    kcal: Math.round((target + (movedALot ? EXTRA_SNACK_KCAL : 0)) / 50) * 50,
    protein: meals.reduce((sum, meal) => sum + meal.protein, 0),
    meals,
    notes,
  };
}
