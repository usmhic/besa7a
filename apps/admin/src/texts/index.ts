import type { Locale } from '@besa7a/core';
import { ar } from './ar';
import { en } from './en';
import { es } from './es';
import { fr } from './fr';

/** Every language has the same texts as English; the compiler checks. */
export type Texts = typeof en;
export const TEXTS: Record<Locale, Texts> = { en, fr, es, ar };
