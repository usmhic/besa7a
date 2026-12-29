import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { ApiError, connect, type Api } from '../api';

interface Session {
  token: string | null;
  /** True when the server ended the session, so the page can say why someone is back at the door. */
  ended: boolean;
  enter(token: string): void;
  leave(ended?: boolean): void;
}
const Context = createContext<Session | null>(null);

/** It ends with the browser's tab, and after half a day in any case. */
const KEY = 'besa7a.admin';

export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(() => ({ token: sessionStorage.getItem(KEY), ended: false }));
  const value = useMemo(
    () => ({
      ...state,
      enter(token: string) {
        sessionStorage.setItem(KEY, token);
        setState({ token, ended: false });
      },
      leave(ended = false) {
        sessionStorage.removeItem(KEY);
        setState({ token: null, ended });
      },
    }),
    [state],
  );
  return <Context value={value}>{children}</Context>;
}

export function useSession(): Session {
  const session = useContext(Context);
  if (!session) throw new Error('useSession needs a SessionProvider');
  return session;
}
export const useToken = (): string | null => useSession().token;

/** Runs a call. Whoever is no longer signed in goes back to the door. */
export function useApi(): <T>(run: (api: Api) => Promise<T>) => Promise<T> {
  const { token, leave } = useSession();
  return useCallback(
    async (run) => {
      try {
        return await run(connect(token ?? ''));
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) leave(true);
        throw error;
      }
    },
    [token, leave],
  );
}

export interface Loaded<T> {
  data: T | null;
  error: unknown;
  busy: boolean;
  reload(): void;
}

/** What a page shows. While something newer is on its way, the old answer stays. `key` says what is asked. */
export function useLoad<T>(run: (api: Api) => Promise<T>, key = ''): Loaded<T> {
  const call = useApi();
  const [round, setRound] = useState(0);
  const [state, setState] = useState<Omit<Loaded<T>, 'reload'>>({
    data: null,
    error: null,
    busy: true,
  });
  useEffect(() => {
    let current = true;
    setState((now) => ({ ...now, busy: true }));
    call(run).then(
      (data) => current && setState({ data, error: null, busy: false }),
      (error: unknown) => current && setState((now) => ({ ...now, error, busy: false })),
    );
    return () => {
      current = false;
    };
    // `run` is new on each render; `key` is what it depends on.
  }, [call, key, round]);
  return { ...state, reload: useCallback(() => setRound((now) => now + 1), []) };
}
