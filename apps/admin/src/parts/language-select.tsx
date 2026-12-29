import { LOCALE_NAMES, LOCALES, toLocale } from '@besa7a/core';
import { useLanguage } from '../state/language';

export function LanguageSelect() {
  const { app, locale, setLocale } = useLanguage();
  return (
    <select
      aria-label={app.me.language}
      value={locale}
      onChange={(event) => setLocale(toLocale(event.target.value))}
    >
      {LOCALES.map((value) => (
        <option key={value} value={value} lang={value}>
          {LOCALE_NAMES[value]}
        </option>
      ))}
    </select>
  );
}
