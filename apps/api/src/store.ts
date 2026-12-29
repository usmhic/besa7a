import {
  profileSchema,
  type Day,
  type DayPatch,
  type MealLog,
  type Notice,
  type Profile,
  type Signals,
  type Slot,
} from '@besa7a/core';
import type { Db } from './db';
import { hashToken, newToken } from './secrets';

/** `health` can add daily numbers and nothing else; `admin` opens the admin panel and nothing else. */
export type Scope = 'full' | 'health' | 'admin';

export interface Account {
  id: string;
  email: string | null;
  profile: Profile | null;
  admin: boolean;
  /** What the token in use may do. */
  scope: Scope;
}

interface DayRow {
  date: string;
  sleep_minutes: number | null;
  resting_hr: number | null;
  hrv_ms: number | null;
  steps: number | null;
  active_kcal: number | null;
  sport_minutes: number | null;
  weight_kg: number | null;
  feel: Day['feel'];
  workout: Day['workout'];
  meals: Day['meals'];
}

const toDay = (row: DayRow): Day => ({
  date: row.date,
  sleepMinutes: row.sleep_minutes,
  restingHr: row.resting_hr,
  hrvMs: row.hrv_ms,
  steps: row.steps,
  activeKcal: row.active_kcal,
  sportMinutes: row.sport_minutes,
  weightKg: row.weight_kg,
  feel: row.feel,
  workout: row.workout,
  meals: row.meals,
});

/** Every query of the app. Each one takes the account, so nobody can reach another's data. The admin panel has its own. */
export class Store {
  constructor(private readonly db: Db) {}

  async ping(): Promise<void> {
    await this.db.query('SELECT 1');
  }

  async createAccount(): Promise<string> {
    const { rows } = await this.db.query<{ id: string }>(
      'INSERT INTO accounts DEFAULT VALUES RETURNING id',
    );
    return this.createSession(rows[0]!.id);
  }

  async createSession(accountId: string, scope: Scope = 'full'): Promise<string> {
    const token = newToken();
    await this.db.query(
      'INSERT INTO sessions (token_hash, account_id, scope) VALUES ($1, $2, $3)',
      [hashToken(token), accountId, scope],
    );
    return token;
  }

  /** One key per person: a new one ends the old one. */
  async createHealthKey(accountId: string): Promise<string> {
    await this.db.query("DELETE FROM sessions WHERE account_id = $1 AND scope = 'health'", [
      accountId,
    ]);
    return this.createSession(accountId, 'health');
  }

  async deleteSession(token: string): Promise<void> {
    await this.db.query('DELETE FROM sessions WHERE token_hash = $1', [hashToken(token)]);
  }

  /** Sessions end after 180 days without use, and those of the admin panel after 12 hours. */
  async accountByToken(token: string): Promise<Account | null> {
    const hash = hashToken(token);
    const { rows } = await this.db.query<Account & { stale: boolean }>(
      `SELECT a.id, a.email, a.profile, a.admin, s.scope, s.used_on < current_date AS stale
         FROM sessions s JOIN accounts a ON a.id = s.account_id
        WHERE s.token_hash = $1 AND s.used_on > current_date - 180
          AND (s.scope <> 'admin' OR s.created_at > now() - interval '12 hours')`,
      [hash],
    );
    const found = rows[0];
    if (!found) return null;
    if (found.stale) {
      await this.db.query('UPDATE sessions SET used_on = current_date WHERE token_hash = $1', [
        hash,
      ]);
    }
    // Questions added after someone answered get their default.
    const profile = found.profile && profileSchema.parse(found.profile);
    const { id, email, admin, scope } = found;
    return { id, email, profile, admin, scope };
  }

  async loginByEmail(
    email: string,
  ): Promise<{ id: string; password_hash: string; admin: boolean } | null> {
    const { rows } = await this.db.query(
      'SELECT id, password_hash, admin FROM accounts WHERE email = $1',
      [email],
    );
    return rows[0] ?? null;
  }

  /** False when another account already has this email. */
  async setLogin(accountId: string, email: string, passwordHash: string): Promise<boolean> {
    try {
      await this.db.query('UPDATE accounts SET email = $2, password_hash = $3 WHERE id = $1', [
        accountId,
        email,
        passwordHash,
      ]);
      return true;
    } catch (error) {
      const UNIQUE_VIOLATION = '23505';
      if ((error as { code?: string }).code === UNIQUE_VIOLATION) return false;
      throw error;
    }
  }

  async setProfile(accountId: string, profile: Profile): Promise<void> {
    await this.db.query('UPDATE accounts SET profile = $2 WHERE id = $1', [accountId, profile]);
  }

  async deleteAccount(accountId: string): Promise<void> {
    await this.db.query('DELETE FROM accounts WHERE id = $1', [accountId]);
  }

  async days(accountId: string): Promise<Day[]> {
    const { rows } = await this.db.query<DayRow>(
      'SELECT * FROM days WHERE account_id = $1 ORDER BY date',
      [accountId],
    );
    return rows.map(toDay);
  }

  /** What the plan needs: recent days in full, and older ones only if there was training or sport. */
  async daysForPlan(accountId: string, date: string): Promise<Day[]> {
    const { rows } = await this.db.query<DayRow>(
      `SELECT * FROM days
        WHERE account_id = $1 AND date <= $2
          AND (date > $2::date - 90 OR workout IS NOT NULL OR sport_minutes IS NOT NULL)
        ORDER BY date`,
      [accountId, date],
    );
    return rows.map(toDay);
  }

  /** Dishes that an admin took out of every plan for now. */
  async dishesOff(): Promise<string[]> {
    const { rows } = await this.db.query<{ dish: string }>('SELECT dish FROM dishes_off');
    return rows.map(({ dish }) => dish);
  }

  /** The one message to show everybody, if there is one. */
  async notice(): Promise<Notice | null> {
    const { rows } = await this.db.query<Notice>(
      `SELECT id, texts FROM notices WHERE until IS NULL OR until >= current_date
        ORDER BY created_at DESC LIMIT 1`,
    );
    return rows[0] ?? null;
  }

  async lastHealthDate(accountId: string): Promise<string | null> {
    const { rows } = await this.db.query<{ date: string | null }>(
      'SELECT max(date) AS date FROM days WHERE account_id = $1 AND synced_at IS NOT NULL',
      [accountId],
    );
    return rows[0]?.date ?? null;
  }

  /** Changes only what the patch names. Meals are merged one by one, field by field. */
  async patchDay(accountId: string, date: string, patch: DayPatch): Promise<void> {
    const client = await this.db.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        'INSERT INTO days (account_id, date) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [accountId, date],
      );
      const { rows } = await client.query<
        Pick<DayRow, 'feel' | 'workout' | 'weight_kg' | 'sleep_minutes' | 'meals'>
      >(
        `SELECT feel, workout, weight_kg, sleep_minutes, meals FROM days
          WHERE account_id = $1 AND date = $2 FOR UPDATE`,
        [accountId, date],
      );
      const day = rows[0]!;
      const meals = { ...day.meals };
      for (const [slot, log] of Object.entries(patch.meals ?? {}) as [Slot, MealLog][]) {
        meals[slot] = { ...meals[slot], ...log };
      }
      await client.query(
        `UPDATE days SET feel = $3, workout = $4, weight_kg = $5, sleep_minutes = $6,
                meals = $7
          WHERE account_id = $1 AND date = $2`,
        [
          accountId,
          date,
          patch.feel === undefined ? day.feel : patch.feel,
          patch.workout === undefined ? day.workout : patch.workout,
          patch.weightKg ?? day.weight_kg,
          patch.sleepMinutes ?? day.sleep_minutes,
          meals,
        ],
      );
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  /** Newer totals win; a missing value never erases a known one. */
  async saveSignals(accountId: string, days: (Signals & { date: string })[]): Promise<void> {
    await this.db.query(
      `INSERT INTO days AS d (account_id, date, sleep_minutes, resting_hr, hrv_ms, steps,
                              active_kcal, sport_minutes, weight_kg, synced_at)
       SELECT $1, date, "sleepMinutes", "restingHr", "hrvMs", steps, "activeKcal",
              "sportMinutes", "weightKg", now()
         FROM jsonb_to_recordset($2::jsonb) AS x(date date, "sleepMinutes" integer,
              "restingHr" real, "hrvMs" real, steps integer, "activeKcal" real,
              "sportMinutes" integer, "weightKg" real)
       ON CONFLICT (account_id, date) DO UPDATE SET
         sleep_minutes = coalesce(excluded.sleep_minutes, d.sleep_minutes),
         resting_hr = coalesce(excluded.resting_hr, d.resting_hr),
         hrv_ms = coalesce(excluded.hrv_ms, d.hrv_ms),
         steps = coalesce(excluded.steps, d.steps),
         active_kcal = coalesce(excluded.active_kcal, d.active_kcal),
         sport_minutes = coalesce(excluded.sport_minutes, d.sport_minutes),
         weight_kg = coalesce(excluded.weight_kg, d.weight_kg),
         synced_at = now()`,
      [accountId, JSON.stringify(days)],
    );
  }
}
