import { localDate } from './dates';

export interface Interval {
  start: Date;
  end: Date;
}

/**
 * Minutes asleep per day, counted on the day you wake up.
 *
 * A watch and a phone often both record the same night, so overlapping intervals are merged first:
 * adding them up would double the sleep.
 */
export function sleepByDay(intervals: Interval[]): Map<string, number> {
  const merged: Interval[] = [];
  for (const { start, end } of [...intervals].sort((a, b) => +a.start - +b.start)) {
    if (end <= start) continue;
    const last = merged.at(-1);
    if (last && start <= last.end) {
      if (end > last.end) last.end = end;
    } else {
      merged.push({ start, end });
    }
  }
  const days = new Map<string, number>();
  for (const { start, end } of merged) {
    // Six hours later, a nap at 14:00 is still today and falling asleep at 23:00 is tomorrow's night.
    const day = localDate(new Date(+end + 6 * 3_600_000));
    days.set(day, (days.get(day) ?? 0) + (+end - +start) / 60_000);
  }
  for (const [day, minutes] of days) days.set(day, Math.min(1440, Math.round(minutes)));
  return days;
}

export const mean = (values: number[]): number =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
}

/** Values that are there: a watch left at home gives gaps, not zeros. */
export const present = (values: (number | null | undefined)[]): number[] =>
  values.filter((value): value is number => typeof value === 'number');
