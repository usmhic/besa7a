import type { HealthSource } from './types';

/** Browsers cannot read a watch. They show what the phone app has synced. */
export const health: HealthSource = {
  name: null,
  available: async () => false,
  connect: async () => false,
  read: async () => [],
};
