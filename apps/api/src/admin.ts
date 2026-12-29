import { loginSchema } from '@besa7a/core';
import { randomBytes } from 'node:crypto';
import { loadConfig } from './config';
import { connect, migrate } from './db';
import { hashPassword } from './secrets';

// Makes someone an admin: `admin you@example.com`. It creates the account when there is none, and
// `--new-password` gives a new one to an admin who forgot theirs. After the first, use the panel.
const [address, option] = process.argv.slice(2);
const email = loginSchema.shape.email.safeParse(address);
if (!email.success || (option && option !== '--new-password')) {
  console.error('Usage: admin <email> [--new-password]');
  process.exit(1);
}

const db = connect(loadConfig().DATABASE_URL, 1);
await migrate(db);
const password = randomBytes(12).toString('base64url');
const hash = await hashPassword(password);
const { rows } = await db.query<{ created: boolean }>(
  `INSERT INTO accounts AS a (email, password_hash, admin) VALUES ($1, $2, true)
   ON CONFLICT (email) DO UPDATE
      SET admin = true, password_hash = CASE WHEN $3 THEN $2 ELSE a.password_hash END
   RETURNING xmax = 0 AS created`,
  [email.data, hash, option !== undefined],
);
// Whoever knew the old password is out.
if (option) {
  await db.query(
    'DELETE FROM sessions USING accounts WHERE account_id = accounts.id AND accounts.email = $1',
    [email.data],
  );
}
await db.end();
console.log(`${email.data} is an admin. The panel is at /admin.`);
if (rows[0]!.created || option) console.log(`Password, shown once: ${password}`);
else {
  console.log(
    'This account already existed, and keeps its password. If it is not yours, take it over:',
  );
  console.log(`admin ${email.data} --new-password`);
}
