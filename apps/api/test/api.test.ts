import { addDays, otherDish, type Profile, type Today } from '@besa7a/core';
import type { FastifyInstance, InjectOptions } from 'fastify';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app';
import { connect, migrate, type Db } from '../src/db';
import { sweep } from '../src/limits';
import { hashToken } from '../src/secrets';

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
  conditions: [],
  sugarMedicine: false,
  fasting: false,
};
const settings = {
  WEB_DIR: '',
  CORS_ORIGINS: '',
  AUTH_RATE_LIMIT: 1000,
  RATE_LIMIT: 1000,
  TRUST_PROXY: false,
};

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
    await patch({ meals: { lunch: { dish: otherDish(lunch) } } });
    await patch({ meals: { lunch: { eaten: true }, dinner: { eaten: true } } });
    const reply = await patch({ workout: { kind: 'strength', effort: 'right' }, feel: 'great' });
    const after: Today = reply.json();
    expect(after.food.meals[1]).toMatchObject({ dish: otherDish(lunch), eaten: true });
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
  it('slows down guessing, however many copies of the API are running', async () => {
    const strict = { ...settings, AUTH_RATE_LIMIT: 2 };
    const copies = [await buildApp(strict, db), await buildApp(strict, db)];
    // An address of its own: the count is in the database, with everyone else's.
    const remoteAddress = `10.${randomUUID()
      .match(/[0-9a-f]{2}/g)!
      .slice(0, 3)
      .map((hex) => parseInt(hex, 16))
      .join('.')}`;
    const guess = async (turn: number) =>
      (
        await copies[turn % 2]!.inject({
          method: 'POST',
          url: '/v1/sessions',
          remoteAddress,
          payload: { email: 'a@b.test', password: 'guess-guess' },
        })
      ).statusCode;
    expect([await guess(0), await guess(1), await guess(2)]).toEqual([401, 401, 429]);
    await db.query("UPDATE attempts SET until = now() - interval '1 second'");
    expect(await guess(3)).toBe(401);
    await Promise.all(copies.map((copy) => copy.close()));
  });

  it('counts requests per person, not per address: phones share those', async () => {
    const small = await buildApp({ ...settings, RATE_LIMIT: 2 }, db);
    const [one, two] = [await person(), await person()];
    const me = async (token: string) =>
      (await small.inject({ url: '/v1/me', headers: { authorization: `Bearer ${token}` } }))
        .statusCode;
    expect([await me(one), await me(one), await me(one)]).toEqual([200, 200, 429]);
    expect(await me(two)).toBe(200);
    await small.close();
  });

  it('still plans for someone who answered before health conditions were asked', async () => {
    const token = await person();
    const { conditions: _, sugarMedicine: __, ...old } = profile;
    await db.query(
      `UPDATE accounts SET profile = $1
        WHERE id = (SELECT account_id FROM sessions ORDER BY created_at DESC LIMIT 1)`,
      [old],
    );
    const headers = { authorization: `Bearer ${token}` };
    expect((await app.inject({ url: '/v1/me', headers })).json().profile.conditions).toEqual([]);
    const plan = await app.inject({ url: `/v1/today?date=${today}`, headers });
    expect(plan.statusCode).toBe(200);
    expect(plan.json().care).toBeNull();
  });

  it('cleans up what no longer counts, and nothing else', async () => {
    const token = await person();
    const old = await person();
    const { rows } = await db.query(
      `UPDATE sessions SET used_on = current_date - 180 WHERE token_hash = $1 RETURNING account_id`,
      [hashToken(old)],
    );
    expect(rows).toHaveLength(1);
    await sweep(db);
    expect((await call(old, 'GET', '/v1/me')).statusCode).toBe(401);
    expect((await call(token, 'GET', '/v1/me')).statusCode).toBe(200);
    await db.query('DELETE FROM accounts WHERE id = $1', [rows[0].account_id]);
  });
});
