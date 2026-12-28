import type { DayPatch, Locale, Meal, Messages, Serving } from '@besa7a/core';
import { number } from './format';

export const dishName = ({ dish }: Pick<Serving, 'dish'>, t: Messages): string =>
  t.dishes[dish as keyof Messages['dishes']] ?? '';

export const servingFacts = ({ portion, kcal }: Serving, t: Messages, locale: Locale): string =>
  `${t.portions[portion]} · ${number(kcal, locale)} ${t.common.kcal}`;

/** The dish goes along, so the history keeps what was really eaten. */
export const ticked = (meal: Meal, eaten: boolean): DayPatch => ({
  meals: { [meal.slot]: { eaten, dish: meal.dish } },
});
