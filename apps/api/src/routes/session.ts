import type { FastifyInstance } from 'fastify';
import { ApiError } from '../errors';
import type { Account, Store } from '../store';

declare module 'fastify' {
  interface FastifyRequest {
    account: Account | null;
    token: string;
  }
}

/** Every route of this app needs a token. A health key opens only the one that adds numbers. */
export function requireAccount(app: FastifyInstance, store: Store): void {
  app.decorateRequest('account', null);
  app.decorateRequest('token', '');
  app.addHook('onRequest', async (request) => {
    request.token = request.headers.authorization?.replace(/^Bearer /, '') ?? '';
    request.account = request.token ? await store.accountByToken(request.token) : null;
    if (!request.account) throw new ApiError(401, 'signed_out');
    const addsHealth = request.method === 'PUT' && request.routeOptions.url === '/v1/health';
    if (request.account.scope === 'health' && !addsHealth) throw new ApiError(403, 'health_only');
  });
}
