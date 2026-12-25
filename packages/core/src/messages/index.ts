import { ar } from './ar';
import { en, type Messages } from './en';
import { es } from './es';
import { fr } from './fr';

export type { Messages };
export const LOCALES = ['en', 'fr', 'es', 'ar'] as const;
export type Locale = (typeof LOCALES)[number];
export const MESSAGES: Record<Locale, Messages> = { en, fr, es, ar };
export const LOCALE_NAMES: Record<Locale, string> = {
  en: 'English',
  fr: 'Français',
  es: 'Español',
  ar: 'العربية',
};
export const isRtl = (locale: Locale): boolean => locale === 'ar';

export const toLocale = (tag: string | null | undefined): Locale =>
  LOCALES.find((locale) => tag?.toLowerCase().startsWith(locale)) ?? 'en';

/** Fills `{name}` placeholders. */
export const fill = (text: string, values: Record<string, string | number>): string =>
  text.replace(/\{(\w+)\}/g, (match, name: string) => String(values[name] ?? match));
