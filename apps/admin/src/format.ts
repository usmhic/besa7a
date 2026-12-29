import type { Locale } from '@besa7a/core';

/** Latin digits in every language, like the app. */
const tag = (locale: Locale) => `${locale}-u-nu-latn`;

export const number = (value: number, locale: Locale): string =>
  new Intl.NumberFormat(tag(locale)).format(value);

export const percent = (part: number, whole: number, locale: Locale): string =>
  new Intl.NumberFormat(tag(locale), { style: 'percent' }).format(whole > 0 ? part / whole : 0);

/** A calendar day has no time: read as UTC, no time zone moves it. */
export const day = (date: string, locale: Locale, month: 'short' | 'long' = 'long'): string =>
  new Intl.DateTimeFormat(tag(locale), { day: 'numeric', month, timeZone: 'UTC' }).format(
    new Date(`${date}T00:00:00Z`),
  );

export const fullDay = (date: string, locale: Locale): string =>
  new Intl.DateTimeFormat(tag(locale), { dateStyle: 'medium', timeZone: 'UTC' }).format(
    new Date(`${date}T00:00:00Z`),
  );

export const moment = (at: string, locale: Locale): string =>
  new Intl.DateTimeFormat(tag(locale), { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(at),
  );

/** The next round number, so that the lines of a scale fall on whole people. */
export function niceCeiling(value: number): number {
  if (value <= 2) return 2;
  const unit = 10 ** Math.floor(Math.log10(value));
  const top = [1, 2, 4, 6, 8, 10].map((step) => step * unit).find((step) => step >= value)!;
  return top % 2 === 0 ? top : 2 * top;
}
