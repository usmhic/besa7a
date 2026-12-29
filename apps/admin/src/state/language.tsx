import { isRtl, LOCALES, MESSAGES, toLocale, type Locale, type Messages } from '@besa7a/core';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { TEXTS, type Texts } from '../texts';

interface Language {
  /** The panel's own words. */
  t: Texts;
  /** The app's words, for what people see there too: dishes, goals, sports. */
  app: Messages;
  locale: Locale;
  setLocale(locale: Locale): void;
}
const Context = createContext<Language | null>(null);

/** Shared with the web app, which lives at the same address. */
const KEY = 'besa7a.locale';

function firstLocale(): Locale {
  const saved = localStorage.getItem(KEY)?.replaceAll('"', '');
  return LOCALES.find((locale) => locale === saved) ?? toLocale(navigator.language);
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState(firstLocale);
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = isRtl(locale) ? 'rtl' : 'ltr';
  }, [locale]);
  const value = useMemo(
    () => ({
      t: TEXTS[locale],
      app: MESSAGES[locale],
      locale,
      setLocale(next: Locale) {
        localStorage.setItem(KEY, JSON.stringify(next));
        setLocale(next);
      },
    }),
    [locale],
  );
  return <Context value={value}>{children}</Context>;
}

export function useLanguage(): Language {
  const language = useContext(Context);
  if (!language) throw new Error('useLanguage needs a LanguageProvider');
  return language;
}
