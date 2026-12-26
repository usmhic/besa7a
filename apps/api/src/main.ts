import { buildApp } from './app';
import { loadConfig } from './config';
import { connect, migrate } from './db';
import { sweep } from './limits';

const HOUR = 3_600_000;

const config = loadConfig();
const db = connect(config.DATABASE_URL, config.DATABASE_POOL);
await migrate(db);
const app = await buildApp(config, db, true);
await app.listen({ port: config.PORT, host: config.HOST });

// Every copy may do this: deleting twice deletes nothing more.
const cleaning = setInterval(
  () => void sweep(db).catch((error) => app.log.error(error, 'Could not clean up')),
  HOUR,
);

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, async () => {
    clearInterval(cleaning);
    // Finishes what is being answered, so an update of the server cuts nobody off.
    await app.close();
    await db.end();
  });
}
