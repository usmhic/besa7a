import { addDays, localDate, type Effort, type Profile } from '@besa7a/core';
import { randomBytes } from 'node:crypto';
import { loadConfig } from './config';
import { connect, migrate } from './db';
import { hashPassword } from './secrets';
import { seedCrowd } from './seed-crowd';
import { Store } from './store';

// A made-up person with five weeks of history to look around with, an admin, and a crowd for the admin's
// figures. Development only.
if (process.env.NODE_ENV === 'production') throw new Error('The demo seed is not for production.');

const EMAIL = 'demo@besa7a.test';
const ADMIN = 'admin@besa7a.test';
const password = process.env.SEED_DEMO_PASSWORD || randomBytes(9).toString('base64url');
const db = connect(loadConfig().DATABASE_URL);
await migrate(db);
const store = new Store(db);

const profile: Profile = {
  goal: 'lose',
  sex: 'female',
  birthYear: 1993,
  heightCm: 166,
  weightKg: 72,
  daysPerWeek: 3,
  place: 'gym',
  level: 'new',
  sports: ['swimming', 'padel'],
  avoid: [],
  conditions: [],
  sugarMedicine: false,
  fasting: false,
};

await db.query('DELETE FROM accounts WHERE email = $1', [EMAIL]);
const id = (await store.accountByToken(await store.createAccount()))!.id;
await store.setLogin(id, EMAIL, await hashPassword(password));
await store.setProfile(id, profile);

const today = localDate();
/** Same demo every time: a fixed wobble instead of random numbers. */
const wobble = (n: number, size: number) => Math.round(Math.sin(n * 2.4) * size);
await store.saveSignals(
  id,
  Array.from({ length: 31 }, (_, ago) => ({
    date: addDays(today, -ago),
    sleepMinutes: ago === 0 ? 345 : 440 + wobble(ago, 45),
    restingHr: 62 + wobble(ago, 2),
    hrvMs: 48 + wobble(ago, 5),
    steps: ago === 0 ? 3120 : 8200 + wobble(ago, 2600),
    sportMinutes: ago > 0 && ago % 7 === 4 ? 50 : null,
    activeKcal: ago === 0 ? 120 : 380 + wobble(ago, 110),
    weightKg: ago % 3 === 0 ? Math.round((71.2 + ago * 0.045) * 10) / 10 : null,
  })),
);
const efforts: Effort[] = ['right', 'easy', 'right', 'right', 'hard', 'right', 'easy'];
for (let ago = 34; ago > 0; ago--) {
  if ([0, 2, 5].includes(ago % 7)) {
    const effort = efforts[ago % efforts.length]!;
    await store.patchDay(id, addDays(today, -ago), { workout: { kind: 'strength', effort } });
  }
  if (ago <= 7) {
    const eaten = { eaten: true };
    await store.patchDay(id, addDays(today, -ago), {
      meals: { breakfast: eaten, lunch: eaten, ...(ago % 3 ? { dinner: eaten } : {}) },
    });
  }
}

await seedCrowd(db, today);
await db.query('DELETE FROM accounts WHERE email = $1', [ADMIN]);
await db.query('INSERT INTO accounts (email, password_hash, admin) VALUES ($1, $2, true)', [
  ADMIN,
  await hashPassword(password),
]);
await db.end();
console.log(`Demo account: ${EMAIL} / ${password}`);
console.log(`Demo admin, at /admin: ${ADMIN} / ${password}`);
