import { addDays, localDate, type Signals } from '@besa7a/core';
import type { DaySignals } from './types';

/** Gathers values by day and drops what is missing: both platforms can say 0 for "no data". */
export class Collector {
  private readonly days = new Map<string, DaySignals>();

  add(date: string, key: keyof Signals, value: number | undefined, decimals = 0): void {
    if (value === undefined || !Number.isFinite(value) || value <= 0) return;
    const day = this.days.get(date) ?? { date };
    day[key] = Number(value.toFixed(decimals));
    this.days.set(date, day);
  }

  result(): DaySignals[] {
    return [...this.days.values()].sort((a, b) => a.date.localeCompare(b.date));
  }
}

/** Midnight, on the phone's clock, at the start of the first of the last `days` days. */
export const startOf = (days: number): Date =>
  new Date(`${addDays(localDate(), 1 - days)}T00:00:00`);
