import type { DayPatch, Today } from '@besa7a/core';

/** A change made without a connection, waiting to be sent. */
export interface Pending {
  date: string;
  patch: DayPatch;
}

/** Shows a change at once. The server's answer, which may adjust more, replaces it. */
export function applyPatch(today: Today, { feel, workout, meals, sleepMinutes }: DayPatch): Today {
  return {
    ...today,
    feel: feel === undefined ? today.feel : feel,
    workout:
      workout === undefined ? today.workout : { ...today.workout, done: workout?.effort ?? null },
    signals: { ...today.signals, sleepMinutes: sleepMinutes ?? today.signals.sleepMinutes },
    food: {
      ...today.food,
      meals: today.food.meals.map((meal) => ({ ...meal, ...meals?.[meal.slot] })),
    },
  };
}
