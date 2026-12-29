import { z } from 'zod';
import { LOCALES } from './messages';
import type { NoticeTexts } from './notice';
import { dateSchema, type Effort, type Goal, type Profile, type Sport } from './types';

/** What the admin panel and the API say to each other. The phone app does not load this file. */

/** A number that may stand for fewer than `SMALLEST_GROUP` people. Then nobody gets to see it. */
export type Hidden = number | null;
export const SMALLEST_GROUP = 5;
export const hideFew = (people: number, count = people): Hidden =>
  people === 0 ? 0 : people < SMALLEST_GROUP ? null : count;

export interface DayCount {
  date: string;
  /** New people. */
  joined: number;
  /** People who ticked something. */
  active: number;
}

export interface Overview {
  /** Everyone with a plan. */
  people: number;
  joined: number;
  activeWeek: number;
  withEmail: number;
  withHealthApp: number;
  /** The last 30 days, oldest first. */
  days: DayCount[];
  /** How workouts felt in the last 30 days. */
  efforts: Record<Effort, Hidden>;
  goals: Record<Goal, Hidden>;
  places: Record<Profile['place'], Hidden>;
  levels: Record<Profile['level'], Hidden>;
  sports: Record<Sport, Hidden>;
}

export const PEOPLE_FILTERS = ['all', 'withEmail', 'withoutEmail', 'admins'] as const;
export type PeopleFilter = (typeof PEOPLE_FILTERS)[number];
export const PAGE_SIZE = 25;

export const peopleQuerySchema = z.object({
  search: z.string().trim().toLowerCase().max(200).default(''),
  show: z.enum(PEOPLE_FILTERS).default('all'),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});

/** Only what is needed to help someone: never their answers, their food, their weight or their health. */
export interface Person {
  id: string;
  email: string | null;
  joined: string;
  lastOpened: string | null;
  admin: boolean;
}

export interface Page<T> {
  total: number;
  rows: T[];
}

export const NOTICE_LENGTH = 240;
const text = z.string().trim().max(NOTICE_LENGTH);
export const noticeSchema = z.object({
  /** One language is enough; the others are better. */
  texts: z
    .partialRecord(z.enum(LOCALES), text)
    .transform((texts): NoticeTexts =>
      Object.fromEntries(Object.entries(texts).filter(([, value]) => value !== '')),
    )
    .refine((texts) => Object.keys(texts).length > 0, 'empty'),
  /** The last day people see it. */
  until: dateSchema.nullable(),
});
export type NoticeInput = z.infer<typeof noticeSchema>;

export interface AdminNotice extends NoticeInput {
  id: string;
  created: string;
  /** People see one message at a time: the newest that has not ended. */
  shown: boolean;
}

export interface AdminDish {
  id: string;
  off: boolean;
  /** People who ate or picked it in the last 30 days. */
  people: Hidden;
}

export const ACTIONS = [
  'signedIn',
  'madeAdmin',
  'removedAdmin',
  'signedOutPerson',
  'deletedPerson',
  'addedNotice',
  'changedNotice',
  'removedNotice',
  'dishOff',
  'dishOn',
] as const;
export type Action = (typeof ACTIONS)[number];

export interface LogEntry {
  id: string;
  at: string;
  admin: string;
  action: Action;
  /** The dish, the new admin's email or the start of a message. */
  detail: string | null;
}
