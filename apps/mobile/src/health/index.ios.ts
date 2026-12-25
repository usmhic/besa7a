import { localDate, sleepByDay, sportByDay, type Signals } from '@besa7a/core';
import {
  CategoryValueSleepAnalysis,
  isHealthDataAvailableAsync,
  queryCategorySamples,
  queryStatisticsCollectionForQuantity,
  queryWorkoutSamples,
  requestAuthorization,
  WorkoutTypeIdentifier,
  type QuantityTypeIdentifier,
} from '@kingstinct/react-native-healthkit';
import { Collector, startOf } from './collect';
import type { HealthSource } from './types';

interface Metric {
  type: QuantityTypeIdentifier;
  key: keyof Signals;
  unit: string;
  total: boolean;
  decimals?: number;
}

const METRICS: Metric[] = [
  { type: 'HKQuantityTypeIdentifierStepCount', key: 'steps', unit: 'count', total: true },
  {
    type: 'HKQuantityTypeIdentifierActiveEnergyBurned',
    key: 'activeKcal',
    unit: 'kcal',
    total: true,
  },
  {
    type: 'HKQuantityTypeIdentifierRestingHeartRate',
    key: 'restingHr',
    unit: 'count/min',
    total: false,
  },
  {
    type: 'HKQuantityTypeIdentifierHeartRateVariabilitySDNN',
    key: 'hrvMs',
    unit: 'ms',
    total: false,
  },
  {
    type: 'HKQuantityTypeIdentifierBodyMass',
    key: 'weightKg',
    unit: 'kg',
    total: false,
    decimals: 1,
  },
];
const SLEEP = 'HKCategoryTypeIdentifierSleepAnalysis';

const ASLEEP: number[] = [
  CategoryValueSleepAnalysis.asleepUnspecified,
  CategoryValueSleepAnalysis.asleepCore,
  CategoryValueSleepAnalysis.asleepDeep,
  CategoryValueSleepAnalysis.asleepREM,
];

export const health: HealthSource = {
  name: 'Apple Health',
  available: () => isHealthDataAvailableAsync(),

  // Apple never says whether reading was refused; an empty result is all we can see.
  connect: () =>
    requestAuthorization({
      toRead: [...METRICS.map((metric) => metric.type), SLEEP, WorkoutTypeIdentifier],
    }),

  async read(days) {
    const startDate = startOf(days);
    const endDate = new Date();
    const found = new Collector();
    await Promise.all(
      METRICS.map(async ({ type, key, unit, total, decimals }) => {
        // HealthKit merges the watch and the phone itself, so steps are not counted twice.
        const buckets = await queryStatisticsCollectionForQuantity(
          type,
          [total ? 'cumulativeSum' : 'discreteAverage'],
          startDate,
          { day: 1 },
          { filter: { date: { startDate, endDate } }, unit },
        );
        for (const bucket of buckets) {
          if (!bucket.startDate) continue;
          const value = total ? bucket.sumQuantity : bucket.averageQuantity;
          found.add(localDate(new Date(bucket.startDate)), key, value?.quantity, decimals);
        }
      }),
    );
    const samples = await queryCategorySamples(SLEEP, {
      filter: { date: { startDate, endDate } },
      limit: 0,
    });
    const asleep = samples
      .filter((sample) => ASLEEP.includes(sample.value))
      .map((sample) => ({ start: new Date(sample.startDate), end: new Date(sample.endDate) }));
    for (const [date, minutes] of sleepByDay(asleep)) found.add(date, 'sleepMinutes', minutes);
    const workouts = await queryWorkoutSamples({
      filter: { date: { startDate, endDate } },
      limit: 0,
    });
    const sport = workouts.map(({ startDate: start, endDate: end }) => ({
      start: new Date(start),
      end: new Date(end),
    }));
    for (const [date, minutes] of sportByDay(sport)) found.add(date, 'sportMinutes', minutes);
    return found.result();
  },
};
