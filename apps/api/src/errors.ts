import type { FastifyInstance } from 'fastify';
import { ZodError } from 'zod';

/** Errors the app knows how to explain. The code is the contract; the app has the words. */
export class ApiError extends Error {
  constructor(
    readonly statusCode: number,
    readonly code: string,
  ) {
    super(code);
  }
}

export function answerErrors(app: FastifyInstance): void {
  app.setErrorHandler((error: Error & { statusCode?: number }, request, reply) => {
    if (error instanceof ApiError) {
      return reply.code(error.statusCode).send({ error: error.code });
    }
    if (error instanceof ZodError) {
      const adultsOnly = error.issues.some((issue) => issue.message === 'adults_only');
      return reply.code(400).send({
        error: adultsOnly ? 'adults_only' : 'invalid',
        fields: error.issues.map((issue) => issue.path.join('.')),
      });
    }
    const status = error.statusCode ?? 500;
    if (status >= 500) request.log.error(error);
    const code = status === 429 ? 'too_many' : status < 500 ? 'invalid' : 'unknown';
    return reply.code(status).send({ error: code });
  });
}
