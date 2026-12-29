import { DISHES, EFFORTS, GOALS, leavesEnough, LEVELS, PLACES, SPORTS } from '@besa7a/core';
import {
  hideFew,
  PAGE_SIZE,
  type Action,
  type AdminDish,
  type AdminNotice,
  type DayCount,
  type Hidden,
  type LogEntry,
  type NoticeInput,
  type Overview,
  type Page,
  type PeopleFilter,
  type Person,
} from '@besa7a/core/admin';
import type { PoolClient } from 'pg';
import type { Db } from './db';

/** Who is doing it. */
export interface Admin {
  id: string;
  email: string;
}

const LOG_PAGE = 50;

/** The answers and ticks behind a day count as using the app. What a watch sends by itself does not. */
const TICKED = `(workout IS NOT NULL OR feel IS NOT NULL OR meals <> '{}')`;

const PEOPLE: Record<PeopleFilter, string> = {
  all: 'true',
  withEmail: 'email IS NOT NULL',
  withoutEmail: 'email IS NULL',
  admins: 'admin',
};

/**
 * Every query of the admin panel. It takes totals out of plans and days, and never the rows of one person:
 * an admin sees that someone is there, not what they weigh, eat or feel.
 */
export class AdminStore {
  constructor(private readonly db: Db) {}

  async overview(): Promise<Overview> {
    const [totals, days, efforts, answers] = await Promise.all([
      this.totals(),
      this.days(),
      this.efforts(),
      this.answers(),
    ]);
    return { ...totals, days, efforts, ...answers };
  }

  private async totals(): Promise<
    Pick<Overview, 'people' | 'joined' | 'activeWeek' | 'withEmail' | 'withHealthApp'>
  > {
    const { rows } = await this.db.query(
      `SELECT count(*)::int AS people,
              count(*) FILTER (WHERE created_at >= current_date - 29)::int AS joined,
              count(email)::int AS "withEmail",
              (SELECT count(DISTINCT account_id)::int FROM sessions
                WHERE scope = 'full' AND used_on > current_date - 7) AS "activeWeek",
              (SELECT count(DISTINCT account_id)::int FROM days
                WHERE date > current_date - 7 AND synced_at IS NOT NULL) AS "withHealthApp"
         FROM accounts WHERE profile IS NOT NULL`,
    );
    return rows[0];
  }

  private async days(): Promise<DayCount[]> {
    const { rows } = await this.db.query<DayCount>(
      `SELECT day::date AS date,
              (SELECT count(*)::int FROM accounts
                WHERE created_at >= day AND created_at < day + interval '1 day'
                  AND profile IS NOT NULL) AS joined,
              (SELECT count(*)::int FROM days WHERE date = day::date AND ${TICKED}) AS active
         FROM generate_series(current_date - 29, current_date, interval '1 day') AS day
        ORDER BY day`,
    );
    return rows;
  }

  private async efforts(): Promise<Overview['efforts']> {
    const { rows } = await this.db.query<{ value: string; times: number; people: number }>(
      `SELECT workout->>'effort' AS value, count(*)::int AS times,
              count(DISTINCT account_id)::int AS people
         FROM days WHERE date > current_date - 30 AND workout IS NOT NULL GROUP BY 1`,
    );
    return groups(
      EFFORTS,
      rows.map(({ value, times, people }) => ({ value, people, count: times })),
    );
  }

  /** What people want from Besa7a. Health conditions, bodies and food are left out on purpose. */
  private async answers(): Promise<Pick<Overview, 'goals' | 'places' | 'levels' | 'sports'>> {
    const { rows } = await this.db.query<{ question: string; value: string; people: number }>(
      `SELECT question, value, count(*)::int AS people
         FROM accounts,
              LATERAL (VALUES ('goal', profile->>'goal'), ('place', profile->>'place'),
                              ('level', profile->>'level')
                       UNION ALL
                       SELECT 'sport', sport
                         FROM jsonb_array_elements_text(coalesce(profile->'sports', '[]')) AS sport
                      ) AS answer (question, value)
        WHERE profile IS NOT NULL GROUP BY 1, 2`,
    );
    const to = (question: string) => rows.filter((row) => row.question === question);
    return {
      goals: groups(GOALS, to('goal')),
      places: groups(PLACES, to('place')),
      levels: groups(LEVELS, to('level')),
      sports: groups(SPORTS, to('sport')),
    };
  }

  async people(search: string, show: PeopleFilter, page: number): Promise<Page<Person>> {
    const where = `(profile IS NOT NULL OR admin) AND ${PEOPLE[show]}
                   AND ($1 = '' OR position($1 IN email) > 0)`;
    const [count, { rows }] = await Promise.all([
      this.db.query<{ total: number }>(
        `SELECT count(*)::int AS total FROM accounts WHERE ${where}`,
        [search],
      ),
      this.db.query<Person>(
        `SELECT id, email, admin, created_at::date AS joined,
                (SELECT max(used_on) FROM sessions
                  WHERE account_id = accounts.id AND scope <> 'health') AS "lastOpened"
           FROM accounts WHERE ${where}
          ORDER BY created_at DESC, id LIMIT ${PAGE_SIZE} OFFSET $2`,
        [search, (page - 1) * PAGE_SIZE],
      ),
    ]);
    return { total: count.rows[0]!.total, rows };
  }

  /** False when there is nobody, or nobody who could sign in. */
  setAdmin(by: Admin, id: string, admin: boolean): Promise<boolean> {
    return this.change(by, admin ? 'madeAdmin' : 'removedAdmin', async (client) => {
      const { rows } = await client.query<{ email: string }>(
        'UPDATE accounts SET admin = $2 WHERE id = $1 AND email IS NOT NULL RETURNING email',
        [id, admin],
      );
      if (!admin) {
        await client.query("DELETE FROM sessions WHERE account_id = $1 AND scope = 'admin'", [id]);
      }
      return rows[0] ? rows[0].email : false;
    });
  }

  /**
   * For a lost phone. Without an email nobody could ever get back in, so then it does nothing.
   * The log does not say who: that is between the person and the admin who helped.
   */
  signOutPerson(by: Admin, id: string): Promise<boolean> {
    return this.change(by, 'signedOutPerson', async (client) => {
      const { rowCount } = await client.query(
        'SELECT 1 FROM accounts WHERE id = $1 AND email IS NOT NULL',
        [id],
      );
      if (!rowCount) return false;
      await client.query('DELETE FROM sessions WHERE account_id = $1', [id]);
      return null;
    });
  }

  /** Everything they own goes too. Nor does the log keep who it was, unless it was an admin. */
  deletePerson(by: Admin, id: string): Promise<boolean> {
    return this.change(by, 'deletedPerson', async (client) => {
      const { rows } = await client.query<{ admin: string | null }>(
        'DELETE FROM accounts WHERE id = $1 RETURNING CASE WHEN admin THEN email END AS admin',
        [id],
      );
      return rows[0] ? rows[0].admin : false;
    });
  }

  async notices(): Promise<AdminNotice[]> {
    const { rows } = await this.db.query<Omit<AdminNotice, 'shown'> & { ended: boolean }>(
      `SELECT id, texts, until, created_at::date AS created, coalesce(until < current_date, false) AS ended
         FROM notices ORDER BY created_at DESC LIMIT 50`,
    );
    const newest = rows.find((row) => !row.ended);
    return rows.map(({ ended: _, ...row }) => ({ ...row, shown: row.id === newest?.id }));
  }

  addNotice(by: Admin, { texts, until }: NoticeInput): Promise<boolean> {
    return this.change(by, 'addedNotice', async (client) => {
      await client.query('INSERT INTO notices (texts, until) VALUES ($1, $2)', [texts, until]);
      return beginning(texts);
    });
  }

  changeNotice(by: Admin, id: string, { texts, until }: NoticeInput): Promise<boolean> {
    return this.change(by, 'changedNotice', async (client) => {
      const { rowCount } = await client.query(
        'UPDATE notices SET texts = $2, until = $3 WHERE id = $1',
        [id, texts, until],
      );
      return rowCount ? beginning(texts) : false;
    });
  }

  deleteNotice(by: Admin, id: string): Promise<boolean> {
    return this.change(by, 'removedNotice', async (client) => {
      const { rows } = await client.query<Pick<NoticeInput, 'texts'>>(
        'DELETE FROM notices WHERE id = $1 RETURNING texts',
        [id],
      );
      return rows[0] ? beginning(rows[0].texts) : false;
    });
  }

  async dishes(): Promise<AdminDish[]> {
    const [off, eaten] = await Promise.all([
      this.db.query<{ dish: string }>('SELECT dish FROM dishes_off'),
      this.db.query<{ dish: string; people: number }>(
        `SELECT meal.value->>'dish' AS dish, count(DISTINCT account_id)::int AS people
           FROM days, jsonb_each(meals) AS meal
          WHERE date > current_date - 30 AND meal.value ? 'dish' GROUP BY 1`,
      ),
    ]);
    const isOff = new Set(off.rows.map(({ dish }) => dish));
    const people = new Map(eaten.rows.map((row) => [row.dish, row.people]));
    return DISHES.map(({ id }) => ({
      id,
      off: isOff.has(id),
      people: hideFew(people.get(id) ?? 0),
    }));
  }

  /** `last` when it is the only dish left for someone who avoids a lot. */
  async setDish(by: Admin, dish: string, off: boolean): Promise<'done' | 'last'> {
    const done = await this.change(by, off ? 'dishOff' : 'dishOn', async (client) => {
      if (!off) {
        await client.query('DELETE FROM dishes_off WHERE dish = $1', [dish]);
        return dish;
      }
      // One at a time, or two admins could each take one of the last two.
      await client.query('LOCK TABLE dishes_off IN SHARE ROW EXCLUSIVE MODE');
      const { rows } = await client.query<{ dish: string }>('SELECT dish FROM dishes_off');
      if (!leavesEnough([...rows.map((row) => row.dish), dish])) return false;
      await client.query('INSERT INTO dishes_off (dish) VALUES ($1) ON CONFLICT DO NOTHING', [
        dish,
      ]);
      return dish;
    });
    return done ? 'done' : 'last';
  }

  /** Newest first. `before` is the last line someone has already seen. */
  async log(before: string | null): Promise<{ rows: LogEntry[]; more: boolean }> {
    const { rows } = await this.db.query<LogEntry>(
      `SELECT id, at, admin, action, detail FROM admin_log
        WHERE $1::bigint IS NULL OR id < $1 ORDER BY id DESC LIMIT ${LOG_PAGE + 1}`,
      [before],
    );
    return { rows: rows.slice(0, LOG_PAGE), more: rows.length > LOG_PAGE };
  }

  async signedIn(by: Admin): Promise<void> {
    await this.change(by, 'signedIn', async () => null);
  }

  /**
   * A change and its line in the log happen together or not at all. `run` answers with the detail to
   * write down, or false when there was nothing to change.
   */
  private async change(
    by: Admin,
    action: Action,
    run: (client: PoolClient) => Promise<string | null | false>,
  ): Promise<boolean> {
    const client = await this.db.connect();
    try {
      await client.query('BEGIN');
      const detail = await run(client);
      if (detail !== false) {
        await client.query('INSERT INTO admin_log (admin, action, detail) VALUES ($1, $2, $3)', [
          by.email,
          action,
          detail,
        ]);
      }
      await client.query('COMMIT');
      return detail !== false;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}

/** One number per possible answer, none of them for fewer than five people. */
const groups = <T extends string>(
  values: readonly T[],
  rows: { value: string; people: number; count?: number }[],
): Record<T, Hidden> =>
  Object.fromEntries(
    values.map((value) => {
      const row = rows.find((candidate) => candidate.value === value);
      return [value, row ? hideFew(row.people, row.count) : 0];
    }),
  ) as Record<T, Hidden>;

const beginning = (texts: NoticeInput['texts']): string => Object.values(texts)[0]!.slice(0, 80);
