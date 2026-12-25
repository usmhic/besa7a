import { hasSport } from './workout';
import type { Day } from './types';

export interface Shape {
  /** Starts at 1 and never goes down: a week off takes nothing away. */
  level: number;
  /** Sessions so far, gym and sport together. */
  sessions: number;
  /** How far this level is, from 0 to 1. */
  progress: number;
  /** Sessions left until the next level. */
  left: number;
}

/** Sessions needed to reach a level: 0, 2, 5, 9, 14… Quick at first, then steadier. */
const needed = (level: number): number => ((level - 1) * (level + 2)) / 2;

export function shapeOf(days: Day[]): Shape {
  const sessions = days.filter((day) => day.workout?.kind === 'strength' || hasSport(day)).length;
  let level = 1;
  while (needed(level + 1) <= sessions) level++;
  const from = needed(level);
  const to = needed(level + 1);
  return { level, sessions, progress: (sessions - from) / (to - from), left: to - sessions };
}
