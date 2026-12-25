import type { Me, Messages, Profile, Today, Week, DayPatch } from '@besa7a/core';
import { Platform } from 'react-native';
import type { DaySignals } from './health/types';

/** On the web the API serves the app, so an empty address means "the same place". */
export const BASE =
  process.env.EXPO_PUBLIC_API_URL ?? (Platform.OS === 'web' ? '' : 'http://localhost:4000');

export class ApiError extends Error {
  constructor(
    /** 0 when the server could not be reached. */
    readonly status: number,
    readonly code: string,
  ) {
    super(code);
  }
}

const TEXTS: Record<string, keyof Messages['errors']> = {
  network: 'network',
  invalid: 'invalid',
  adults_only: 'adultsOnly',
  credentials: 'credentials',
  email_taken: 'emailTaken',
  too_many: 'tooMany',
};
export const errorKey = (error: unknown): keyof Messages['errors'] =>
  (error instanceof ApiError && TEXTS[error.code]) || 'unknown';

async function call<T>(token: string | null, method: string, path: string, body?: unknown) {
  let response: Response;
  try {
    response = await fetch(`${BASE}${path}`, {
      method,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new ApiError(0, 'network');
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(response.status, data.error ?? 'unknown');
  return data as T;
}

export interface Credentials {
  email: string;
  password: string;
}

export const api = {
  createAccount: () => call<{ token: string }>(null, 'POST', '/v1/accounts'),
  signIn: (login: Credentials) => call<{ token: string }>(null, 'POST', '/v1/sessions', login),
  signOut: (token: string) => call<void>(token, 'DELETE', '/v1/sessions/current'),
  me: (token: string) => call<Me>(token, 'GET', '/v1/me'),
  saveProfile: (token: string, profile: Profile) =>
    call<Profile>(token, 'PUT', '/v1/me/profile', profile),
  keep: (token: string, login: Credentials) => call<void>(token, 'PUT', '/v1/me/login', login),
  createHealthKey: (token: string) => call<{ token: string }>(token, 'POST', '/v1/me/health-key'),
  export: (token: string) => call<object>(token, 'GET', '/v1/me/export'),
  deleteAccount: (token: string) => call<void>(token, 'DELETE', '/v1/me'),
  today: (token: string, date: string) => call<Today>(token, 'GET', `/v1/today?date=${date}`),
  week: (token: string, date: string) => call<Week>(token, 'GET', `/v1/week?date=${date}`),
  patchDay: (token: string, date: string, patch: DayPatch) =>
    call<Today>(token, 'PATCH', `/v1/days/${date}`, patch),
  sendHealth: (token: string, days: DaySignals[]) =>
    call<void>(token, 'PUT', '/v1/health', { days }),
};
