import {
  addDays,
  dateSchema,
  dayPatchSchema,
  healthSyncSchema,
  planToday,
  planWeek,
  type Profile,
  type Today,
} from '@besa7a/core';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { ApiError } from '../errors';
import type { Store } from '../store';

/** The day on the user's own calendar. Time zones put it at most a day away from the server's. */
function readDate(value: unknown, oldest = 1): string {
  const date = dateSchema.parse(value);
  const utc = new Date().toISOString().slice(0, 10);
  if (date > addDays(utc, 1) || date < addDays(utc, -oldest)) throw new ApiError(400, 'bad_date');
  return date;
}

const readProfile = (request: FastifyRequest): Profile => {
  if (!request.account!.profile) throw new ApiError(409, 'no_profile');
  return request.account!.profile;
};

/** What to do today, how it is going, and what a person or a watch tells about a day. */
export function planRoutes(app: FastifyInstance, store: Store): void {
  async function plan(profile: Profile, accountId: string, date: string): Promise<Today> {
    const [days, off] = await Promise.all([store.daysForPlan(accountId, date), store.dishesOff()]);
    return planToday(profile, date, days, off);
  }

  app.get<{ Querystring: { date?: string } }>('/v1/today', async (request) => {
    const profile = readProfile(request);
    const date = readDate(request.query.date);
    return plan(profile, request.account!.id, date);
  });

  app.get<{ Querystring: { date?: string } }>('/v1/week', async (request) => {
    const profile = readProfile(request);
    const date = readDate(request.query.date);
    return planWeek(profile, date, await store.daysForPlan(request.account!.id, date));
  });

  /** Answers with the new plan, so one tap is one request. A week late is fine: phones go offline. */
  app.patch<{ Params: { date: string } }>('/v1/days/:date', async (request) => {
    const profile = readProfile(request);
    const date = readDate(request.params.date, 7);
    const { id } = request.account!;
    await store.patchDay(id, date, dayPatchSchema.parse(request.body));
    return plan(profile, id, date);
  });

  app.put('/v1/health', async (request, reply) => {
    const { days } = healthSyncSchema.parse(request.body);
    // The last entry wins when a day is sent twice.
    const unique = new Map(days.map((day) => [readDate(day.date, 40), day]));
    await store.saveSignals(request.account!.id, [...unique.values()]);
    return reply.code(204).send();
  });
}
