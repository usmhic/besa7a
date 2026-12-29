import { planCare, type Care } from './care';
import { addDays } from './dates';
import { planFood, type Food } from './food';
import { readiness, type Readiness } from './readiness';
import { shapeOf } from './shape';
import type { Day, Profile, Week } from './types';
import { hasSport, planWorkout, type Workout } from './workout';

export interface Today {
  date: string;
  feel: Day['feel'];
  ready: Readiness;
  workout: Workout;
  food: Food;
  /** Only for someone with a condition. */
  care: Care | null;
  signals: {
    sleepMinutes: number | null;
    restingHr: number | null;
    steps: number | null;
  };
}

export const emptyDay = (date: string): Day => ({ date, meals: {} });

/** The day being planned, and everything before it in order. */
function split(date: string, days: Day[]): { today: Day; history: Day[] } {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  return {
    today: sorted.find((day) => day.date === date) ?? emptyDay(date),
    history: sorted.filter((day) => day.date < date),
  };
}

/**
 * The whole partner in one call: who you are and what happened so far go in, today comes out.
 * It is a pure function, so the same facts always give the same plan.
 */
export function planToday(
  profile: Profile,
  date: string,
  days: Day[],
  dishesOff: readonly string[] = [],
): Today {
  const { today, history } = split(date, days);
  const ready = readiness(today, history, profile.fasting);
  const workout = planWorkout(profile, today, history, ready);
  return {
    date,
    feel: today.feel ?? null,
    ready,
    workout,
    food: planFood(profile, today, history, dishesOff),
    care: planCare(profile, date, workout.kind),
    signals: {
      sleepMinutes: today.sleepMinutes ?? null,
      restingHr: today.restingHr ?? null,
      steps: today.steps ?? null,
    },
  };
}

export function planWeek(profile: Profile, date: string, days: Day[]): Week {
  const byDate = new Map(days.map((day) => [day.date, day]));
  return {
    shape: shapeOf(days),
    workoutsGoal: profile.daysPerWeek,
    days: [6, 5, 4, 3, 2, 1, 0].map((ago) => {
      const day = byDate.get(addDays(date, -ago)) ?? emptyDay(addDays(date, -ago));
      return {
        date: day.date,
        workout: day.workout?.kind ?? (hasSport(day) ? 'sport' : null),
        mealsEaten: Object.values(day.meals).filter((meal) => meal.eaten).length,
        sleepMinutes: day.sleepMinutes ?? null,
        steps: day.steps ?? null,
      };
    }),
    weights: [...days]
      .filter((day) => day.weightKg != null && day.date <= date && day.date > addDays(date, -90))
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((day) => ({ date: day.date, weightKg: day.weightKg! })),
  };
}
