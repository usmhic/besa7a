import type { AdminDish, AdminNotice, LogEntry, Overview, Page, Person } from '@besa7a/core/admin';
import type { FastifyInstance, InjectOptions } from 'fastify';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app';
import { connect, migrate, type Db } from '../src/db';
import { sweep } from '../src/limits';
import { hashPassword, hashToken } from '../src/secrets';

/** A corner of the database for this file alone: the figures are about everyone in it. */
const SCHEMA = `admin_test_${randomUUID().slice(0, 8)}`;
const url = new URL(process.env.DATABASE_URL ?? 'postgresql://besa7a@localhost:5432/besa7a');
url.searchParams.set('options', `-c search_path=${SCHEMA}`);
const today = new Date().toISOString().slice(0, 10);
const PASSWORD = 'ci-only-not-a-secret';
const email = (name: string) => `${name}@admin.test`;
const profile = {
  goal: 'fit',
  sex: 'female',
  birthYear: 1990,
  heightCm: 168,
  weightKg: 65,
  daysPerWeek: 3,
  place: 'home',
  level: 'new',
};

let db: Db;
let app: FastifyInstance;
let token: string;
let hash: string;

const call = (key: string, method: InjectOptions['method'], path: string, payload?: object) =>
  app.inject({ method, url: `/v1${path}`, payload, headers: { authorization: `Bearer ${key}` } });
const read = async <T>(path: string): Promise<T> =>
  (await call(token, 'GET', `/admin${path}`)).json();
const signIn = (name: string, path = '/admin/sessions') =>
  app.inject({
    method: 'POST',
    url: `/v1${path}`,
    payload: { email: email(name), password: PASSWORD },
  });
async function account(name: string, admin = false): Promise<string> {
  const { rows } = await db.query<{ id: string }>(
    `INSERT INTO accounts (email, password_hash, profile, admin) VALUES ($1, $2, $3, $4) RETURNING id`,
    [email(name), hash, admin ? null : profile, admin],
  );
  return rows[0]!.id;
}
const find = async (name: string): Promise<Person | undefined> =>
  (await read<Page<Person>>(`/people?search=${encodeURIComponent(email(name))}`)).rows[0];
const lastAction = async (): Promise<Partial<LogEntry>> => {
  const { rows } = await read<{ rows: LogEntry[] }>('/log');
  const { admin, action, detail } = rows[0]!;
  return { admin, action, detail };
};

beforeAll(async () => {
  db = connect(url.href);
  await db.query(`CREATE SCHEMA ${SCHEMA}`);
  await migrate(db);
  hash = await hashPassword(PASSWORD);
  app = await buildApp(
    { WEB_DIR: '', CORS_ORIGINS: '', AUTH_RATE_LIMIT: 1000, RATE_LIMIT: 1000, TRUST_PROXY: false },
    db,
  );
  await account('boss', true);
});
beforeEach(async () => {
  token = (await signIn('boss')).json().token;
});
afterAll(async () => {
  await app.close();
  await db.query(`DROP SCHEMA ${SCHEMA} CASCADE`);
  await db.end();
});

describe('the door of the admin panel', () => {
  it('opens for admins only, with a session that opens nothing else', async () => {
    await account('visitor');
    expect((await signIn('visitor')).json()).toEqual({ error: 'not_admin' });
    expect((await signIn('nobody')).json()).toEqual({ error: 'credentials' });
    expect(await read('/me')).toEqual({ email: email('boss') });
    expect((await call(token, 'GET', '/me')).statusCode).toBe(401);
    expect((await call(token, 'GET', '/me/export')).statusCode).toBe(401);
    // Nor does the app's own session, which may stay on a phone for months, open the panel.
    const phone = (await signIn('boss', '/sessions')).json().token;
    expect((await call(phone, 'GET', '/me')).statusCode).toBe(200);
    expect((await call(phone, 'GET', '/admin/people')).statusCode).toBe(401);
    expect((await call('', 'GET', '/admin/people')).statusCode).toBe(401);
  });
  it('closes after half a day, on signing out, and for someone who is no longer an admin', async () => {
    const age =
      "UPDATE sessions SET created_at = now() - interval '13 hours' WHERE token_hash = $1";
    await db.query(age, [hashToken(token)]);
    expect((await call(token, 'GET', '/admin/me')).statusCode).toBe(401);
    await sweep(db);
    const { rowCount } = await db.query('SELECT 1 FROM sessions WHERE token_hash = $1', [
      hashToken(token),
    ]);
    expect(rowCount).toBe(0);

    token = (await signIn('boss')).json().token;
    expect((await call(token, 'DELETE', '/admin/sessions/current')).statusCode).toBe(204);
    expect((await call(token, 'GET', '/admin/me')).statusCode).toBe(401);

    token = (await signIn('boss')).json().token;
    const id = await account('second', true);
    const second = (await signIn('second')).json().token;
    expect((await call(second, 'GET', '/admin/me')).statusCode).toBe(200);
    await call(token, 'PUT', `/admin/people/${id}/admin`, { admin: false });
    expect((await call(second, 'GET', '/admin/me')).statusCode).toBe(401);
  });
});

describe('people', () => {
  it('are found by email, without anything about their health', async () => {
    const id = await account('amina');
    expect(await find('amina')).toEqual({
      id,
      email: email('amina'),
      admin: false,
      joined: today,
      lastOpened: null,
    });
    const admins = await read<Page<Person>>(`/people?show=admins`);
    expect(admins.rows.map((row) => row.email)).toContain(email('boss'));
    expect(admins.rows.map((row) => row.email)).not.toContain(email('amina'));
    const nameless = await read<Page<Person>>(`/people?show=withoutEmail`);
    expect(nameless).toEqual({ total: 0, rows: [] });
  });
  it('can become admins and stop being one', async () => {
    const id = await account('helper');
    await call(token, 'PUT', `/admin/people/${id}/admin`, { admin: true });
    expect((await find('helper'))?.admin).toBe(true);
    expect(await lastAction()).toEqual({
      admin: email('boss'),
      action: 'madeAdmin',
      detail: email('helper'),
    });
    await call(token, 'PUT', `/admin/people/${id}/admin`, { admin: false });
    expect((await find('helper'))?.admin).toBe(false);
  });
  it('are signed out everywhere after losing a phone, unless they could not come back', async () => {
    const id = await account('sofia');
    const phone = (await signIn('sofia', '/sessions')).json().token;
    expect((await call(token, 'DELETE', `/admin/people/${id}/sessions`)).statusCode).toBe(204);
    expect((await call(phone, 'GET', '/me')).statusCode).toBe(401);
    expect(await lastAction()).toMatchObject({ action: 'signedOutPerson', detail: null });

    const guest = (await app.inject({ method: 'POST', url: '/v1/accounts' })).json().token;
    const { rows } = await db.query('SELECT account_id AS id FROM sessions WHERE token_hash = $1', [
      hashToken(guest),
    ]);
    const reply = await call(token, 'DELETE', `/admin/people/${rows[0].id}/sessions`);
    expect(reply.statusCode).toBe(404);
    expect((await call(guest, 'DELETE', '/me')).statusCode).toBe(204);
  });
  it('are deleted with everything, and the log does not say who', async () => {
    const id = await account('karim');
    const phone = (await signIn('karim', '/sessions')).json().token;
    await call(phone, 'PATCH', `/days/${today}`, { feel: 'ok' });
    expect((await call(token, 'DELETE', `/admin/people/${id}`)).statusCode).toBe(204);
    expect(await find('karim')).toBeUndefined();
    const left = await db.query('SELECT 1 FROM days WHERE account_id = $1', [id]);
    expect(left.rowCount).toBe(0);
    expect(await lastAction()).toMatchObject({ action: 'deletedPerson', detail: null });
    expect((await call(token, 'DELETE', `/admin/people/${id}`)).statusCode).toBe(404);
  });
  it('cannot lock themselves out', async () => {
    const { id } = (await find('boss'))!;
    for (const [method, path, body] of [
      ['PUT', '/admin', { admin: false }],
      ['DELETE', '/sessions', undefined],
      ['DELETE', '', undefined],
    ] as const) {
      const reply = await call(token, method, `/admin/people/${id}${path}`, body);
      expect(reply.json()).toEqual({ error: 'yourself' });
    }
  });
});

describe('figures', () => {
  it('count everyone, and hide what fewer than five people did or said', async () => {
    await db.query('DELETE FROM accounts WHERE NOT admin');
    for (let n = 0; n < 6; n++) {
      const { rows } = await db.query('INSERT INTO accounts (profile) VALUES ($1) RETURNING id', [
        { ...profile, goal: n === 0 ? 'lose' : 'fit', sports: ['padel'] },
      ]);
      await db.query(
        `INSERT INTO days (account_id, date, workout, meals) VALUES ($1, current_date, $2, $3)`,
        [
          rows[0].id,
          { kind: 'strength', effort: n < 2 ? 'hard' : 'right' },
          { lunch: { eaten: true, dish: n < 5 ? 'loubia' : 'chickenTagine' } },
        ],
      );
    }
    const figures = await read<Overview>('/overview');
    expect(figures).toMatchObject({ people: 6, joined: 6, withEmail: 0, withHealthApp: 0 });
    expect(figures.days).toHaveLength(30);
    expect(figures.days.at(-1)).toEqual({ date: today, joined: 6, active: 6 });
    expect(figures.goals).toEqual({ lose: null, fit: 5, muscle: 0 });
    expect(figures.sports).toMatchObject({ padel: 6, football: 0 });
    expect(figures.efforts).toEqual({ easy: 0, right: null, hard: null });
    const dishes = await read<AdminDish[]>('/dishes');
    const people = (id: string) => dishes.find((dish) => dish.id === id)?.people;
    expect([people('loubia'), people('chickenTagine'), people('bissara')]).toEqual([5, null, 0]);
  });
});

describe('messages', () => {
  it('reach everyone in the app until their last day', async () => {
    await account('reader');
    const phone = (await signIn('reader', '/sessions')).json().token;
    const shown = async () => (await call(phone, 'GET', '/me')).json().notice;
    const texts = { en: 'Hello', fr: '  ', ar: 'مرحبا' };
    await call(token, 'POST', '/admin/notices', { texts, until: null });
    const [first] = await read<AdminNotice[]>('/notices');
    expect(first).toMatchObject({
      texts: { en: texts.en, ar: texts.ar },
      until: null,
      shown: true,
    });
    expect(await shown()).toEqual({ id: first!.id, texts: { en: texts.en, ar: texts.ar } });

    const path = `/admin/notices/${first!.id}`;
    await call(token, 'PUT', path, { texts: { en: 'Bye' }, until: '2026-01-01' });
    expect((await shown())?.id).not.toBe(first!.id);
    expect((await read<AdminNotice[]>('/notices'))[0]!.shown).toBe(false);
    expect(await lastAction()).toMatchObject({ action: 'changedNotice', detail: 'Bye' });

    expect((await call(token, 'DELETE', path)).statusCode).toBe(204);
    expect((await call(token, 'DELETE', path)).statusCode).toBe(404);
  });
  it('need at least one language', async () => {
    for (const texts of [{}, { en: ' ' }, { en: 'x'.repeat(241) }]) {
      const reply = await call(token, 'POST', '/admin/notices', { texts, until: null });
      expect(reply.statusCode).toBe(400);
    }
  });
});

describe('dishes', () => {
  it('leave every plan and come back, but never the last one that suits someone', async () => {
    await account('eater');
    const phone = (await signIn('eater', '/sessions')).json().token;
    const lunches = async (): Promise<string[]> => {
      const { food } = (await call(phone, 'GET', `/today?date=${today}`)).json();
      return food.meals[1].options.map((option: { dish: string }) => option.dish);
    };
    const set = (id: string, off: boolean) => call(token, 'PUT', `/admin/dishes/${id}`, { off });
    expect((await set('loubia', true)).statusCode).toBe(204);
    expect(await lunches()).not.toContain('loubia');
    expect(await lastAction()).toMatchObject({ action: 'dishOff', detail: 'loubia' });
    const dishes = await read<AdminDish[]>('/dishes');
    expect(dishes.find(({ id }) => id === 'loubia')?.off).toBe(true);

    const refused = await set('lentilsCarrots', true);
    expect([refused.statusCode, refused.json()]).toEqual([409, { error: 'last_dish' }]);
    await set('loubia', false);
    expect(await lunches()).toContain('loubia');
    expect((await set('pizza', true)).statusCode).toBe(404);
  });
});
