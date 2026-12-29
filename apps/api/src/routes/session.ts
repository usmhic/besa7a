import type { FastifyInstance, FastifyRequest } from 'fastify';
import { ApiError } from '../errors';
import type { Account, Store } from '../store';

declare module 'fastify' {
  interface FastifyRequest {
    account: Account | null;
    token: string;
  }
}

async function readAccount(request: FastifyRequest, store: Store): Promise<void> {
  request.token = request.headers.authorization?.replace(/^Bearer /, '') ?? '';
  request.account = request.token ? await store.accountByToken(request.token) : null;
}

/** Every route of this app needs a token. A health key opens only the one that adds numbers. */
export function requireAccount(app: FastifyInstance, store: Store): void {
  app.decorateRequest('account', null);
  app.decorateRequest('token', '');
  app.addHook('onRequest', async (request) => {
    await readAccount(request, store);
    // Whoever gets hold of an admin session still cannot open that person's own plan.
    if (!request.account || request.account.scope === 'admin')
      throw new ApiError(401, 'signed_out');
    const addsHealth = request.method === 'PUT' && request.routeOptions.url === '/v1/health';
    if (request.account.scope === 'health' && !addsHealth) throw new ApiError(403, 'health_only');
  });
}

/** The admin panel has sessions of its own: the one of the app, on a phone, does not open it. */
export function requireAdmin(app: FastifyInstance, store: Store): void {
  app.decorateRequest('account', null);
  app.decorateRequest('token', '');
  app.addHook('onRequest', async (request) => {
    await readAccount(request, store);
    // Asked each time, so someone who is no longer an admin is out at once.
    if (request.account?.scope !== 'admin' || !request.account.admin) {
      throw new ApiError(401, 'signed_out');
    }
  });
}
