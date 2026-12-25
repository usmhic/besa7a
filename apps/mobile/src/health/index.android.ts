import { localDate, sleepByDay, sportByDay, type Interval } from '@besa7a/core';
import {
  aggregateGroupByPeriod,
  getGrantedPermissions,
  getSdkStatus,
  initialize,
  readRecords,
  requestPermission,
  SdkAvailabilityStatus,
  SleepStageType,
  type AggregateResult,
  type AggregateResultRecordType,
} from 'react-native-health-connect';
import { Collector, startOf } from './collect';
import type { HealthSource } from './types';

const TYPES = [
  'Steps',
  'ActiveCaloriesBurned',
  'RestingHeartRate',
  'HeartRateVariabilityRmssd',
  'SleepSession',
  'ExerciseSession',
  'Weight',
] as const;

const NOT_ASLEEP: number[] = [
  SleepStageType.AWAKE,
  SleepStageType.OUT_OF_BED,
  7 /* awake in bed */,
];

export const health: HealthSource = {
  name: 'Health Connect',
  available: async () => (await getSdkStatus()) === SdkAvailabilityStatus.SDK_AVAILABLE,

  async connect() {
    await initialize();
    const granted = await requestPermission(
      TYPES.map((recordType) => ({ accessType: 'read' as const, recordType })),
    );
    return granted.length > 0;
  },

  async read(days) {
    await initialize();
    const granted = new Set<string>(
      (await getGrantedPermissions()).map((permission) => permission.recordType),
    );
    const start = startOf(days);
    const timeRangeFilter = {
      operator: 'between' as const,
      startTime: start.toISOString(),
      endTime: new Date().toISOString(),
    };
    const found = new Collector();

    // Health Connect merges several apps itself here, so steps are not counted twice.
    const perDay = async <T extends AggregateResultRecordType>(
      recordType: T,
      use: (date: string, result: AggregateResult<T>) => void,
    ) => {
      if (!granted.has(recordType)) return;
      const buckets = await aggregateGroupByPeriod({
        recordType,
        timeRangeFilter,
        timeRangeSlicer: { period: 'DAYS', length: 1 },
      });
      // Buckets start at local midnight, written without a time zone: the date is the first part.
      for (const { startTime, result } of buckets) use(startTime.slice(0, 10), result);
    };

    await perDay('Steps', (date, r) => found.add(date, 'steps', r.COUNT_TOTAL));
    await perDay('ActiveCaloriesBurned', (date, r) =>
      found.add(date, 'activeKcal', r.ACTIVE_CALORIES_TOTAL?.inKilocalories),
    );
    await perDay('RestingHeartRate', (date, r) => found.add(date, 'restingHr', r.BPM_AVG));
    await perDay('Weight', (date, r) => found.add(date, 'weightKg', r.WEIGHT_AVG?.inKilograms, 1));

    if (granted.has('HeartRateVariabilityRmssd')) {
      const { records } = await readRecords('HeartRateVariabilityRmssd', { timeRangeFilter });
      const byDay = new Map<string, number[]>();
      for (const { time, heartRateVariabilityMillis } of records) {
        const date = localDate(new Date(time));
        byDay.set(date, [...(byDay.get(date) ?? []), heartRateVariabilityMillis]);
      }
      for (const [date, values] of byDay) {
        found.add(date, 'hrvMs', values.reduce((sum, value) => sum + value, 0) / values.length);
      }
    }

    if (granted.has('SleepSession')) {
      const { records } = await readRecords('SleepSession', { timeRangeFilter });
      const asleep = records.flatMap((session): Interval[] => {
        // Without stages, the whole session is the best we know.
        const parts = session.stages?.length
          ? session.stages.filter((stage) => !NOT_ASLEEP.includes(stage.stage))
          : [session];
        return parts.map((part) => ({
          start: new Date(part.startTime),
          end: new Date(part.endTime),
        }));
      });
      for (const [date, minutes] of sleepByDay(asleep)) found.add(date, 'sleepMinutes', minutes);
    }
    if (granted.has('ExerciseSession')) {
      const { records } = await readRecords('ExerciseSession', { timeRangeFilter });
      const sport = records.map(({ startTime, endTime }) => ({
        start: new Date(startTime),
        end: new Date(endTime),
      }));
      for (const [date, minutes] of sportByDay(sport)) found.add(date, 'sportMinutes', minutes);
    }
    return found.result();
  },
};
