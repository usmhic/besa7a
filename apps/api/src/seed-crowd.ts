import { addDays, dishesFor, GOALS, SPORTS, type Effort, type Profile } from '@besa7a/core';
import type { Db } from './db';

const SIZE = 48;
const DOMAIN = '@demo.besa7a.test';
/** Easy to recognise, so that seeding again replaces them, and nobody else. */
const PREFIX = 'de300000-0000-4000-8000-';
const idOf = (n: number): string => PREFIX + String(n).padStart(12, '0');

const NAMES = ['amal', 'badr', 'chaima', 'driss', 'fatine', 'hamza', 'ilham', 'jad'];
const EFFORTS: Effort[] = ['right', 'easy', 'right', 'hard', 'right', 'right', 'easy'];

/** Made-up people, so that the admin panel has something to add up. The same ones every time. */
export async function seedCrowd(db: Db, today: string): Promise<void> {
  await db.query('DELETE FROM accounts WHERE id::text LIKE $1', [`${PREFIX}%`]);
  const lunches = dishesFor('lunch', []);
  for (let n = 1; n <= SIZE; n++) {
    const id = idOf(n);
    /** From today to seven weeks ago, more of them lately. */
    const ago = Math.floor((n * n) / 47);
    const profile: Profile = {
      goal: GOALS[(n * 5) % 7 < 3 ? 0 : (n * 5) % 7 < 5 ? 2 : 1],
      sex: 'other',
      birthYear: 1975 + (n % 30),
      heightCm: 160 + (n % 25),
      weightKg: 60 + (n % 30),
      daysPerWeek: 2 + (n % 4),
      place: n % 3 === 0 ? 'home' : 'gym',
      level: n % 5 < 3 ? 'new' : 'regular',
      sports: SPORTS.filter((_, index) => (n * (index + 3) + index) % 11 < 6 - index / 2),
      avoid: [],
      conditions: [],
      sugarMedicine: false,
      fasting: false,
    };
    const email = n % 3 === 1 ? null : `${NAMES[n % NAMES.length]}.${n}${DOMAIN}`;
    // Not a password: nobody can sign in with it.
    const login = email ? 'none' : null;
    await db.query(
      `INSERT INTO accounts (id, email, password_hash, profile, created_at)
       VALUES ($1, $2, $3, $4, now() - make_interval(days => $5))`,
      [id, email, login, profile, ago],
    );
    // Some have not come back for a while.
    const away = n % 4 === 2 ? 9 : 0;
    const active = Array.from({ length: Math.min(ago, 29) + 1 }, (_, day) => day).filter(
      (day) => day >= away && (n * 7 + day * 5) % 6 < 2 + (n % 3),
    );
    await db.query(
      `INSERT INTO sessions (token_hash, account_id, used_on)
       VALUES (sha256($1), $2, $3::date)`,
      [Buffer.from(`crowd ${n}`), id, addDays(today, -(active[0] ?? ago))],
    );
    for (const day of active) {
      const trained = day % 3 === n % 3;
      const workout = trained ? { kind: 'strength', effort: EFFORTS[(n + day) % 7] } : null;
      const lunch = { eaten: true, dish: lunches[(n + day) % lunches.length]!.id };
      await db.query(
        `INSERT INTO days (account_id, date, workout, meals, synced_at)
         VALUES ($1, $2, $3, $4, CASE WHEN $5 THEN now() END)`,
        [id, addDays(today, -day), workout, { lunch }, n % 4 === 0],
      );
    }
  }
}
