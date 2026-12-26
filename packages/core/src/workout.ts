import {
  finisherMinutes,
  gentleSports,
  hasSoreKnees,
  liftsLight,
  needsCardio,
  WALK_MINUTES,
} from './care';
import { dayNumber } from './dates';
import type { Readiness } from './readiness';
import type { Day, Effort, Profile, Sport, WorkoutKind } from './types';

export type ExerciseId =
  | 'chairSquat'
  | 'squat'
  | 'splitSquat'
  | 'legPress'
  | 'gobletSquat'
  | 'wallPushup'
  | 'kneePushup'
  | 'pushup'
  | 'chestPress'
  | 'dumbbellBench'
  | 'backpackRow'
  | 'seatedRow'
  | 'latPulldown'
  | 'gluteBridge'
  | 'singleLegBridge'
  | 'romanianDeadlift'
  | 'backpackPress'
  | 'shoulderPress'
  | 'stepUp'
  | 'reverseLunge'
  | 'deadBug'
  | 'plank'
  | 'briskWalk'
  | 'easyWalk'
  | 'catCow'
  | 'hipStretch'
  | 'calmBreathing';

export interface ExerciseItem {
  id: ExerciseId;
  amount: number;
  unit: 'reps' | 'seconds' | 'minutes';
  eachSide: boolean;
  /** You have outgrown the last variation: use a bit more weight than last time. */
  heavier: boolean;
  /** Done with a weight to choose, not only your own body. */
  loaded: boolean;
}

export type WorkoutNote =
  'lighter' | 'welcomeBack' | 'restDay' | 'sportDay' | 'afterFtour' | 'brisk' | 'gentleKnees';

export interface Workout {
  kind: WorkoutKind;
  rounds: number;
  minutes: number;
  items: ExerciseItem[];
  /** Done once, after the rounds. */
  finisher: ExerciseItem | null;
  /** On a sport day: your sports, today's suggestion first. */
  sports: Sport[];
  notes: WorkoutNote[];
  done: Effort | null;
  /** A health app recorded it, so nobody had to tick anything. */
  recorded: boolean;
}

type Ladder = ExerciseId[];
type Pattern = 'squat' | 'push' | 'pull' | 'hinge' | 'shoulder' | 'lunge' | 'core';

/** Each pattern goes from easier to harder; you climb one rung about every three steps. */
const LADDERS: Record<Profile['place'], Record<Pattern, Ladder>> = {
  home: {
    squat: ['chairSquat', 'squat', 'splitSquat'],
    push: ['wallPushup', 'kneePushup', 'pushup'],
    pull: ['backpackRow'],
    hinge: ['gluteBridge', 'singleLegBridge'],
    shoulder: ['backpackPress'],
    lunge: ['stepUp', 'reverseLunge'],
    core: ['deadBug', 'plank'],
  },
  gym: {
    squat: ['legPress', 'gobletSquat'],
    push: ['chestPress', 'dumbbellBench'],
    pull: ['seatedRow', 'latPulldown'],
    hinge: ['gluteBridge', 'romanianDeadlift'],
    shoulder: ['shoulderPress'],
    lunge: ['stepUp', 'reverseLunge'],
    core: ['deadBug', 'plank'],
  },
};

/** Strong thighs help sore knees; deep and split ones hurt them. */
const KNEE_LADDERS: Record<Profile['place'], Partial<Record<Pattern, Ladder>>> = {
  home: { squat: ['chairSquat'], lunge: ['stepUp'] },
  gym: { squat: ['legPress'], lunge: ['stepUp'] },
};

/** Two full-body sessions that alternate. Miss a day and you simply do the next one. */
const SESSIONS: Pattern[][] = [
  ['squat', 'push', 'pull', 'core'],
  ['hinge', 'shoulder', 'lunge', 'pull'],
];

const EACH_SIDE = new Set<ExerciseId>([
  'splitSquat',
  'singleLegBridge',
  'stepUp',
  'reverseLunge',
  'deadBug',
  'hipStretch',
]);
const LOADED = new Set<ExerciseId>([
  'legPress',
  'gobletSquat',
  'chestPress',
  'dumbbellBench',
  'backpackRow',
  'seatedRow',
  'latPulldown',
  'romanianDeadlift',
  'backpackPress',
  'shoulderPress',
]);
/** Getting heavier makes no sense for these: they only get longer. */
const NO_LOAD = new Set<ExerciseId>(['plank', 'deadBug', 'pushup']);

const LIGHT_EXTRA_REPS = 5;
const MAX_STEP = 14;
const isStrength = (day: Day) => day.workout?.kind === 'strength';

const SPORT_MINUTES = 20;
/** Ticked here, or recorded by a health app on a day without gym. */
export const hasSport = (day: Day): boolean =>
  day.workout?.kind === 'sport' || (!isStrength(day) && (day.sportMinutes ?? 0) >= SPORT_MINUTES);

/** Sport on up to two days a week, never two days in a row. The other days are for an easy walk. */
function isSportDay(date: string, history: Day[]): boolean {
  const today = dayNumber(date);
  const ages = history.filter(hasSport).map((day) => today - dayNumber(day.date));
  return !ages.includes(1) && ages.filter((age) => age <= 6).length < 2;
}

/** How far you have come, from how every past session felt. */
export function trainingStep(level: Profile['level'], history: Day[]): number {
  let step = level === 'new' ? 0 : 3;
  for (const day of history) {
    if (!isStrength(day)) continue;
    if (day.workout!.effort === 'easy') step += 1;
    if (day.workout!.effort === 'right') step += 0.5;
    if (day.workout!.effort === 'hard') step -= 1;
    step = Math.max(0, Math.min(MAX_STEP, step));
  }
  return Math.floor(step);
}

/** Train when the week still has room and the body had its break, whatever the weekday. */
export function isTrainingDay(date: string, daysPerWeek: number, history: Day[]): boolean {
  const today = dayNumber(date);
  const ages = new Set(history.filter(isStrength).map((day) => today - dayNumber(day.date)));
  const inLastWeek = [1, 2, 3, 4, 5, 6].filter((age) => ages.has(age)).length;
  if (inLastWeek >= daysPerWeek) return false;
  if (daysPerWeek <= 3) return !ages.has(1);
  if (daysPerWeek === 4) return !(ages.has(1) && ages.has(2));
  return !(ages.has(1) && ages.has(2) && ages.has(3));
}

const minutesItem = (id: ExerciseId, amount: number): ExerciseItem => ({
  id,
  amount,
  unit: 'minutes',
  eachSide: false,
  heavier: false,
  loaded: false,
});

function strengthItem(ladder: Ladder, step: number): ExerciseItem {
  const rung = Math.floor(step / 3);
  const id = ladder[Math.min(rung, ladder.length - 1)]!;
  const timed = id === 'plank';
  return {
    id,
    amount: timed ? 20 + (step % 3) * 10 : 8 + (step % 3) * 2,
    unit: timed ? 'seconds' : 'reps',
    eachSide: EACH_SIDE.has(id),
    heavier: rung >= ladder.length && !NO_LOAD.has(id),
    loaded: LOADED.has(id),
  };
}

export function planWorkout(
  profile: Profile,
  today: Day,
  history: Day[],
  ready: Readiness,
): Workout {
  const sports = gentleSports(profile);
  // Once a session is logged the card keeps showing what was done.
  const kind: WorkoutKind =
    today.workout?.kind ??
    (ready.level === 'rest'
      ? 'rest'
      : isTrainingDay(today.date, profile.daysPerWeek, history)
        ? 'strength'
        : ready.level === 'full' && sports.length > 0 && isSportDay(today.date, history)
          ? 'sport'
          : 'walk');
  const recorded = !today.workout && (kind === 'sport' || kind === 'walk') && hasSport(today);
  const done = today.workout?.effort ?? (recorded ? 'right' : null);
  const common = { kind, finisher: null, sports: [], done, recorded };
  const notes: WorkoutNote[] = [];
  if (profile.fasting && kind !== 'rest') notes.push('afterFtour');

  if (kind === 'rest') {
    const items = [minutesItem('calmBreathing', 3), minutesItem('catCow', 2)];
    items.push({ ...minutesItem('hipStretch', 1), eachSide: true });
    return { ...common, rounds: 1, minutes: 7, items, notes };
  }
  if (kind === 'sport') {
    const first = dayNumber(today.date) % Math.max(1, sports.length);
    const rotated = [...sports.slice(first), ...sports.slice(0, first)];
    notes.unshift('sportDay');
    return { ...common, rounds: 1, minutes: 45, items: [], sports: rotated, notes };
  }
  if (kind === 'walk') {
    const minutes = ready.level === 'light' ? 20 : WALK_MINUTES;
    const brisk = ready.level === 'full' && needsCardio(profile);
    notes.unshift(brisk ? 'brisk' : 'restDay');
    const items = [minutesItem(brisk ? 'briskWalk' : 'easyWalk', minutes)];
    return { ...common, rounds: 1, minutes, items, notes };
  }

  const past = history.filter(isStrength);
  let step = trainingStep(profile.level, history);
  const last = past.at(-1);
  if (last && dayNumber(today.date) - dayNumber(last.date) > 14) {
    step = Math.max(0, step - 3);
    notes.unshift('welcomeBack');
  }
  let rounds = profile.level === 'new' && past.length < 6 ? 2 : 3;
  if (ready.level === 'light') {
    rounds -= 1;
    notes.unshift('lighter');
  }
  if (hasSoreKnees(profile)) notes.push('gentleKnees');
  const ladders = {
    ...LADDERS[profile.place],
    ...(hasSoreKnees(profile) ? KNEE_LADDERS[profile.place] : {}),
  };
  const items = SESSIONS[past.length % 2]!.map((pattern) =>
    strengthItem(ladders[pattern], step),
  ).map((item) =>
    liftsLight(profile) && item.loaded
      ? { ...item, amount: item.amount + LIGHT_EXTRA_REPS, heavier: false }
      : item,
  );
  const walk = needsCardio(profile)
    ? finisherMinutes(profile.daysPerWeek)
    : profile.goal === 'lose'
      ? 10
      : 0;
  const finisher = walk > 0 && ready.level === 'full' ? minutesItem('briskWalk', walk) : null;
  // About 1¾ minutes per set with its rest, plus five to warm up.
  const minutes = Math.round((5 + rounds * items.length * 1.75 + (finisher?.amount ?? 0)) / 5) * 5;
  return { ...common, rounds, minutes, items, finisher, notes };
}
