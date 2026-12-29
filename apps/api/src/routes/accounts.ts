import { loginSchema, profileSchema, type Me } from '@besa7a/core';
import type { FastifyInstance, onRequestAsyncHookHandler } from 'fastify';
import { ApiError } from '../errors';
import { checkPassword, hashPassword } from '../secrets';
import type { Store } from '../store';

type Slow = onRequestAsyncHookHandler;

/** Before signing in. */
export function accountRoutes(app: FastifyInstance, store: Store, slow: Slow): void {
  /** No form to fill: an account is just a token until someone adds an email. */
  app.post('/v1/accounts', { onRequest: slow }, async (_request, reply) => {
    reply.code(201);
    return { token: await store.createAccount() };
  });

  app.post('/v1/sessions', { onRequest: slow }, async (request, reply) => {
    const { email, password } = loginSchema.parse(request.body);
    const login = await store.loginByEmail(email);
    if (!(await checkPassword(password, login?.password_hash ?? null)) || !login) {
      throw new ApiError(401, 'credentials');
    }
    reply.code(201);
    return { token: await store.createSession(login.id) };
  });
}

/** Someone's own account: profile, sign-in, keys, a copy of everything, and the way out. */
export function meRoutes(app: FastifyInstance, store: Store, slow: Slow): void {
  app.delete('/v1/sessions/current', async (request, reply) => {
    await store.deleteSession(request.token);
    return reply.code(204).send();
  });

  app.get('/v1/me', async (request): Promise<Me> => {
    const { id, email, profile } = request.account!;
    const [lastHealthDate, notice] = await Promise.all([store.lastHealthDate(id), store.notice()]);
    return { email, profile, lastHealthDate, notice };
  });

  app.put('/v1/me/profile', async (request) => {
    const profile = profileSchema.parse(request.body);
    await store.setProfile(request.account!.id, profile);
    return profile;
  });

  app.put('/v1/me/login', { onRequest: slow }, async (request, reply) => {
    // Changing an existing login would need the old password first; that is not built yet.
    if (request.account!.email) throw new ApiError(409, 'has_login');
    const { email, password } = loginSchema.parse(request.body);
    if (!(await store.setLogin(request.account!.id, email, await hashPassword(password)))) {
      throw new ApiError(409, 'email_taken');
    }
    return reply.code(204).send();
  });

  /** For any other app or automation: a key that can add daily numbers and nothing else. */
  app.post('/v1/me/health-key', { onRequest: slow }, async (request, reply) => {
    reply.code(201);
    return { token: await store.createHealthKey(request.account!.id) };
  });

  app.get('/v1/me/export', async (request) => {
    const { id, email, profile } = request.account!;
    return { email, profile, days: await store.days(id) };
  });

  app.delete('/v1/me', async (request, reply) => {
    await store.deleteAccount(request.account!.id);
    return reply.code(204).send();
  });
}
