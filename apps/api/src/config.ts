import { z } from 'zod';

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  /** Connections per copy of the API. All copies together must stay below PostgreSQL's limit. */
  DATABASE_POOL: z.coerce.number().int().positive().default(10),
  PORT: z.coerce.number().default(4000),
  HOST: z.string().default('0.0.0.0'),
  /** Folder of the built web app. Empty: the API serves no pages. */
  WEB_DIR: z.string().default(''),
  /** Other origins allowed to call the API from a browser, comma separated. */
  CORS_ORIGINS: z.string().default(''),
  /** Sign-ins, sign-ups and new accounts allowed per address per minute. */
  AUTH_RATE_LIMIT: z.coerce.number().int().positive().default(10),
  /** Requests allowed per person per minute, on each copy of the API. */
  RATE_LIMIT: z.coerce.number().int().positive().default(300),
  /** Set to true behind a reverse proxy, so rate limits see the real address. */
  TRUST_PROXY: z.stringbool().default(false),
});

export type Config = z.infer<typeof schema>;
export const loadConfig = (env: NodeJS.ProcessEnv = process.env): Config => schema.parse(env);
