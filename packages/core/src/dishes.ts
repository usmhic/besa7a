import { AVOIDS, CONDITIONS, SLOTS, type Avoid, type Condition, type Slot } from './types';

/** `littleIron` is only noted for lunch and dinner, the meals that can bring the most. */
export type Trait = 'sweet' | 'whiteStarch' | 'salty' | 'fatty' | 'littleIron';

/** What each condition leaves out. Knees do not mind what you eat. */
const LEAVES_OUT: Record<Condition, readonly Trait[]> = {
  diabetes: ['sweet', 'whiteStarch'],
  pressure: ['salty'],
  cholesterol: ['fatty'],
  liver: ['sweet', 'whiteStarch', 'fatty'],
  knees: [],
  iron: ['littleIron'],
};

export interface Dish {
  id: string;
  /** Meals it suits. */
  slots: Slot[];
  /** One normal plate. Rounded estimates for home cooking, not lab values. */
  kcal: number;
  protein: number;
  contains: Avoid[];
  /** Why it is not the best everyday choice for some conditions. */
  traits: Trait[];
}

const morning: Slot[] = ['breakfast', 'suhoor'];
const snack: Slot[] = ['snack', 'extra'];

const dish = (
  id: string,
  slots: Slot[],
  kcal: number,
  protein: number,
  contains: Avoid[] = [],
  traits: Trait[] = [],
): Dish => ({ id, slots, kcal, protein, contains, traits });

/**
 * Everyday food from Moroccan kitchens. Every meal keeps at least two dishes for someone who avoids
 * everything on the list and has every condition; a test checks it.
 */
export const DISHES = [
  dish('eggsTomatoBread', morning, 430, 23, ['egg', 'gluten']),
  dish('bissara', morning, 400, 22),
  dish('oatsBananaMilk', morning, 430, 18, ['gluten', 'dairy']),
  dish('yogurtFruitAlmonds', morning, 390, 25, ['dairy', 'nuts']),
  dish(
    'baghrirCheese',
    morning,
    450,
    20,
    ['gluten', 'dairy'],
    ['sweet', 'whiteStarch', 'salty', 'fatty'],
  ),
  dish('chickpeaPotatoSalad', morning, 420, 16),
  dish('chickenTagine', ['lunch'], 560, 43, ['meat'], ['salty']),
  dish('sardinesRiceSalad', ['lunch'], 580, 39, ['fish'], ['whiteStarch']),
  dish('lentilsCarrots', ['lunch'], 510, 28),
  dish('veggieCouscous', ['lunch'], 560, 21, ['gluten'], ['whiteStarch', 'littleIron']),
  dish('keftaEggTagine', ['lunch'], 610, 41, ['meat', 'egg'], ['fatty']),
  dish('loubia', ['lunch'], 520, 27),
  dish('chickenRiceSalad', ['lunch'], 590, 45, ['meat'], ['whiteStarch', 'littleIron']),
  dish('tunaPotatoEgg', ['lunch'], 500, 37, ['fish', 'egg'], ['salty', 'littleIron']),
  dish('veggieOmelette', ['dinner'], 410, 27, ['egg'], ['littleIron']),
  dish('brochettesZaalouk', ['dinner'], 460, 43, ['meat'], ['littleIron']),
  dish('chermoulaFish', ['dinner'], 440, 40, ['fish'], ['littleIron']),
  dish('lentilSoup', ['dinner'], 390, 23),
  dish('chickpeaSpinach', ['dinner'], 420, 20),
  dish('turkeySandwich', ['dinner'], 460, 35, ['meat', 'gluten'], ['salty', 'littleIron']),
  dish('hariraDatesEgg', ['ftour'], 560, 27, ['meat', 'gluten', 'egg']),
  dish('chickenSoupDates', ['ftour'], 540, 38, ['meat']),
  dish('lentilHariraDates', ['ftour'], 520, 24),
  dish('bissaraDatesFruit', ['ftour'], 530, 23),
  dish('datesAlmonds', snack, 200, 5, ['nuts'], ['sweet']),
  dish('yogurtFruit', snack, 190, 12, ['dairy']),
  dish('boiledEggsOrange', snack, 210, 13, ['egg']),
  dish('roastedChickpeas', snack, 200, 10),
  dish('hummusVeg', snack, 190, 8),
  dish('jbenCucumber', snack, 180, 12, ['dairy'], ['salty', 'fatty']),
] as const satisfies readonly Dish[];

export const dishById = (id: string | undefined): Dish | undefined =>
  DISHES.find((candidate) => candidate.id === id);

/** Dishes for a meal, without what someone does not eat or should not eat every day. */
export function dishesFor(
  slot: Slot,
  avoid: readonly Avoid[],
  conditions: readonly Condition[] = [],
): Dish[] {
  const unwanted = new Set(conditions.flatMap((condition) => LEAVES_OUT[condition]));
  return (DISHES as readonly Dish[]).filter(
    (candidate) =>
      candidate.slots.includes(slot) &&
      !candidate.contains.some((item) => avoid.includes(item)) &&
      !candidate.traits.some((trait) => unwanted.has(trait)),
  );
}

/**
 * Whether these dishes may be out of every plan together. Someone who avoids everything on the list and
 * has every condition must still find something for each meal.
 */
export const leavesEnough = (off: readonly string[]): boolean =>
  SLOTS.every((slot) => dishesFor(slot, AVOIDS, CONDITIONS).some((dish) => !off.includes(dish.id)));
