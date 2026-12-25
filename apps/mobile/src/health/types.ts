import type { Signals } from '@besa7a/core';

export type DaySignals = Signals & { date: string };

/** What each platform must offer. The rest of the app does not know which one it has. */
export interface HealthSource {
  /** Name people know it by. Null where no watch data can be read, such as in a browser. */
  name: string | null;
  available(): Promise<boolean>;
  /** Asks for read access. False when the system tells us it was refused. */
  connect(): Promise<boolean>;
  /** One total per day, for the last `days` days. Days without data are left out. */
  read(days: number): Promise<DaySignals[]>;
}
