import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import fastifyStatic from '@fastify/static';
import Fastify, { type FastifyInstance } from 'fastify';
import { resolve } from 'node:path';
import type { Config } from './config';
import type { Db } from './db';
import { answerErrors } from './errors';
import { guard } from './limits';
import { accountRoutes, meRoutes } from './routes/accounts';
import { planRoutes } from './routes/plan';
import { requireAccount } from './routes/session';
import { Store } from './store';

/** Keeps nothing in memory that matters, so any number of copies can share one database. */
export async function buildApp(
  config: Omit<Config, 'DATABASE_URL' | 'DATABASE_POOL' | 'PORT' | 'HOST'>,
  db: Db,
  logger = false,
): Promise<FastifyInstance> {
  const store = new Store(db);
  const app = Fastify({ logger, trustProxy: config.TRUST_PROXY, bodyLimit: 64 * 1024 });

  answerErrors(app);

  app.addHook('onSend', async (_request, reply) => {
    reply.header('X-Content-Type-Options', 'nosniff');
    reply.header('Referrer-Policy', 'no-referrer');
    reply.header('X-Frame-Options', 'DENY');
  });

  const origins = config.CORS_ORIGINS.split(',').filter(Boolean);
  if (origins.length > 0) {
    await app.register(cors, {
      origin: origins,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    });
  }
  // Against accidents and abuse, per copy. What protects passwords is in limits.ts.
  await app.register(rateLimit, {
    max: config.RATE_LIMIT,
    timeWindow: '1 minute',
    // Per person once signed in: a mobile network can put thousands of phones behind one address.
    keyGenerator: (request) => request.headers.authorization ?? request.ip,
  });

  /** Ready for people: a load balancer sends nobody here while the database is away. */
  app.get('/healthz', { config: { rateLimit: false } }, async () => {
    await store.ping();
    return { ok: true };
  });

  const slow = guard(db, config.AUTH_RATE_LIMIT);
  accountRoutes(app, store, slow);
  await app.register(async (signedIn) => {
    requireAccount(signedIn, store);
    meRoutes(signedIn, store, slow);
    planRoutes(signedIn, store);
  });

  if (config.WEB_DIR) {
    await app.register(fastifyStatic, {
      root: resolve(config.WEB_DIR),
      setHeaders: (response, path) => {
        // Expo puts a hash in these names; everything else must be checked on each visit.
        const hashed = /[/\\](_expo|assets)[/\\]/.test(path);
        response.header(
          'Cache-Control',
          hashed ? 'public, max-age=31536000, immutable' : 'no-cache',
        );
      },
    });
  }
  app.setNotFoundHandler((request, reply) => {
    if (config.WEB_DIR && request.method === 'GET' && !request.url.startsWith('/v1/')) {
      return reply.sendFile('index.html');
    }
    return reply.code(404).send({ error: 'not_found' });
  });

  return app;
}
