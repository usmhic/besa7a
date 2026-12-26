import { readdir, readFile } from 'node:fs/promises';
import pg from 'pg';

// Keep calendar days as text. As a Date they would move with the server's time zone.
pg.types.setTypeParser(pg.types.builtins.DATE, (value) => value);

export type Db = pg.Pool;
export function connect(url: string, size = 10): Db {
  const db = new pg.Pool({
    connectionString: url,
    max: size,
    // Better a clear error than a phone that waits.
    connectionTimeoutMillis: 5000,
    statement_timeout: 10_000,
  });
  // An idle connection that the database closed. The pool opens a new one when needed.
  db.on('error', (error) => console.error('Database connection lost:', error.message));
  return db;
}

const FOLDER = new URL('../migrations/', import.meta.url);

/** Applies new files from `migrations/` in order. Safe when several servers start together. */
export async function migrate(db: Db): Promise<void> {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(727)');
    await client.query('CREATE TABLE IF NOT EXISTS migrations (name text PRIMARY KEY)');
    const { rows } = await client.query<{ name: string }>('SELECT name FROM migrations');
    const applied = new Set(rows.map((row) => row.name));
    for (const name of (await readdir(FOLDER)).filter((file) => file.endsWith('.sql')).sort()) {
      if (applied.has(name)) continue;
      await client.query(await readFile(new URL(name, FOLDER), 'utf8'));
      await client.query('INSERT INTO migrations (name) VALUES ($1)', [name]);
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
