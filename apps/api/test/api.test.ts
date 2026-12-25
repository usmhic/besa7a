import { addDays, type Profile, type Today } from '@besa7a/core';
import type { FastifyInstance, InjectOptions } from 'fastify';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app';
import { connect, migrate, type Db } from '../src/db';

const url = process.env.DATABASE_URL ?? 'postgresql://besa7a@localhost:5432/besa7a';
const today = new Date().toISOString().slice(0, 10);
const profile: Profile = {
  goal: 'fit',
  sex: 'female',
  birthYear: 1990,
  heightCm: 168,
  weightKg: 65,
  daysPerWeek: 3,
  place: 'home',
  level: 'new',
  sports: ['running'],
  avoid: ['meat'],
  fasting: false,
};
const settings = { WEB_DIR: '', CORS_ORIGINS: '', AUTH_RATE_LIMIT: 1000, TRUST_PROXY: false };

let db: Db;
let app: FastifyInstance;
const created: string[] = [];

beforeAll(async () => {
  db = connect(url);
  await Promise.all([migrate(db), migrate(db)]);
  app = await buildApp(settings, db);
});
afterAll(async () => {
  for (const token of created) await call(token, 'DELETE', '/v1/me');
  await app.close();
  await db.end();
});

const call = (token: string, method: InjectOptions['method'], path: string, payload?: object) =>
  app.inject({ method, url: path, payload, headers: { authorization: `Bearer ${token}` } });

async function person(withProfile = true): Promise<string> {
  const { token } = (await app.inject({ method: 'POST', url: '/v1/accounts' })).json();
  created.push(token);
  if (withProfile) await call(token, 'PUT', '/v1/me/profile', profile);
  return token;
}
const plan = async (token: string): Promise<Today> =>
  (await call(token, 'GET', `/v1/today?date=${today}`)).json();

describe('starting', () => {
  it('needs no sign-up, only a profile', async () => {
    const token = await person(false);
    const early = await call(token, 'GET', `/v1/today?date=${today}`);
    expect([early.statusCode, early.json()]).toEqual([409, { error: 'no_profile' }]);
    await call(token, 'PUT', '/v1/me/profile', profile);
    const day = await plan(token);
    expect(day.workout.kind).toBe('strength');
    expect(day.food.meals).toHaveLength(4);
  });
  it('refuses minors with a reason the app can show', async () => {
    const token = await person(false);
    const birthYear = new Date().getUTCFullYear() - 15;
    const reply = await call(token, 'PUT', '/v1/me/profile', { ...profile, birthYear });
    expect(reply.statusCode).toBe(400);
    expect(reply.json().error).toBe('adults_only');
  });
  it('keeps strangers out', async () => {
    for (const token of ['', 'nope']) {
      expect((await call(token, 'GET', '/v1/me')).statusCode).toBe(401);
    }
  });
});

describe('a day', () => {
  it('ticks, swaps and unticks without losing anything', async () => {
    const token = await person();
    const lunch = (await plan(token)).food.meals[1]!;
    const patch = (body: object) => call(token, 'PATCH', `/v1/days/${today}`, body);
    await patch({ meals: { lunch: { dish: lunch.next } } });
    await patch({ meals: { lunch: { eaten: true }, dinner: { eaten: true } } });
    const reply = await patch({ workout: { kind: 'strength', effort: 'right' }, feel: 'great' });
    const after: Today = reply.json();
    expect(after.food.meals[1]).toMatchObject({ dish: lunch.next, eaten: true });
    expect(after.food.meals[3]!.eaten).toBe(true);
    expect(after.workout.done).toBe('right');
    const undone: Today = (await patch({ workout: null })).json();
    expect(undone.workout.done).toBeNull();
    expect(undone.feel).toBe('great');
  });
  it('keeps both of two ticks sent at the same moment', async () => {
    const token = await person();
    await Promise.all(
      ['breakfast', 'lunch', 'snack', 'dinner'].map((slot) =>
        call(token, 'PATCH', `/v1/days/${today}`, { meals: { [slot]: { eaten: true } } }),
      ),
    );
    expect((await plan(token)).food.meals.every((meal) => meal.eaten)).toBe(true);
  });
  it('refuses made-up days and values', async () => {
    const token = await person();
    expect((await call(token, 'GET', '/v1/today?date=tomorrow')).statusCode).toBe(400);
    expect((await call(token, 'GET', '/v1/today')).statusCode).toBe(400);
    const far = `/v1/days/${addDays(today, 5)}`;
    expect((await call(token, 'PATCH', far, { feel: 'ok' })).statusCode).toBe(400);
    const day = `/v1/days/${today}`;
    expect((await call(token, 'PATCH', day, { feel: 'angry' })).statusCode).toBe(400);
    expect((await call(token, 'PATCH', day, { meals: { brunch: {} } })).statusCode).toBe(400);
  });
});

describe('the watch', () => {
  it('changes the plan after a bad night', async () => {
    const token = await person();
    expect((await plan(token)).ready.level).toBe('full');
    const days = Array.from({ length: 10 }, (_, ago) => ({
      date: addDays(today, -ago),
      sleepMinutes: ago ? 450 : 290,
      restingHr: ago ? 58 : 70,
      activeKcal: 420.5,
    }));
    expect((await call(token, 'PUT', '/v1/health', { days })).statusCode).toBe(204);
    const day = await plan(token);
    expect(day.ready).toEqual({ level: 'rest', reasons: ['sleepVeryShort', 'heartHigh'] });
    expect(day.workout.kind).toBe('rest');
    expect(day.food.notes).toContain('fromWatch');
    expect((await call(token, 'GET', '/v1/me')).json().lastHealthDate).toBe(today);
  });
  it('does not erase what it knew, nor what you ticked', async () => {
    const token = await person();
    await call(token, 'PATCH', `/v1/days/${today}`, { feel: 'tired' });
    await call(token, 'PUT', '/v1/health', { days: [{ date: today, sleepMinutes: 400 }] });
    await call(token, 'PUT', '/v1/health', {
      days: [
        { date: today, steps: 10 },
        { date: today, steps: 5000, sleepMinutes: null },
      ],
    });
    const day = await plan(token);
    expect(day.signals).toMatchObject({ sleepMinutes: 400, steps: 5000 });
    expect(day.feel).toBe('tired');
  });
});

describe('any other app', () => {
  it('gets a key that can add numbers and do nothing else', async () => {
    const token = await person();
    const key = (await call(token, 'POST', '/v1/me/health-key')).json().token;
    const body = { days: [{ date: today, sleepMinutes: 420, sportMinutes: 45 }] };
    expect((await call(key, 'PUT', '/v1/health', body)).statusCode).toBe(204);
    expect((await plan(token)).signals.sleepMinutes).toBe(420);
    for (const [method, path] of [
      ['GET', '/v1/me'],
      ['GET', '/v1/me/export'],
      ['DELETE', '/v1/me'],
      ['POST', '/v1/me/health-key'],
      ['GET', `/v1/today?date=${today}`],
    ] as const) {
      expect((await call(key, method, path)).statusCode, path).toBe(403);
    }
    const second = (await call(token, 'POST', '/v1/me/health-key')).json().token;
    expect((await call(key, 'PUT', '/v1/health', body)).statusCode).toBe(401);
    expect((await call(second, 'PUT', '/v1/health', body)).statusCode).toBe(204);
  });
  it('is not needed: sleep can be told by hand', async () => {
    const token = await person();
    const reply = await call(token, 'PATCH', `/v1/days/${today}`, { sleepMinutes: 330 });
    expect(reply.json().ready).toEqual({ level: 'light', reasons: ['sleepShort'] });
  });
});

describe('account', () => {
  it('can be found again with an email, and signed out', async () => {
    const token = await person();
    const email = `${randomUUID()}@besa7a.test`;
    const login = { email: ` ${email.toUpperCase()} `, password: 'not-a-real-password' };
    expect((await call(token, 'PUT', '/v1/me/login', login)).statusCode).toBe(204);
    expect((await call(token, 'PUT', '/v1/me/login', login)).json().error).toBe('has_login');

    const other = await person();
    expect((await call(other, 'PUT', '/v1/me/login', login)).json().error).toBe('email_taken');

    const signIn = (payload: object) =>
      app.inject({ method: 'POST', url: '/v1/sessions', payload });
    for (const wrong of [
      { ...login, password: 'wrong-password' },
      { ...login, email: 'a@b.test' },
    ]) {
      expect((await signIn(wrong)).json()).toEqual({ error: 'credentials' });
    }
    const second = (await signIn(login)).json().token;
    expect((await call(second, 'GET', '/v1/me')).json()).toMatchObject({ email, profile });
    await call(second, 'DELETE', '/v1/sessions/current');
    expect((await call(second, 'GET', '/v1/me')).statusCode).toBe(401);
    expect((await call(token, 'GET', '/v1/me')).statusCode).toBe(200);
  });
  it('exports everything and deletes everything', async () => {
    const token = await person();
    await call(token, 'PATCH', `/v1/days/${today}`, { weightKg: 64.5 });
    const data = (await call(token, 'GET', '/v1/me/export')).json();
    expect(data.days).toHaveLength(1);
    expect(data.days[0].weightKg).toBe(64.5);
    expect((await call(token, 'DELETE', '/v1/me')).statusCode).toBe(204);
    expect((await call(token, 'GET', '/v1/me')).statusCode).toBe(401);
  });
  it('slows down guessing', async () => {
    const strict = await buildApp({ ...settings, AUTH_RATE_LIMIT: 2 }, db);
    const payload = { email: 'a@b.test', password: 'guess-guess' };
    const codes = [];
    for (let i = 0; i < 3; i++) {
      codes.push(
        (await strict.inject({ method: 'POST', url: '/v1/sessions', payload })).statusCode,
      );
    }
    expect(codes).toEqual([401, 401, 429]);
    await strict.close();
  });
});
