import {
  isRtl,
  localDate,
  MESSAGES,
  toLocale,
  type DayPatch,
  type Locale,
  type Messages,
  type Profile,
} from '@besa7a/core';
import { reloadAppAsync } from 'expo';
import { getLocales } from 'expo-localization';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { AppState, I18nManager, Platform } from 'react-native';
import { Partner, type PartnerState } from './partner';
import { api, type Credentials } from '@/api';
import * as storage from '@/device/storage';
import { health } from '@/health';

interface Language {
  t: Messages;
  locale: Locale;
  rtl: boolean;
  setLocale(locale: Locale): void;
}

/** What people can do. These never change, so passing them on redraws nothing. */
const partner = new Partner({ api, storage, health, date: localDate });
const actions = {
  refresh: () => partner.refresh(),
  start: (profile: Profile) => partner.start(profile),
  saveProfile: (profile: Profile) => partner.saveProfile(profile),
  signIn: (login: Credentials) => partner.signIn(login),
  keep: (login: Credentials) => partner.keep(login),
  signOut: () => partner.signOut(),
  deleteAccount: () => partner.deleteAccount(),
  update: (patch: DayPatch) => partner.update(patch),
  closeNotice: (id: string) => partner.closeNotice(id),
  connectWatch: () => partner.connectWatch(),
  syncWatch: () => partner.syncWatch(),
};

const Context = createContext<Language | null>(null);

/** Only the language, for controls and texts: they do not redraw when the plan changes. */
export function useLanguage(): Language {
  const language = useContext(Context);
  if (!language) throw new Error('useLanguage needs a StoreProvider');
  return language;
}

export function useStore(): Language & PartnerState & typeof actions {
  const state = useSyncExternalStore(partner.subscribe, partner.get, partner.get);
  return { ...useLanguage(), ...state, ...actions };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(() => toLocale(getLocales()[0]?.languageTag));
  const [chosen, setChosen] = useState(false);

  useEffect(() => {
    void storage.read<Locale>('locale').then((saved) => {
      if (saved) setLocale(saved);
      setChosen(true);
    });
    void partner.open();
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active' && partner.get().ready) void partner.refresh().catch(() => undefined);
    });
    return () => listener.remove();
  }, []);

  const rtl = isRtl(locale);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    document.documentElement.lang = locale;
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
  }, [locale, rtl]);

  const language = useMemo<Language>(
    () => ({
      t: MESSAGES[locale],
      locale,
      rtl,
      setLocale(next) {
        setLocale(next);
        const saved = storage.write('locale', next);
        // Phones lay out headers and tabs when the app starts: turn it around and start again.
        if (Platform.OS !== 'web' && I18nManager.isRTL !== isRtl(next)) {
          I18nManager.allowRTL(isRtl(next));
          I18nManager.forceRTL(isRtl(next));
          void saved.then(() => reloadAppAsync('layout direction'));
        }
      },
    }),
    [locale, rtl],
  );
  // The first screen must not change language under someone's eyes.
  return chosen ? <Context.Provider value={language}>{children}</Context.Provider> : null;
}
