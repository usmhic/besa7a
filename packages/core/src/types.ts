import { z } from 'zod';
import type { Notice } from './notice';
import type { Shape } from './shape';

// Zod would otherwise compile its checks with `eval`, which the admin panel's pages do not allow.
z.config({ jitless: true });

export const GOALS = ['lose', 'fit', 'muscle'] as const;
export const PLACES = ['gym', 'home'] as const;
export const SPORTS = [
  'football',
  'running',
  'swimming',
  'cycling',
  'boxing',
  'padel',
  'basketball',
  'hiking',
  'dance',
  'yoga',
] as const;
export const LEVELS = ['new', 'regular'] as const;
export const SEXES = ['female', 'male', 'other'] as const;
export const AVOIDS = ['meat', 'fish', 'dairy', 'egg', 'gluten', 'nuts'] as const;
/** Common conditions that everyday food, movement and sleep are known to help. See docs/health.md. */
export const CONDITIONS = [
  'diabetes',
  'pressure',
  'cholesterol',
  'liver',
  'knees',
  'iron',
] as const;
export const FEELS = ['great', 'ok', 'tired', 'unwell'] as const;
export const EFFORTS = ['easy', 'right', 'hard'] as const;
export const SLOTS = ['breakfast', 'lunch', 'snack', 'dinner', 'ftour', 'suhoor', 'extra'] as const;
export const WORKOUT_KINDS = ['strength', 'sport', 'walk', 'rest'] as const;

export type Goal = (typeof GOALS)[number];
export type Sport = (typeof SPORTS)[number];
export type Avoid = (typeof AVOIDS)[number];
export type Condition = (typeof CONDITIONS)[number];
export type Feel = (typeof FEELS)[number];
export type Effort = (typeof EFFORTS)[number];
export type Slot = (typeof SLOTS)[number];
export type WorkoutKind = (typeof WORKOUT_KINDS)[number];

/** A calendar day where the user is, as `YYYY-MM-DD`. Never a timestamp. */
export const dateSchema = z.iso.date();

const thisYear = () => new Date().getUTCFullYear();

export const profileSchema = z.object({
  goal: z.enum(GOALS),
  sex: z.enum(SEXES),
  /** Besa7a is for adults: its calorie rules are not meant for anyone still growing. */
  birthYear: z
    .number()
    .int()
    .min(1920)
    .refine((year) => year <= thisYear() - 18, 'adults_only'),
  heightCm: z.number().min(120).max(230),
  weightKg: z.number().min(35).max(300),
  daysPerWeek: z.number().int().min(2).max(5),
  place: z.enum(PLACES),
  level: z.enum(LEVELS),
  /** Sports to enjoy on days without gym. */
  sports: z.array(z.enum(SPORTS)).max(SPORTS.length).default([]),
  avoid: z.array(z.enum(AVOIDS)).max(AVOIDS.length).default([]),
  /** Told by a doctor. Besa7a adapts to them and never guesses them. */
  conditions: z.array(z.enum(CONDITIONS)).max(CONDITIONS.length).default([]),
  /** Insulin, or tablets that can make blood sugar drop too low. */
  sugarMedicine: z.boolean().default(false),
  /** Meals become ftour, dinner and suhoor, and training stays light. */
  fasting: z.boolean().default(false),
});
export type Profile = z.infer<typeof profileSchema>;

/** What a watch, band or phone tells us about one day. Daily totals only, never raw samples. */
export const signalsSchema = z.object({
  sleepMinutes: z.number().int().min(0).max(1440).nullish(),
  restingHr: z.number().min(25).max(150).nullish(),
  hrvMs: z.number().min(1).max(400).nullish(),
  steps: z.number().int().min(0).max(200_000).nullish(),
  activeKcal: z.number().min(0).max(10_000).nullish(),
  /** Minutes of exercise recorded by any app, whatever the sport. */
  sportMinutes: z.number().int().min(0).max(1440).nullish(),
  weightKg: z.number().min(35).max(300).nullish(),
});
export type Signals = z.infer<typeof signalsSchema>;

export const healthSyncSchema = z.object({
  days: z
    .array(signalsSchema.extend({ date: dateSchema }))
    .min(1)
    .max(31),
});

const mealLogSchema = z.object({
  dish: z.string().max(40).optional(),
  eaten: z.boolean().optional(),
});
export type MealLog = z.infer<typeof mealLogSchema>;

export const dayPatchSchema = z
  .object({
    feel: z.enum(FEELS).nullable(),
    weightKg: z.number().min(35).max(300),
    /** Told by hand, for those who sleep without a watch. */
    sleepMinutes: z.number().int().min(0).max(1440),
    workout: z.object({ kind: z.enum(WORKOUT_KINDS), effort: z.enum(EFFORTS) }).nullable(),
    meals: z.partialRecord(z.enum(SLOTS), mealLogSchema),
  })
  .partial();
export type DayPatch = z.infer<typeof dayPatchSchema>;

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().max(200).pipe(z.email()),
  password: z.string().min(8).max(200),
});

export interface Day extends Signals {
  date: string;
  feel?: Feel | null;
  workout?: { kind: WorkoutKind; effort: Effort } | null;
  meals: Partial<Record<Slot, MealLog>>;
}

export interface Me {
  profile: Profile | null;
  email: string | null;
  lastHealthDate: string | null;
  notice: Notice | null;
}

export interface WeekDay {
  date: string;
  workout: WorkoutKind | null;
  mealsEaten: number;
  sleepMinutes: number | null;
  steps: number | null;
}

export interface Week {
  shape: Shape;
  days: WeekDay[];
  workoutsGoal: number;
  weights: { date: string; weightKg: number }[];
}
