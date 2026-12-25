import { dayNumber } from './dates';
import { median, present } from './signals';
import type { Day } from './types';

export type ReadinessLevel = 'rest' | 'light' | 'full';
export type ReadinessReason =
  | 'unwell'
  | 'tired'
  | 'great'
  | 'sleepVeryShort'
  | 'sleepShort'
  | 'sleepGood'
  | 'bigDay'
  | 'heartHigh'
  | 'hrvLow'
  | 'fasting'
  | 'noSignals';

export interface Readiness {
  level: ReadinessLevel;
  /** Why, most important first. Shown to the user, so every rule must be explainable. */
  reasons: ReadinessReason[];
}

/** Compare people with themselves only: a normal pulse for one is a high one for another. */
const BASELINE_DAYS = 28;
const BASELINE_MIN_VALUES = 7;

function baseline(values: (number | null | undefined)[]): number | null {
  const known = present(values);
  return known.length >= BASELINE_MIN_VALUES ? median(known) : null;
}

export function readiness(today: Day, history: Day[], fasting = false): Readiness {
  if (today.feel === 'unwell') return { level: 'rest', reasons: ['unwell'] };

  const now = dayNumber(today.date);
  const recent = history.filter((day) => {
    const age = now - dayNumber(day.date);
    return age > 0 && age <= BASELINE_DAYS;
  });
  const reasons: ReadinessReason[] = [];
  let strain = 0;
  const add = (points: number, reason: ReadinessReason) => {
    strain += points;
    reasons.push(reason);
  };

  if (today.feel === 'tired') add(1, 'tired');

  const sleep = today.sleepMinutes;
  if (sleep != null && sleep > 0) {
    if (sleep < 5 * 60) add(2, 'sleepVeryShort');
    else if (sleep < 6 * 60) add(1, 'sleepShort');
  }

  const yesterday = recent.find((day) => now - dayNumber(day.date) === 1);
  if ((yesterday?.sportMinutes ?? 0) >= 90) add(1, 'bigDay');

  const usualHr = baseline(recent.map((day) => day.restingHr));
  if (usualHr != null && today.restingHr != null) {
    if (today.restingHr >= usualHr + 10) add(2, 'heartHigh');
    else if (today.restingHr >= usualHr + 5) add(1, 'heartHigh');
  }

  const usualHrv = baseline(recent.map((day) => day.hrvMs));
  if (usualHrv != null && today.hrvMs != null && today.hrvMs < usualHrv * 0.75) add(1, 'hrvLow');

  // Feeling great outweighs one small warning from the watch, never two.
  if (today.feel === 'great') add(-1, 'great');
  if (fasting) reasons.push('fasting');

  let level: ReadinessLevel = strain >= 3 ? 'rest' : strain >= 1 ? 'light' : 'full';
  if (fasting && level === 'full') level = 'light';

  if (level === 'full') {
    if (sleep != null && sleep >= 7 * 60) reasons.push('sleepGood');
    if (reasons.length === 0) reasons.push('noSignals');
  }
  return { level, reasons };
}
