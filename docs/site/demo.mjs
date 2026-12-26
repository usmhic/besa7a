// The answers behind "What now?": a day played through with the app's own engine, hour by hour.
import { MESSAGES, addDays, planToday, whatNow } from '../../packages/core/src/index.ts';

export const HOURS = Array.from({ length: 19 }, (_, i) => i + 5);
export const SLEEPS = { good: 450, bad: 270 };

/** When our person really does things: they do not eat at five in the morning. */
const DONE_AT = {
  suhoor: 5,
  breakfast: 8,
  lunch: 13,
  snack: 17,
  ftour: 18,
  dinner: 21,
};
const TRAINS_AT = { false: 11, true: 20 };

const DATE = '2026-01-15';
const PERSON = {
  goal: 'lose',
  sex: 'female',
  birthYear: 1993,
  heightCm: 166,
  weightKg: 72,
  daysPerWeek: 3,
  place: 'gym',
  level: 'new',
  sports: ['swimming', 'padel'],
  avoid: [],
  conditions: [],
  sugarMedicine: false,
};
const HISTORY = [2, 5, 7, 9, 12, 14, 16].map((ago) => ({
  date: addDays(DATE, -ago),
  meals: {},
  workout: { kind: 'strength', effort: 'right' },
}));

function describe(today, now, locale) {
  const t = MESSAGES[locale];
  const base = {
    ready: `${t.ready[today.ready.level]}. ${today.ready.reasons.map((r) => t.reasons[r]).join(' ')}`,
  };
  if (now.kind === 'done')
    return { ...base, label: '', title: t.now.allDone, text: t.now.allDoneBody };
  if (now.kind === 'meal') {
    const { slot, dish, portion, kcal } = now.meal;
    const amount = kcal.toLocaleString(locale === 'ar' ? 'ar-MA' : locale);
    return {
      ...base,
      label: `${now.later ? t.now.later : t.now.title} · ${t.slots[slot]}`,
      title: t.dishes[dish],
      text: `${t.portions[portion]} · ${amount} ${t.common.kcal}`,
    };
  }
  const { kind, minutes, rounds, items } = today.workout;
  const facts = [`${minutes} ${t.common.min}`];
  if (kind === 'strength') facts.push(t.move.rounds.replace('{n}', rounds));
  return {
    ...base,
    label: `${t.now.title} · ${t.move.title}`,
    title: t.kinds[kind],
    text: [facts.join(' · '), ...items.map((item) => t.exercises[item.id][0])].join('\n'),
  };
}

/** What the card says for every hour, night and fast. Our person does what it says, at DONE_AT. */
export function answers(locale) {
  const all = {};
  for (const [sleep, sleepMinutes] of Object.entries(SLEEPS)) {
    for (const fasting of [false, true]) {
      const day = { date: DATE, meals: {}, sleepMinutes };
      all[`${sleep}-${fasting ? 'on' : 'off'}`] = HOURS.map((hour) => {
        const today = planToday({ ...PERSON, fasting }, DATE, [...HISTORY, day]);
        const now = whatNow(today, hour);
        const answer = describe(today, now, locale);
        if (now.kind === 'meal' && !now.later && hour >= DONE_AT[now.meal.slot])
          day.meals[now.meal.slot] = { eaten: true };
        if (now.kind === 'workout' && hour >= TRAINS_AT[fasting])
          day.workout = { kind: today.workout.kind, effort: 'right' };
        return answer;
      });
    }
  }
  return all;
}
