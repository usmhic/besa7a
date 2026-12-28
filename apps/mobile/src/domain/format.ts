import { fill, type ExerciseItem, type Locale, type Messages } from '@besa7a/core';

/** Latin digits in every language, as phones and gyms in Morocco show them. */
const tag = (locale: Locale) => `${locale}-u-nu-latn`;

export const number = (value: number, locale: Locale): string =>
  new Intl.NumberFormat(tag(locale), { maximumFractionDigits: 1 }).format(value);

export const dayName = (date: string, locale: Locale, style: 'long' | 'narrow'): string =>
  new Intl.DateTimeFormat(tag(locale), {
    weekday: style,
    ...(style === 'long' ? { day: 'numeric', month: 'long' } : {}),
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`));

export const sleep = (minutes: number, t: Messages): string =>
  `${Math.floor(minutes / 60)} ${t.common.hourShort} ${String(minutes % 60).padStart(2, '0')}`;

export function amount(item: ExerciseItem, t: Messages): string {
  const unit = { reps: t.common.reps, seconds: t.common.seconds, minutes: t.common.min }[item.unit];
  return [`${item.amount} ${unit}`, item.eachSide ? t.common.eachSide : '']
    .filter(Boolean)
    .join(' · ');
}

export { fill };
