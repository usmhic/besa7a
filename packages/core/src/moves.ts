import type { ExerciseId } from './workout';

export const MUSCLES = [
  'thighs',
  'glutes',
  'hamstrings',
  'chest',
  'back',
  'shoulders',
  'arms',
  'core',
  'hips',
] as const;
export type Muscle = (typeof MUSCLES)[number];

/** The muscles that light up in the picture, and the seconds one repetition takes. */
export const MOVES: Record<ExerciseId, { muscles: readonly Muscle[]; seconds: number }> = {
  chairSquat: { muscles: ['thighs', 'glutes'], seconds: 4 },
  squat: { muscles: ['thighs', 'glutes'], seconds: 4 },
  splitSquat: { muscles: ['thighs', 'glutes'], seconds: 4 },
  legPress: { muscles: ['thighs', 'glutes'], seconds: 4 },
  gobletSquat: { muscles: ['thighs', 'glutes'], seconds: 4 },
  wallPushup: { muscles: ['chest', 'arms', 'shoulders'], seconds: 4 },
  kneePushup: { muscles: ['chest', 'arms', 'shoulders'], seconds: 4 },
  pushup: { muscles: ['chest', 'arms', 'shoulders'], seconds: 4 },
  chestPress: { muscles: ['chest', 'arms', 'shoulders'], seconds: 4 },
  dumbbellBench: { muscles: ['chest', 'arms', 'shoulders'], seconds: 4 },
  backpackRow: { muscles: ['back', 'arms'], seconds: 3.5 },
  seatedRow: { muscles: ['back', 'arms'], seconds: 3.5 },
  latPulldown: { muscles: ['back', 'arms'], seconds: 3.5 },
  gluteBridge: { muscles: ['glutes', 'hamstrings'], seconds: 3.5 },
  singleLegBridge: { muscles: ['glutes', 'hamstrings'], seconds: 3.5 },
  romanianDeadlift: { muscles: ['hamstrings', 'glutes', 'back'], seconds: 4 },
  backpackPress: { muscles: ['shoulders', 'arms'], seconds: 3.5 },
  shoulderPress: { muscles: ['shoulders', 'arms'], seconds: 3.5 },
  stepUp: { muscles: ['thighs', 'glutes'], seconds: 4 },
  reverseLunge: { muscles: ['thighs', 'glutes'], seconds: 4 },
  deadBug: { muscles: ['core'], seconds: 5 },
  plank: { muscles: ['core', 'shoulders'], seconds: 5 },
  briskWalk: { muscles: ['thighs', 'glutes'], seconds: 1.1 },
  easyWalk: { muscles: ['thighs', 'glutes'], seconds: 1.7 },
  catCow: { muscles: ['back', 'core'], seconds: 6 },
  hipStretch: { muscles: ['hips', 'thighs'], seconds: 6 },
  calmBreathing: { muscles: ['core'], seconds: 8 },
};
