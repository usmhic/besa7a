import { dayNumber } from './dates';
import type { Condition, Profile, Sport, WorkoutKind } from './types';

export type CareAlert =
  'sugarBeforeSport' | 'pressureBeforeWeights' | 'fastingSugar' | 'fastingMedicine';

export const CARE_PARTS = ['eat', 'move', 'doctor'] as const;
export type CarePart = (typeof CARE_PARTS)[number];

/** What someone with a condition should know today. Every rule and its source is in docs/health.md. */
export interface Care {
  /** Safety first: always shown, never rotated away. */
  alerts: CareAlert[];
  /** One thing to remember today. */
  tip: { condition: Condition; part: CarePart };
}

/** Steady movement treats these as much as food does. */
const NEEDS_CARDIO: readonly Condition[] = ['diabetes', 'pressure', 'cholesterol', 'liver'];
/** Running, jumping and turning. */
const HARD_ON_KNEES: readonly Sport[] = ['football', 'running', 'boxing', 'padel', 'basketball'];
const CARDIO_MINUTES = 150;
export const WALK_MINUTES = 30;

const has = (profile: Profile, ...conditions: readonly Condition[]): boolean =>
  profile.conditions.some((condition) => conditions.includes(condition));

export const needsCardio = (profile: Profile): boolean => has(profile, ...NEEDS_CARDIO);
/** Light and many instead of heavy and few: straining sends blood pressure up. */
export const liftsLight = (profile: Profile): boolean => has(profile, 'pressure');
export const hasSoreKnees = (profile: Profile): boolean => has(profile, 'knees');
export const takesSugarMedicine = (profile: Profile): boolean =>
  has(profile, 'diabetes') && profile.sugarMedicine;

/** The walk after each gym session that, with a half-hour walk on the other days, makes 150 minutes. */
export function finisherMinutes(daysPerWeek: number): number {
  const missing = CARDIO_MINUTES - WALK_MINUTES * (7 - daysPerWeek);
  return Math.max(10, Math.ceil(missing / daysPerWeek / 5) * 5);
}

export const gentleSports = (profile: Profile): Sport[] =>
  hasSoreKnees(profile)
    ? profile.sports.filter((sport) => !HARD_ON_KNEES.includes(sport))
    : profile.sports;

export function planCare(profile: Profile, date: string, workout: WorkoutKind): Care | null {
  const { conditions, fasting } = profile;
  if (conditions.length === 0) return null;
  const alerts: CareAlert[] = [];
  if (fasting && has(profile, 'diabetes')) alerts.push('fastingSugar');
  else if (fasting && conditions.some((condition) => condition !== 'knees')) {
    alerts.push('fastingMedicine');
  }
  if (takesSugarMedicine(profile) && workout !== 'rest') alerts.push('sugarBeforeSport');
  if (has(profile, 'pressure') && workout === 'strength') alerts.push('pressureBeforeWeights');
  const turn = dayNumber(date) % (conditions.length * CARE_PARTS.length);
  return {
    alerts,
    tip: {
      condition: conditions[turn % conditions.length]!,
      part: CARE_PARTS[Math.floor(turn / conditions.length)]!,
    },
  };
}
