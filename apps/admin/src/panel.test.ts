import { LOCALES } from '@besa7a/core';
import { describe, expect, it } from 'vitest';
import { day, niceCeiling, percent } from './format';
import { TEXTS } from './texts';

/** Every text with its place in the file, such as `people.explain.signOut`. */
const flat = (texts: object, path = ''): [string, string][] =>
  Object.entries(texts).flatMap(([key, value]) =>
    typeof value === 'string' ? [[path + key, value]] : flat(value, `${path}${key}.`),
  );
const blanks = (text: string) => [...text.matchAll(/\{\w+\}/g)].map(String).sort();

describe('the texts', () => {
  it.each(LOCALES)('%s says everything and fills the same blanks', (locale) => {
    const english = new Map(flat(TEXTS.en));
    for (const [key, text] of flat(TEXTS[locale])) {
      expect(text.trim(), key).not.toBe('');
      expect(blanks(text), key).toEqual(blanks(english.get(key)!));
    }
  });
});

describe('the figures', () => {
  it('have a scale of whole, round numbers', () => {
    expect([0, 1, 3, 7, 11, 34, 95, 101].map(niceCeiling)).toEqual([2, 2, 4, 8, 20, 40, 100, 200]);
  });
  it('do not divide by nobody', () => {
    expect([percent(1, 4, 'en'), percent(0, 0, 'en')]).toEqual(['25%', '0%']);
  });
  it('keep a day where it is, in every time zone', () => {
    expect(day('2026-03-01', 'en')).toBe('March 1');
  });
});
