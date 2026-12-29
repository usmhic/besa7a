import type { onRequestAsyncHookHandler } from 'fastify';
import { createHash } from 'node:crypto';
import type { Db } from './db';
import { ApiError } from './errors';

const WINDOW_SECONDS = 60;

/**
 * Slows down guessing passwords. The count is in the database, so it holds however many copies of the
 * API are running. Addresses are only kept as a hash, and only while they count.
 */
export function guard(db: Db, max: number): onRequestAsyncHookHandler {
  return async (request, reply) => {
    const id = createHash('sha256').update(`${request.routeOptions.url} ${request.ip}`).digest();
    const { rows } = await db.query<{ hits: number }>(
      `INSERT INTO attempts AS a (id, hits, until)
       VALUES ($1, 1, now() + make_interval(secs => $2))
       ON CONFLICT (id) DO UPDATE SET
         hits = CASE WHEN a.until < now() THEN 1 ELSE a.hits + 1 END,
         until = CASE WHEN a.until < now() THEN excluded.until ELSE a.until END
       RETURNING hits`,
      [id, WINDOW_SECONDS],
    );
    if (rows[0]!.hits <= max) return;
    reply.header('Retry-After', WINDOW_SECONDS);
    throw new ApiError(429, 'too_many');
  };
}

/** Rows that no longer count, sessions nobody can use any more, and what admins did over a year ago. */
export async function sweep(db: Db): Promise<void> {
  await db.query('DELETE FROM attempts WHERE until < now()');
  await db.query(
    `DELETE FROM sessions WHERE used_on <= current_date - 180
        OR (scope = 'admin' AND created_at < now() - interval '12 hours')`,
  );
  await db.query("DELETE FROM admin_log WHERE at < now() - interval '1 year'");
}
