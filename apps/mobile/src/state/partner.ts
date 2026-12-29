import type { DayPatch, Me, Profile, Today } from '@besa7a/core';
import { applyPatch, type Pending } from './pending';
import type { Api, Credentials } from '@/api';
import { isOffline, isRefused, isSignedOut } from '@/api/error';
import type { HealthSource } from '@/health/types';

export interface PartnerState {
  /** What was stored on the phone has been read. */
  ready: boolean;
  token: string | null;
  me: Me | null;
  today: Today | null;
  offline: boolean;
  /** The last message from Besa7a that was closed on this phone. */
  closedNotice: string | null;
  watch: { connected: boolean; syncing: boolean; empty: boolean };
}

export interface Storage {
  read<T>(key: string): Promise<T | null>;
  write(key: string, value: unknown): Promise<void>;
  readToken(): Promise<string | null>;
  writeToken(token: string | null): Promise<void>;
}

export interface Parts {
  api: Api;
  storage: Storage;
  health: HealthSource;
  /** The day on this phone's calendar. */
  date(): string;
}

const SIGNED_OUT = {
  token: null,
  me: null,
  today: null,
  watch: { connected: false, syncing: false, empty: false },
};

/** Renamed when a plan's shape changes, so an updated app never reads an old one. */
const TODAY = 'today.3';
const ME = 'me.3';

/**
 * Everything the app knows and does, without React or a phone: who is signed in, today's plan, and
 * the changes still to be sent. It shows a change at once and sends it when there is a connection.
 */
export class Partner {
  private state: PartnerState = {
    ready: false,
    offline: false,
    closedNotice: null,
    ...SIGNED_OUT,
  };
  private readonly listeners = new Set<() => void>();
  private pending: Pending[] = [];
  /** Changes are sent one after the other, so the last answer is always the newest. */
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly parts: Parts) {}

  readonly get = (): PartnerState => this.state;
  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  private set(change: Partial<PartnerState>): void {
    this.state = { ...this.state, ...change };
    const { storage } = this.parts;
    if ('today' in change) void storage.write(TODAY, change.today);
    if ('me' in change) void storage.write(ME, change.me);
    this.listeners.forEach((listener) => listener());
  }

  /** First opening: show what is stored, then ask the server. */
  async open(): Promise<void> {
    const { storage, date } = this.parts;
    const [token, me, today, pending, connected, closedNotice] = await Promise.all([
      storage.readToken(),
      storage.read<Me>(ME),
      storage.read<Today>(TODAY),
      storage.read<Pending[]>('pending'),
      storage.read<boolean>('watch'),
      storage.read<string>('notice'),
    ]);
    this.pending = pending ?? [];
    if (!token) return this.set({ ready: true });
    const known = me?.profile != null && today?.date === date();
    this.set({
      // A plan for today is worth showing before the server answers.
      ready: known,
      token,
      me,
      today: known ? today : null,
      closedNotice,
      watch: { ...this.state.watch, connected: connected ?? false },
    });
    await this.refresh().catch(() => undefined);
    this.set({ ready: true });
  }

  /** Coming back to the app, often the next morning: a new day and a new night of sleep. */
  async refresh(): Promise<void> {
    if (!this.state.token) return;
    await this.load();
    if (this.state.watch.connected) await this.syncWatch(14).catch(() => undefined);
  }

  async start(profile: Profile): Promise<void> {
    const { api } = this.parts;
    // Someone may have an account but no plan yet, after a lost connection.
    const token = this.state.token ?? (await api.createAccount()).token;
    await this.keepToken(token);
    await api.saveProfile(token, profile);
    await this.load();
  }

  async saveProfile(profile: Profile): Promise<void> {
    await this.parts.api.saveProfile(this.token(), profile);
    await this.load();
  }

  async signIn(login: Credentials): Promise<void> {
    await this.keepToken((await this.parts.api.signIn(login)).token);
    await this.load();
  }

  /** Adds an email, so the plan can be found again. */
  async keep(login: Credentials): Promise<void> {
    await this.parts.api.keep(this.token(), login);
    await this.load();
  }

  async signOut(): Promise<void> {
    await this.parts.api.signOut(this.token()).catch(() => undefined);
    await this.forget();
  }

  async deleteAccount(): Promise<void> {
    await this.parts.api.deleteAccount(this.token());
    await this.forget();
  }

  async update(patch: DayPatch): Promise<void> {
    const { api, storage, date } = this.parts;
    const token = this.token();
    const day = date();
    if (this.state.today?.date === day) this.set({ today: applyPatch(this.state.today, patch) });
    this.pending = [...this.pending, { date: day, patch }];
    await storage.write('pending', this.pending);
    await this.online(async () => {
      // No answer means the change was refused: ask what the day really looks like.
      const latest = (await this.flush(token)) ?? (await api.today(token, date()));
      // More taps may be waiting: their own answer will be the one to show.
      if (latest.date === date() && this.pending.length === 0) this.set({ today: latest });
    });
  }

  async closeNotice(id: string): Promise<void> {
    this.set({ closedNotice: id });
    await this.parts.storage.write('notice', id);
  }

  async connectWatch(): Promise<void> {
    if (!(await this.parts.health.connect())) return;
    await this.parts.storage.write('watch', true);
    await this.syncWatch();
  }

  async syncWatch(days = 30): Promise<void> {
    const { api, health } = this.parts;
    const token = this.token();
    this.set({ watch: { ...this.state.watch, syncing: true } });
    try {
      const found = await health.read(days);
      if (found.length > 0) await api.sendHealth(token, found);
      this.set({ watch: { connected: true, syncing: false, empty: found.length === 0 } });
    } catch (error) {
      this.set({ watch: { ...this.state.watch, syncing: false } });
      throw error;
    }
    await this.load();
  }

  private token(): string {
    if (!this.state.token) throw new Error('Nobody is signed in');
    return this.state.token;
  }

  private async keepToken(token: string): Promise<void> {
    await this.parts.storage.writeToken(token);
    this.set({ token });
  }

  private async forget(): Promise<void> {
    const { storage } = this.parts;
    this.pending = [];
    await Promise.all([
      storage.writeToken(null),
      storage.write('pending', null),
      storage.write('watch', null),
    ]);
    this.set(SIGNED_OUT);
  }

  private load(): Promise<void> {
    const { api, date } = this.parts;
    const token = this.token();
    return this.online(async () => {
      await this.flush(token);
      const me = await api.me(token);
      const today = me.profile ? await api.today(token, date()) : this.state.today;
      this.set({ me, today });
    });
  }

  /** Runs after what is already on its way, and notices a lost connection or an ended session. */
  private online(task: () => Promise<void>): Promise<void> {
    const run = this.queue.then(async () => {
      // Signed out while waiting.
      if (!this.state.token) return;
      try {
        await task();
        this.set({ offline: false });
      } catch (error) {
        if (isOffline(error)) this.set({ offline: true });
        else if (isSignedOut(error)) await this.forget();
        else throw error;
      }
    });
    this.queue = run.catch(() => undefined);
    return run;
  }

  /** Sends what is waiting. Stops at the first network failure and keeps the rest. */
  private async flush(token: string): Promise<Today | null> {
    let latest: Today | null = null;
    while (this.pending.length > 0) {
      const { date, patch } = this.pending[0]!;
      try {
        latest = await this.parts.api.patchDay(token, date, patch);
      } catch (error) {
        // Dropping it unblocks the rest.
        if (!isRefused(error)) throw error;
      }
      this.pending = this.pending.slice(1);
      await this.parts.storage.write('pending', this.pending);
    }
    return latest;
  }
}
