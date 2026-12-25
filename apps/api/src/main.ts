import { buildApp } from './app';
import { loadConfig } from './config';
import { connect, migrate } from './db';

const config = loadConfig();
const db = connect(config.DATABASE_URL);
await migrate(db);
const app = await buildApp(config, db, true);
await app.listen({ port: config.PORT, host: config.HOST });

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, async () => {
    await app.close();
    await db.end();
  });
}
