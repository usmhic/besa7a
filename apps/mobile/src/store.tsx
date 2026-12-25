import {
  isRtl,
  localDate,
  MESSAGES,
  toLocale,
  type DayPatch,
  type Locale,
  type Me,
  type Messages,
  type Profile,
  type Today,
} from '@besa7a/core';
import { getLocales } from 'expo-localization';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState, Platform } from 'react-native';
import { api, ApiError, type Credentials } from './api';
import { health } from './health';
import { applyPatch, type Pending } from './pending';
import { read, readToken, write, writeToken } from './storage';

interface Store {
  ready: boolean;
  t: Messages;
  locale: Locale;
  rtl: boolean;
  setLocale(locale: Locale): void;
  token: string | null;
  me: Me | null;
  today: Today | null;
  offline: boolean;
  watch: { connected: boolean; syncing: boolean; empty: boolean };
  refresh(): Promise<void>;
  start(profile: Profile): Promise<void>;
  saveProfile(profile: Profile): Promise<void>;
  signIn(login: Credentials): Promise<void>;
  keep(login: Credentials): Promise<void>;
  signOut(): Promise<void>;
  deleteAccount(): Promise<void>;
  update(patch: DayPatch): Promise<void>;
  connectWatch(): Promise<void>;
  syncWatch(): Promise<void>;
}

const Context = createContext<Store | null>(null);

export function useStore(): Store {
  const store = useContext(Context);
  if (!store) throw new Error('useStore needs a StoreProvider');
  return store;
}

const isOffline = (error: unknown) => error instanceof ApiError && error.status === 0;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [locale, setLocaleState] = useState<Locale>(() => toLocale(getLocales()[0]?.languageTag));
  const [token, setToken] = useState<string | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [today, setToday] = useState<Today | null>(null);
  const [offline, setOffline] = useState(false);
  const [watch, setWatch] = useState({ connected: false, syncing: false, empty: false });
  const pending = useRef<Pending[]>([]);
  /** Changes are sent one after the other, so the last answer is always the newest. */
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const remember = useCallback((next: Today | null) => {
    setToday(next);
    void write('today', next);
  }, []);
  const rememberMe = useCallback((next: Me | null) => {
    setMe(next);
    void write('me', next);
  }, []);

  const reset = useCallback(async () => {
    pending.current = [];
    await Promise.all([writeToken(null), write('pending', null), write('watch', null)]);
    setToken(null);
    rememberMe(null);
    remember(null);
    setWatch({ connected: false, syncing: false, empty: false });
  }, [remember, rememberMe]);

  const serial = useCallback(<T,>(task: () => Promise<T>): Promise<T> => {
    const run = queue.current.then(task, task);
    queue.current = run.catch(() => undefined);
    return run;
  }, []);

  /** Sends what is waiting. Stops at the first network failure and keeps the rest. */
  const flush = useCallback(async (auth: string): Promise<Today | null> => {
    let latest: Today | null = null;
    while (pending.current.length > 0) {
      const { date, patch } = pending.current[0]!;
      try {
        latest = await api.patchDay(auth, date, patch);
      } catch (error) {
        // The server will never accept it (too old, for example): dropping it unblocks the rest.
        const refused = error instanceof ApiError && [400, 409].includes(error.status);
        if (!refused) throw error;
      }
      pending.current = pending.current.slice(1);
      await write('pending', pending.current);
    }
    return latest;
  }, []);

  const load = useCallback(
    (auth: string) =>
      serial(async () => {
        try {
          await flush(auth);
          const account = await api.me(auth);
          rememberMe(account);
          if (account.profile) remember(await api.today(auth, localDate()));
          setOffline(false);
        } catch (error) {
          if (isOffline(error)) setOffline(true);
          else if (error instanceof ApiError && error.status === 401) await reset();
          else throw error;
        }
      }),
    [flush, remember, rememberMe, reset, serial],
  );

  const sync = useCallback(
    async (auth: string, days: number) => {
      setWatch((now) => ({ ...now, syncing: true }));
      try {
        const found = await health.read(days);
        if (found.length > 0) await api.sendHealth(auth, found);
        setWatch({ connected: true, syncing: false, empty: found.length === 0 });
      } catch (error) {
        setWatch((now) => ({ ...now, syncing: false }));
        throw error;
      }
      await load(auth);
    },
    [load],
  );

  // First opening: show what is stored, then ask the server.
  useEffect(() => {
    void (async () => {
      const [savedLocale, savedToken, savedMe, savedToday, savedPending, savedWatch] =
        await Promise.all([
          read<Locale>('locale'),
          readToken(),
          read<Me>('me'),
          read<Today>('today'),
          read<Pending[]>('pending'),
          read<boolean>('watch'),
        ]);
      if (savedLocale) setLocaleState(savedLocale);
      pending.current = savedPending ?? [];
      if (savedToken) {
        setToken(savedToken);
        setMe(savedMe);
        if (savedToday?.date === localDate()) setToday(savedToday);
        setWatch((now) => ({ ...now, connected: savedWatch ?? false }));
        await load(savedToken).catch(() => undefined);
        if (savedWatch) void sync(savedToken, 14).catch(() => undefined);
      }
      setReady(true);
    })();
    // Runs once: the callbacks it uses never change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Coming back to the app, often the next morning: a new day and a new night of sleep.
  const connected = watch.connected;
  useEffect(() => {
    if (!token) return;
    const listener = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      void (connected ? sync(token, 14) : load(token)).catch(() => undefined);
    });
    return () => listener.remove();
  }, [token, connected, load, sync]);

  const rtl = isRtl(locale);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    document.documentElement.lang = locale;
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
  }, [locale, rtl]);

  const store = useMemo<Store>(() => {
    const enter = async (auth: string) => {
      await writeToken(auth);
      setToken(auth);
      await load(auth);
    };
    return {
      ready,
      t: MESSAGES[locale],
      locale,
      rtl,
      token,
      me,
      today,
      offline,
      watch,
      setLocale(next) {
        setLocaleState(next);
        void write('locale', next);
      },
      async refresh() {
        if (token) await load(token);
      },
      async start(profile) {
        // Someone may have an account but no plan yet, after a lost connection.
        const auth = token ?? (await api.createAccount()).token;
        await writeToken(auth);
        setToken(auth);
        await api.saveProfile(auth, profile);
        await load(auth);
      },
      async saveProfile(profile) {
        await api.saveProfile(token!, profile);
        await load(token!);
      },
      async signIn(login) {
        await enter((await api.signIn(login)).token);
      },
      async keep(login) {
        await api.keep(token!, login);
        await load(token!);
      },
      async signOut() {
        await api.signOut(token!).catch(() => undefined);
        await reset();
      },
      async deleteAccount() {
        await api.deleteAccount(token!);
        await reset();
      },
      async update(patch) {
        const auth = token!;
        const date = localDate();
        if (today?.date === date) remember(applyPatch(today, patch));
        pending.current = [...pending.current, { date, patch }];
        await write('pending', pending.current);
        await serial(async () => {
          try {
            // No answer means the change was refused: ask what the day really looks like.
            const latest = (await flush(auth)) ?? (await api.today(auth, localDate()));
            // More taps may be waiting: their own answer will be the one to show.
            if (latest?.date === localDate() && pending.current.length === 0) remember(latest);
            setOffline(false);
          } catch (error) {
            if (isOffline(error)) setOffline(true);
            else if (error instanceof ApiError && error.status === 401) await reset();
            else throw error;
          }
        });
      },
      async connectWatch() {
        if (!(await health.connect())) return;
        await write('watch', true);
        await sync(token!, 30);
      },
      syncWatch: () => sync(token!, 30),
    };
  }, [
    ready,
    locale,
    rtl,
    token,
    me,
    today,
    offline,
    watch,
    load,
    flush,
    remember,
    reset,
    serial,
    sync,
  ]);

  return <Context.Provider value={store}>{children}</Context.Provider>;
}
