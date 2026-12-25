import {
  addDays,
  dateSchema,
  dayPatchSchema,
  healthSyncSchema,
  loginSchema,
  planToday,
  planWeek,
  profileSchema,
  type Me,
  type Profile,
} from '@besa7a/core';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import fastifyStatic from '@fastify/static';
import Fastify, { type FastifyInstance, type FastifyRequest } from 'fastify';
import { resolve } from 'node:path';
import { ZodError } from 'zod';
import type { Config } from './config';
import type { Db } from './db';
import { checkPassword, hashPassword } from './secrets';
import { Store, type Account } from './store';

/** Errors the app knows how to explain. The code is the contract; the app has the words. */
class ApiError extends Error {
  constructor(
    readonly statusCode: number,
    readonly code: string,
  ) {
    super(code);
  }
}

declare module 'fastify' {
  interface FastifyRequest {
    account: Account | null;
    token: string;
  }
}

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

export async function buildApp(
  config: Omit<Config, 'DATABASE_URL' | 'PORT' | 'HOST'>,
  db: Db,
  logger = false,
): Promise<FastifyInstance> {
  const store = new Store(db);
  const app = Fastify({ logger, trustProxy: config.TRUST_PROXY, bodyLimit: 64 * 1024 });

  app.setErrorHandler((error: Error & { statusCode?: number }, request, reply) => {
    if (error instanceof ApiError) {
      return reply.code(error.statusCode).send({ error: error.code });
    }
    if (error instanceof ZodError) {
      const adultsOnly = error.issues.some((issue) => issue.message === 'adults_only');
      return reply.code(400).send({
        error: adultsOnly ? 'adults_only' : 'invalid',
        fields: error.issues.map((issue) => issue.path.join('.')),
      });
    }
    const status = error.statusCode ?? 500;
    if (status >= 500) request.log.error(error);
    const code = status === 429 ? 'too_many' : status < 500 ? 'invalid' : 'unknown';
    return reply.code(status).send({ error: code });
  });

  app.addHook('onSend', async (_request, reply) => {
    reply.header('X-Content-Type-Options', 'nosniff');
    reply.header('Referrer-Policy', 'no-referrer');
    reply.header('X-Frame-Options', 'DENY');
  });

  const origins = config.CORS_ORIGINS.split(',').filter(Boolean);
  if (origins.length > 0) {
    await app.register(cors, {
      origin: origins,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    });
  }
  await app.register(rateLimit, { max: 300, timeWindow: '1 minute' });

  app.get('/healthz', async () => {
    await store.ping();
    return { ok: true };
  });

  const slow = {
    config: { rateLimit: { max: config.AUTH_RATE_LIMIT, timeWindow: '1 minute' } },
  };

  /** No form to fill: an account is just a token until someone adds an email. */
  app.post('/v1/accounts', slow, async (_request, reply) => {
    reply.code(201);
    return { token: await store.createAccount() };
  });

  app.post('/v1/sessions', slow, async (request, reply) => {
    const { email, password } = loginSchema.parse(request.body);
    const login = await store.loginByEmail(email);
    if (!(await checkPassword(password, login?.password_hash ?? null)) || !login) {
      throw new ApiError(401, 'credentials');
    }
    reply.code(201);
    return { token: await store.createSession(login.id) };
  });

  await app.register(async (signedIn) => {
    signedIn.decorateRequest('account', null);
    signedIn.decorateRequest('token', '');
    signedIn.addHook('onRequest', async (request) => {
      request.token = request.headers.authorization?.replace(/^Bearer /, '') ?? '';
      request.account = request.token ? await store.accountByToken(request.token) : null;
      if (!request.account) throw new ApiError(401, 'signed_out');
      const addsHealth = request.method === 'PUT' && request.routeOptions.url === '/v1/health';
      if (request.account.scope === 'health' && !addsHealth) throw new ApiError(403, 'health_only');
    });

    signedIn.delete('/v1/sessions/current', async (request, reply) => {
      await store.deleteSession(request.token);
      return reply.code(204).send();
    });

    signedIn.get('/v1/me', async (request): Promise<Me> => {
      const { id, email, profile } = request.account!;
      return { email, profile, lastHealthDate: await store.lastHealthDate(id) };
    });

    signedIn.put('/v1/me/profile', async (request) => {
      const profile = profileSchema.parse(request.body);
      await store.setProfile(request.account!.id, profile);
      return profile;
    });

    signedIn.put('/v1/me/login', slow, async (request, reply) => {
      // Changing an existing login would need the old password first; that is not built yet.
      if (request.account!.email) throw new ApiError(409, 'has_login');
      const { email, password } = loginSchema.parse(request.body);
      if (!(await store.setLogin(request.account!.id, email, await hashPassword(password)))) {
        throw new ApiError(409, 'email_taken');
      }
      return reply.code(204).send();
    });

    /** For any other app or automation: a key that can add daily numbers and nothing else. */
    signedIn.post('/v1/me/health-key', slow, async (request, reply) => {
      reply.code(201);
      return { token: await store.createHealthKey(request.account!.id) };
    });

    signedIn.get('/v1/me/export', async (request) => {
      const { id, email, profile } = request.account!;
      return { email, profile, days: await store.days(id) };
    });

    signedIn.delete('/v1/me', async (request, reply) => {
      await store.deleteAccount(request.account!.id);
      return reply.code(204).send();
    });

    signedIn.get<{ Querystring: { date?: string } }>('/v1/today', async (request) => {
      const profile = readProfile(request);
      const date = readDate(request.query.date);
      return planToday(profile, date, await store.daysForPlan(request.account!.id, date));
    });

    signedIn.get<{ Querystring: { date?: string } }>('/v1/week', async (request) => {
      const profile = readProfile(request);
      const date = readDate(request.query.date);
      return planWeek(profile, date, await store.daysForPlan(request.account!.id, date));
    });

    /** Answers with the new plan, so one tap is one request. A week late is fine: phones go offline. */
    signedIn.patch<{ Params: { date: string } }>('/v1/days/:date', async (request) => {
      const profile = readProfile(request);
      const date = readDate(request.params.date, 7);
      const { id } = request.account!;
      await store.patchDay(id, date, dayPatchSchema.parse(request.body));
      return planToday(profile, date, await store.daysForPlan(id, date));
    });

    signedIn.put('/v1/health', async (request, reply) => {
      const { days } = healthSyncSchema.parse(request.body);
      // The last entry wins when a day is sent twice.
      const unique = new Map(days.map((day) => [readDate(day.date, 40), day]));
      await store.saveSignals(request.account!.id, [...unique.values()]);
      return reply.code(204).send();
    });
  });

  if (config.WEB_DIR) {
    await app.register(fastifyStatic, {
      root: resolve(config.WEB_DIR),
      setHeaders: (response, path) => {
        // Expo puts a hash in these names; everything else must be checked on each visit.
        const hashed = /[/\\](_expo|assets)[/\\]/.test(path);
        response.header(
          'Cache-Control',
          hashed ? 'public, max-age=31536000, immutable' : 'no-cache',
        );
      },
    });
  }
  app.setNotFoundHandler((request, reply) => {
    if (config.WEB_DIR && request.method === 'GET' && !request.url.startsWith('/v1/')) {
      return reply.sendFile('index.html');
    }
    return reply.code(404).send({ error: 'not_found' });
  });

  return app;
}
