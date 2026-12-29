import type {
  AdminDish,
  AdminNotice,
  LogEntry,
  NoticeInput,
  Overview,
  Page,
  PeopleFilter,
  Person,
} from '@besa7a/core/admin';

export class ApiError extends Error {
  constructor(
    /** 0 when the server could not be reached. */
    readonly status: number,
    readonly code: string,
  ) {
    super(code);
  }
}

async function call<T>(token: string | null, method: string, path: string, body?: unknown) {
  let response: Response;
  try {
    response = await fetch(`/v1/admin${path}`, {
      method,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new ApiError(0, 'network');
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(response.status, data.error ?? 'unknown');
  return data as T;
}

export const signIn = (email: string, password: string) =>
  call<{ token: string }>(null, 'POST', '/sessions', { email, password });

/** Every call of someone who is signed in. */
export function connect(token: string) {
  const get = <T>(path: string) => call<T>(token, 'GET', path);
  const send = (method: string, path: string, body?: unknown) =>
    call<void>(token, method, path, body);
  return {
    me: () => get<{ email: string }>('/me'),
    signOut: () => send('DELETE', '/sessions/current'),
    overview: () => get<Overview>('/overview'),
    people: (search: string, show: PeopleFilter, page: number) =>
      get<Page<Person>>(`/people?${new URLSearchParams({ search, show, page: String(page) })}`),
    setAdmin: (id: string, admin: boolean) => send('PUT', `/people/${id}/admin`, { admin }),
    signOutPerson: (id: string) => send('DELETE', `/people/${id}/sessions`),
    deletePerson: (id: string) => send('DELETE', `/people/${id}`),
    notices: () => get<AdminNotice[]>('/notices'),
    addNotice: (notice: NoticeInput) => send('POST', '/notices', notice),
    changeNotice: (id: string, notice: NoticeInput) => send('PUT', `/notices/${id}`, notice),
    deleteNotice: (id: string) => send('DELETE', `/notices/${id}`),
    dishes: () => get<AdminDish[]>('/dishes'),
    setDish: (id: string, off: boolean) => send('PUT', `/dishes/${id}`, { off }),
    log: (before?: string) =>
      get<{ rows: LogEntry[]; more: boolean }>(`/log${before ? `?before=${before}` : ''}`),
  };
}
export type Api = ReturnType<typeof connect>;
