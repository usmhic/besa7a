import { describe, expect, it } from 'vitest';
import {
  addDays,
  AVOIDS,
  dishesFor,
  isTrainingDay,
  LOCALES,
  mean,
  MESSAGES,
  otherDish,
  planFood,
  planToday,
  planWeek,
  profileSchema,
  readiness,
  sleepByDay,
  SLOTS,
  trainingStep,
  weightTrend,
  type Day,
  type Effort,
  secondsOf,
  sessionSteps,
  shapeOf,
  type Profile,
  type Sport,
  whatNow,
} from './index';

const DATE = '2026-03-20';
const profile: Profile = {
  goal: 'fit',
  sex: 'male',
  birthYear: 1994,
  heightCm: 178,
  weightKg: 78,
  daysPerWeek: 3,
  place: 'home',
  level: 'regular',
  sports: [],
  avoid: [],
  fasting: false,
};
const day = (ago: number, facts: Partial<Day> = {}): Day => ({
  date: addDays(DATE, -ago),
  meals: {},
  ...facts,
});
const trained = (ago: number, effort: Effort = 'right') =>
  day(ago, { workout: { kind: 'strength', effort } });
/** Two weeks of an ordinary life with a watch on, oldest first. */
const usual = Array.from({ length: 14 }, (_, i) =>
  day(14 - i, { restingHr: 60, hrvMs: 50, activeKcal: 400, sleepMinutes: 450 }),
);

describe('readiness', () => {
  it('goes full on a normal day', () => {
    const result = readiness(day(0, { restingHr: 61, hrvMs: 48, sleepMinutes: 450 }), usual);
    expect(result).toEqual({ level: 'full', reasons: ['sleepGood'] });
  });
  it('goes lighter after a short night, and rests when several signs agree', () => {
    expect(readiness(day(0, { sleepMinutes: 330 }), usual).level).toBe('light');
    expect(readiness(day(0, { sleepMinutes: 280, restingHr: 66 }), usual).level).toBe('rest');
  });
  it('rests when you feel unwell, even if the watch is happy', () => {
    const today = day(0, { feel: 'unwell', sleepMinutes: 500, restingHr: 58 });
    expect(readiness(today, usual)).toEqual({ level: 'rest', reasons: ['unwell'] });
  });
  it('lets feeling great outweigh one small warning but not a big one', () => {
    expect(readiness(day(0, { feel: 'great', sleepMinutes: 330 }), usual).level).toBe('full');
    expect(readiness(day(0, { feel: 'great', sleepMinutes: 200 }), usual).level).toBe('light');
  });
  it('does not judge a pulse before it knows your usual one', () => {
    expect(readiness(day(0, { restingHr: 95 }), usual.slice(0, 3)).level).toBe('full');
  });
  it('is never more than light while fasting', () => {
    expect(readiness(day(0, { feel: 'great' }), usual, true).level).toBe('light');
  });
});

describe('workout', () => {
  it('spreads sessions over the week without fixed weekdays', () => {
    expect(isTrainingDay(DATE, 3, [])).toBe(true);
    expect(isTrainingDay(DATE, 3, [trained(1)])).toBe(false);
    expect(isTrainingDay(DATE, 3, [trained(2)])).toBe(true);
    expect(isTrainingDay(DATE, 3, [trained(6), trained(4), trained(2)])).toBe(false);
    expect(isTrainingDay(DATE, 4, [trained(1)])).toBe(true);
    expect(isTrainingDay(DATE, 4, [trained(2), trained(1)])).toBe(false);
  });
  it.each([2, 3, 4, 5])('reaches %i sessions a week when followed', (daysPerWeek) => {
    const days: Day[] = [];
    let sessions = 0;
    for (let ago = 27; ago >= 0; ago--) {
      const go = isTrainingDay(addDays(DATE, -ago), daysPerWeek, days);
      if (go) sessions++;
      days.push(go ? trained(ago) : day(ago));
    }
    expect(sessions).toBeGreaterThanOrEqual(daysPerWeek * 4 - 1);
    expect(sessions).toBeLessThanOrEqual(daysPerWeek * 4 + 1);
  });
  it('gets harder when it felt easy and easier when it felt hard', () => {
    expect(trainingStep('new', [trained(5, 'easy'), trained(3, 'easy')])).toBe(2);
    expect(trainingStep('new', [trained(5, 'right'), trained(3, 'right')])).toBe(1);
    expect(trainingStep('regular', [trained(5, 'hard')])).toBe(2);
    expect(trainingStep('new', [trained(5, 'hard')])).toBe(0);
  });
  it('alternates the two sessions and drops a round on a light day', () => {
    const first = planToday(profile, DATE, [trained(4), trained(2)]).workout;
    const second = planToday(profile, DATE, [trained(2)]).workout;
    expect(first.items[0]!.id).toBe('squat');
    expect(second.items[0]!.id).toBe('singleLegBridge');
    expect(first.rounds).toBe(3);
    const light = planToday(profile, DATE, [trained(2), day(0, { feel: 'tired' })]).workout;
    expect(light.rounds).toBe(2);
    expect(light.notes).toContain('lighter');
  });
  it('starts lower after a long break', () => {
    const { workout } = planToday(profile, DATE, [trained(30)]);
    expect(workout.notes).toContain('welcomeBack');
  });
  it('keeps showing a finished session as done', () => {
    const { workout } = planToday(profile, DATE, [trained(0, 'easy')]);
    expect(workout).toMatchObject({ kind: 'strength', done: 'easy' });
  });
});

describe('sport', () => {
  const sporty = { ...profile, sports: ['football', 'swimming'] as Sport[] };
  it('fills the days between gym sessions, twice a week at most', () => {
    expect(planToday(sporty, DATE, [trained(1)]).workout).toMatchObject({ kind: 'sport' });
    const twice = [day(5, { sportMinutes: 60 }), day(3, { sportMinutes: 60 }), trained(1)];
    expect(planToday(sporty, DATE, twice).workout.kind).toBe('walk');
    expect(planToday(profile, DATE, [trained(1)]).workout.kind).toBe('walk');
  });
  it('suggests each of your sports in turn', () => {
    const first = [0, 1].map((ago) => {
      const date = addDays(DATE, ago);
      return planToday(sporty, date, [{ ...trained(1), date: addDays(date, -1) }]).workout
        .sports[0];
    });
    expect(new Set(first).size).toBe(2);
  });
  it('is ticked by itself when a health app recorded it', () => {
    const { workout } = planToday(sporty, DATE, [trained(1), day(0, { sportMinutes: 50 })]);
    expect(workout).toMatchObject({ kind: 'sport', done: 'right', recorded: true });
  });
  it('makes the day after a very long one lighter', () => {
    expect(readiness(day(0), [day(1, { sportMinutes: 120 })])).toEqual({
      level: 'light',
      reasons: ['bigDay'],
    });
  });
});

describe('shape', () => {
  it('grows with every session and never shrinks', () => {
    expect(shapeOf([])).toEqual({ level: 1, sessions: 0, progress: 0, left: 2 });
    const days = [trained(40, 'hard'), day(30, { sportMinutes: 45 }), trained(20)];
    expect(shapeOf(days)).toMatchObject({ level: 2, sessions: 3, left: 2 });
    expect(shapeOf([...days, day(1), day(0)]).level).toBe(2);
  });
});

describe('what now', () => {
  const at = (hour: number, days: Day[] = [], who = profile) => {
    const now = whatNow(planToday(who, DATE, days), hour);
    return now.kind === 'meal' ? `${now.meal.slot}${now.later ? ' later' : ''}` : now.kind;
  };
  const ate = (...slots: string[]) =>
    day(0, { meals: Object.fromEntries(slots.map((slot) => [slot, { eaten: true }])) });
  it('follows the day', () => {
    expect([8, 11, 13, 17, 20].map((hour) => at(hour))).toEqual([
      'breakfast',
      'workout',
      'lunch',
      'snack',
      'dinner',
    ]);
    expect(at(8, [ate('breakfast')])).toBe('workout');
  });
  it('looks ahead once the workout is done, and knows when all is done', () => {
    const today = { ...ate('breakfast'), workout: trained(0).workout };
    expect(at(9, [today])).toBe('lunch later');
    expect(at(23, [{ ...today, ...ate('dinner') }])).toBe('done');
  });
  it('waits for ftour before training while fasting', () => {
    const fasting = { ...profile, fasting: true };
    expect(at(10, [], fasting)).toBe('ftour later');
    expect(at(20, [ate('ftour')], fasting)).toBe('workout');
    expect(at(21, [ate('ftour')], fasting)).toBe('dinner');
    expect(at(18, [ate('ftour')], fasting)).toBe('workout');
    expect(at(3, [], fasting)).toBe('suhoor');
  });
});

describe('food', () => {
  const plan = (changes: Partial<Profile> = {}, today: Partial<Day> = {}, history: Day[] = []) =>
    planFood({ ...profile, ...changes }, day(0, today), history);

  it('always has a choice, even for someone who avoids everything', () => {
    for (const slot of SLOTS) {
      expect(dishesFor(slot, AVOIDS).length, slot).toBeGreaterThanOrEqual(2);
    }
  });
  it('never serves what you avoid', () => {
    for (let ago = 0; ago < 30; ago++) {
      const food = planFood(
        { ...profile, avoid: ['meat', 'gluten'] },
        { date: addDays(DATE, ago), meals: { lunch: { dish: 'chickenTagine' } } },
        [],
      );
      expect(food.meals.map((meal) => meal.dish)).not.toContain('chickenTagine');
    }
  });
  it('orders the goals: lose below fit below muscle', () => {
    const [lose, fit, muscle] = (['lose', 'fit', 'muscle'] as const).map((goal) => plan({ goal }));
    expect(lose!.kcal).toBeLessThan(fit!.kcal);
    expect(fit!.kcal).toBeLessThan(muscle!.kcal);
  });
  it('puts meals on the table that add up to the target', () => {
    for (const goal of ['lose', 'fit', 'muscle'] as const) {
      for (const weightKg of [55, 78, 110]) {
        for (const fasting of [false, true]) {
          for (let ago = 0; ago < 14; ago++) {
            const who = { ...profile, goal, weightKg, fasting };
            const food = planFood(who, { date: addDays(DATE, ago), meals: {} }, []);
            const total = food.meals.reduce((sum, meal) => sum + meal.kcal, 0);
            const label = `${goal} ${weightKg} ${fasting} ${ago}: ${total}/${food.kcal}`;
            expect(Math.abs(total - food.kcal) / food.kcal, label).toBeLessThan(0.15);
          }
        }
      }
    }
  });
  it('keeps enough protein on the plate, with or without meat', () => {
    for (const avoid of [[], ['meat', 'fish'], [...AVOIDS]] as Profile['avoid'][]) {
      const who = { ...profile, goal: 'lose' as const, avoid };
      // What counts is the average over days; no single day may be poor either.
      const perKg = Array.from({ length: 14 }, (_, i) => {
        const food = planFood(who, { date: addDays(DATE, i), meals: {} }, []);
        return food.protein / profile.weightKg;
      });
      expect(mean(perKg)).toBeGreaterThan(1.3);
      expect(Math.min(...perKg)).toBeGreaterThan(1);
    }
  });
  it('never goes below energy at rest or the safe minimum', () => {
    const small = plan({
      goal: 'lose',
      sex: 'female',
      heightCm: 150,
      weightKg: 48,
      birthYear: 1950,
    });
    expect(small.kcal).toBeGreaterThanOrEqual(1200);
  });
  it('does not help someone light lose more', () => {
    const food = plan({ goal: 'lose', heightCm: 178, weightKg: 58 });
    expect(food.notes).toContain('noLossNeeded');
    expect(food.kcal).toBe(plan({ goal: 'fit', heightCm: 178, weightKg: 58 }).kcal);
  });
  it('uses the watch once it has seen enough days', () => {
    expect(plan().notes).toContain('estimated');
    const calm = plan({}, {}, usual);
    const active = plan(
      {},
      {},
      usual.map((d) => ({ ...d, activeKcal: 900 })),
    );
    expect(calm.notes).toContain('fromWatch');
    expect(active.kcal).toBeGreaterThan(calm.kcal + 300);
  });
  it('adds a snack on a day you moved a lot, and never takes food away', () => {
    const calm = plan({}, { activeKcal: 50 }, usual);
    const busy = plan({}, { activeKcal: 700 }, usual);
    expect(calm.kcal).toBe(plan({}, {}, usual).kcal);
    expect(busy.meals.at(-1)!.slot).toBe('extra');
    expect(busy.kcal).toBe(calm.kcal + 200);
  });
  it('follows the scale', () => {
    const scale = (perDay: number) =>
      Array.from({ length: 21 }, (_, i) => day(21 - i, { weightKg: 90 + perDay * i }));
    expect(weightTrend(DATE, scale(0).slice(0, 5))).toBeNull();
    expect(planFood({ ...profile, goal: 'lose' }, day(0), scale(0)).notes).toContain('trendLess');
    expect(planFood({ ...profile, goal: 'lose' }, day(0), scale(-0.3)).notes).toContain(
      'trendMore',
    );
    expect(planFood({ ...profile, goal: 'lose' }, day(0), scale(-0.07)).notes).toHaveLength(1);
  });
  it('swaps a dish and keeps the swap', () => {
    const lunch = plan().meals[1]!;
    const swapped = plan({}, { meals: { lunch: { dish: otherDish(lunch), eaten: true } } })
      .meals[1]!;
    expect(swapped).toMatchObject({ dish: otherDish(lunch), eaten: true });
  });
  it('serves ftour and suhoor while fasting', () => {
    const slots = plan({ fasting: true }).meals.map((meal) => meal.slot);
    expect(slots).toEqual(['ftour', 'dinner', 'suhoor']);
  });
  it('varies the week', () => {
    for (const slot of [0, 1, 2, 3]) {
      const week = Array.from(
        { length: 7 },
        (_, i) => planFood(profile, { date: addDays(DATE, i), meals: {} }, []).meals[slot]!.dish,
      );
      expect(new Set(week).size, `${slot} ${week}`).toBeGreaterThanOrEqual(4);
    }
  });
});

describe('signals', () => {
  it('counts a night recorded twice only once, on the morning after', () => {
    const at = (text: string) => new Date(`2026-03-${text}:00`);
    const nights = sleepByDay([
      { start: at('19T23:00'), end: at('20T07:00') },
      { start: at('19T23:30'), end: at('20T06:30') },
      { start: at('20T14:00'), end: at('20T14:30') },
    ]);
    expect([...nights]).toEqual([['2026-03-20', 510]]);
  });
});

describe('week', () => {
  it('has seven days ending today', () => {
    const week = planWeek(profile, DATE, [
      trained(2),
      day(0, { meals: { lunch: { eaten: true }, dinner: { dish: 'lentilSoup' } } }),
    ]);
    expect(week.days).toHaveLength(7);
    expect(week.days[6]).toMatchObject({ date: DATE, mealsEaten: 1 });
    expect(week.days[4]!.workout).toBe('strength');
  });
});

describe('profile', () => {
  it('is for adults', () => {
    const birthYear = new Date().getUTCFullYear() - 16;
    expect(profileSchema.safeParse({ ...profile, birthYear }).success).toBe(false);
  });
});

describe('messages', () => {
  const placeholders = (value: unknown): string[] =>
    typeof value === 'string'
      ? [(value.match(/\{\w+\}/g) ?? []).sort().join()]
      : Object.values(value as object).flatMap(placeholders);
  it.each(LOCALES)('%s keeps every placeholder', (locale) => {
    expect(placeholders(MESSAGES[locale])).toEqual(placeholders(MESSAGES.en));
  });
});

describe('a session, one thing at a time', () => {
  const workout = Array.from({ length: 7 }, (_, i) =>
    planToday({ ...profile, place: 'gym' }, addDays(DATE, i), []),
  )
    .map((day) => day.workout)
    .find(({ kind }) => kind === 'strength')!;
  const steps = sessionSteps({ ...workout, rounds: 2 });
  it('goes through every round with a rest in between, and never ends on a rest', () => {
    const { items, finisher } = workout;
    const exercises = steps.filter((step) => step.kind === 'exercise');
    expect(exercises).toHaveLength(items.length * 2 + (finisher ? 1 : 0));
    expect(steps.filter((step) => step.kind === 'rest')).toHaveLength(finisher ? 2 : 1);
    expect(steps[0]!.kind).toBe('exercise');
    expect(steps.at(-1)!.kind).toBe('exercise');
  });
  it('knows what can be timed', () => {
    const item = { id: 'plank', eachSide: false, heavier: false, loaded: false } as const;
    expect(secondsOf({ ...item, amount: 30, unit: 'seconds' })).toBe(30);
    expect(secondsOf({ ...item, amount: 5, unit: 'minutes' })).toBe(300);
    expect(secondsOf({ ...item, amount: 10, unit: 'reps' })).toBeNull();
  });
});

describe('meal options', () => {
  it('offers only what someone eats, each with its own portion', () => {
    for (const meal of planFood(
      { ...profile, avoid: ['meat', 'nuts'] },
      { date: DATE, meals: {} },
      [],
    ).meals) {
      expect(meal.options.map(({ dish }) => dish)).toEqual(
        dishesFor(meal.slot, ['meat', 'nuts']).map(({ id }) => id),
      );
      expect(meal.options).toContainEqual({
        dish: meal.dish,
        portion: meal.portion,
        plates: meal.plates,
        kcal: meal.kcal,
        protein: meal.protein,
      });
    }
  });
});
