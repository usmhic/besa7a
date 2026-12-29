import {
  addDays,
  otherDish,
  planToday,
  type Day,
  type DayPatch,
  type Profile,
  type Today,
} from '@besa7a/core';
import { beforeEach, describe, expect, it } from 'vitest';
import { Partner, type Storage } from './partner';
import type { Api } from '@/api';
import { ApiError } from '@/api/error';

const DATE = '2026-03-20';
const profile: Profile = {
  goal: 'fit',
  sex: 'female',
  birthYear: 1990,
  heightCm: 168,
  weightKg: 65,
  daysPerWeek: 3,
  place: 'gym',
  level: 'new',
  sports: [],
  avoid: [],
  conditions: [],
  sugarMedicine: false,
  fasting: false,
};

/** A server small enough to break on purpose. */
class FakeServer {
  down = false;
  signedOut = false;
  refuse = false;
  sent: { date: string; patch: DayPatch }[] = [];
  private day: Day = { date: DATE, meals: {} };

  private answer<T>(value: () => T): Promise<T> {
    if (this.down) return Promise.reject(new ApiError(0, 'network'));
    if (this.signedOut) return Promise.reject(new ApiError(401, 'signed_out'));
    return Promise.resolve().then(value);
  }
  private plan = (): Today => planToday(profile, DATE, [this.day]);

  api = {
    createAccount: () => this.answer(() => ({ token: 'token' })),
    saveProfile: () => this.answer(() => profile),
    me: () => this.answer(() => ({ profile, email: null, lastHealthDate: null, notice: null })),
    today: () => this.answer(this.plan),
    signOut: () => this.answer(() => undefined),
    patchDay: (_token: string, date: string, patch: DayPatch) =>
      this.answer(() => {
        if (this.refuse) throw new ApiError(400, 'bad_date');
        this.sent.push({ date, patch });
        const { meals, ...rest } = patch;
        this.day = { ...this.day, ...rest, meals: { ...this.day.meals, ...meals } };
        return this.plan();
      }),
  } as unknown as Api;
}

function memory(): Storage & { values: Map<string, unknown> } {
  const values = new Map<string, unknown>();
  return {
    values,
    read: async <T>(key: string) => (values.get(key) as T) ?? null,
    write: async (key, value) => void (value == null ? values.delete(key) : values.set(key, value)),
    readToken: async () => (values.get('token') as string) ?? null,
    writeToken: async (token) => void (token ? values.set('token', token) : values.delete('token')),
  };
}

const health = {
  name: null,
  available: async () => false,
  connect: async () => false,
  read: async () => [],
};

let server: FakeServer;
let storage: ReturnType<typeof memory>;
let date: string;
const open = async () => {
  const partner = new Partner({ api: server.api, storage, health, date: () => date });
  await partner.open();
  return partner;
};
const lunch = (partner: Partner) => partner.get().today!.food.meals[1]!;

beforeEach(async () => {
  server = new FakeServer();
  storage = memory();
  date = DATE;
  await (await open()).start(profile);
});

describe('the app without a connection', () => {
  it('opens on the plan it already has', async () => {
    server.down = true;
    const partner = await open();
    expect(partner.get()).toMatchObject({ ready: true, offline: true, today: { date: DATE } });
  });

  it('does not show yesterday’s plan as today’s', async () => {
    server.down = true;
    date = addDays(DATE, 1);
    expect((await open()).get().today).toBeNull();
  });

  it('keeps every tap, even when closed, and sends them in order', async () => {
    const partner = await open();
    server.down = true;
    await partner.update({ meals: { lunch: { eaten: true } } });
    await partner.update({ feel: 'great' });
    expect(partner.get()).toMatchObject({ offline: true, today: { feel: 'great' } });
    expect(lunch(partner).eaten).toBe(true);

    server.down = false;
    const again = await open();
    expect(server.sent.map(({ patch }) => Object.keys(patch)[0])).toEqual(['meals', 'feel']);
    expect(lunch(again).eaten).toBe(true);
    expect(again.get().offline).toBe(false);
  });

  it('shows the right calories for another dish at once', async () => {
    const partner = await open();
    const dish = otherDish(lunch(partner));
    const serving = lunch(partner).options.find((option) => option.dish === dish)!;
    server.down = true;
    await partner.update({ meals: { lunch: { dish } } });
    expect(lunch(partner)).toMatchObject({ ...serving, eaten: false });
  });
});

describe('the app and its server', () => {
  it('lets go of a change the server refuses, and shows the truth', async () => {
    const partner = await open();
    server.refuse = true;
    await partner.update({ meals: { lunch: { eaten: true } } });
    expect(lunch(partner).eaten).toBe(false);
    expect(storage.values.get('pending')).toEqual([]);
  });

  it('ends on the last of several quick taps', async () => {
    const partner = await open();
    await Promise.all(
      [true, false, true].map((eaten) => partner.update({ meals: { lunch: { eaten } } })),
    );
    expect(server.sent).toHaveLength(3);
    expect(lunch(partner).eaten).toBe(true);
  });

  it('forgets everything when the session has ended', async () => {
    const partner = await open();
    server.signedOut = true;
    await partner.refresh();
    expect(partner.get()).toMatchObject({ token: null, me: null, today: null });
    expect([...storage.values.keys()]).toEqual([]);
  });
});
