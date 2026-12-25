import { dayNumber } from './dates';
import type { Readiness } from './readiness';
import type { Day, Effort, Profile, WorkoutKind } from './types';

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

export type WorkoutNote = 'lighter' | 'welcomeBack' | 'restDay' | 'afterFtour';

export interface Workout {
  kind: WorkoutKind;
  rounds: number;
  minutes: number;
  items: ExerciseItem[];
  /** Done once, after the rounds. */
  finisher: ExerciseItem | null;
  notes: WorkoutNote[];
  done: Effort | null;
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

const MAX_STEP = 14;
const isStrength = (day: Day) => day.workout?.kind === 'strength';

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
  const done = today.workout?.effort ?? null;
  // Once a session is logged the card keeps showing what was done.
  const kind: WorkoutKind =
    today.workout?.kind ??
    (ready.level === 'rest'
      ? 'rest'
      : isTrainingDay(today.date, profile.daysPerWeek, history)
        ? 'strength'
        : 'walk');
  const notes: WorkoutNote[] = [];
  if (profile.fasting && kind !== 'rest') notes.push('afterFtour');

  if (kind === 'rest') {
    const items = [minutesItem('calmBreathing', 3), minutesItem('catCow', 2)];
    items.push({ ...minutesItem('hipStretch', 1), eachSide: true });
    return { kind, rounds: 1, minutes: 7, items, finisher: null, notes, done };
  }
  if (kind === 'walk') {
    const minutes = ready.level === 'light' ? 20 : 30;
    notes.unshift('restDay');
    const items = [minutesItem('easyWalk', minutes)];
    return { kind, rounds: 1, minutes, items, finisher: null, notes, done };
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
  const ladders = LADDERS[profile.place];
  const items = SESSIONS[past.length % 2]!.map((pattern) => strengthItem(ladders[pattern], step));
  const finisher =
    profile.goal === 'lose' && ready.level === 'full' ? minutesItem('briskWalk', 10) : null;
  // About 1¾ minutes per set with its rest, plus five to warm up.
  const minutes = Math.round((5 + rounds * items.length * 1.75 + (finisher?.amount ?? 0)) / 5) * 5;
  return { kind, rounds, minutes, items, finisher, notes, done };
}
