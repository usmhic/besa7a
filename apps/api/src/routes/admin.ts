import { dishById, loginSchema } from '@besa7a/core';
import { noticeSchema, peopleQuerySchema } from '@besa7a/core/admin';
import type { FastifyInstance, FastifyRequest, onRequestAsyncHookHandler } from 'fastify';
import { z } from 'zod';
import type { Admin, AdminStore } from '../admin-store';
import { ApiError } from '../errors';
import { checkPassword } from '../secrets';
import type { Store } from '../store';

const byId = z.object({ id: z.uuid() });
const readId = (request: FastifyRequest): string => byId.parse(request.params).id;
/** Admins always have an email: the database checks it. */
const me = ({ account }: FastifyRequest): Admin => ({ id: account!.id, email: account!.email! });

const found = (done: boolean): void => {
  if (!done) throw new ApiError(404, 'not_found');
};

export function adminSessionRoutes(
  app: FastifyInstance,
  store: Store,
  admin: AdminStore,
  slow: onRequestAsyncHookHandler,
): void {
  app.post('/v1/admin/sessions', { onRequest: slow }, async (request, reply) => {
    const { email, password } = loginSchema.parse(request.body);
    const login = await store.loginByEmail(email);
    if (!(await checkPassword(password, login?.password_hash ?? null)) || !login) {
      throw new ApiError(401, 'credentials');
    }
    if (!login.admin) throw new ApiError(403, 'not_admin');
    await admin.signedIn({ id: login.id, email });
    reply.code(201);
    return { token: await store.createSession(login.id, 'admin') };
  });
}

/** Everything the admin panel does. Each change leaves a line in the log. */
export function adminRoutes(app: FastifyInstance, store: Store, admin: AdminStore): void {
  app.get('/v1/admin/me', async (request) => ({ email: me(request).email }));

  app.delete('/v1/admin/sessions/current', async (request, reply) => {
    await store.deleteSession(request.token);
    return reply.code(204).send();
  });

  app.get('/v1/admin/overview', () => admin.overview());

  app.get('/v1/admin/people', async (request) => {
    const { search, show, page } = peopleQuerySchema.parse(request.query);
    return admin.people(search, show, page);
  });

  /** Nobody can lock themselves out, so there is always an admin left. */
  const someoneElse = (request: FastifyRequest): string => {
    const id = readId(request);
    if (id === request.account!.id) throw new ApiError(409, 'yourself');
    return id;
  };

  app.put('/v1/admin/people/:id/admin', async (request, reply) => {
    const body = z.object({ admin: z.boolean() }).parse(request.body);
    found(await admin.setAdmin(me(request), someoneElse(request), body.admin));
    return reply.code(204).send();
  });

  app.delete('/v1/admin/people/:id/sessions', async (request, reply) => {
    found(await admin.signOutPerson(me(request), someoneElse(request)));
    return reply.code(204).send();
  });

  app.delete('/v1/admin/people/:id', async (request, reply) => {
    found(await admin.deletePerson(me(request), someoneElse(request)));
    return reply.code(204).send();
  });

  app.get('/v1/admin/notices', () => admin.notices());

  app.post('/v1/admin/notices', async (request, reply) => {
    await admin.addNotice(me(request), noticeSchema.parse(request.body));
    return reply.code(204).send();
  });

  app.put('/v1/admin/notices/:id', async (request, reply) => {
    const notice = noticeSchema.parse(request.body);
    found(await admin.changeNotice(me(request), readId(request), notice));
    return reply.code(204).send();
  });

  app.delete('/v1/admin/notices/:id', async (request, reply) => {
    found(await admin.deleteNotice(me(request), readId(request)));
    return reply.code(204).send();
  });

  app.get('/v1/admin/dishes', () => admin.dishes());

  app.put<{ Params: { id: string } }>('/v1/admin/dishes/:id', async (request, reply) => {
    const { off } = z.object({ off: z.boolean() }).parse(request.body);
    const dish = dishById(request.params.id);
    if (!dish) throw new ApiError(404, 'not_found');
    if ((await admin.setDish(me(request), dish.id, off)) === 'last') {
      throw new ApiError(409, 'last_dish');
    }
    return reply.code(204).send();
  });

  app.get('/v1/admin/log', async (request) => {
    const { before } = z
      .object({
        before: z
          .string()
          .regex(/^\d{1,18}$/)
          .optional(),
      })
      .parse(request.query);
    return admin.log(before ?? null);
  });
}
