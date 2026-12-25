import type { Avoid, Slot } from './types';

export interface Dish {
  id: string;
  /** Meals it suits. */
  slots: Slot[];
  /** One normal plate. Rounded estimates for home cooking, not lab values. */
  kcal: number;
  protein: number;
  contains: Avoid[];
}

const morning: Slot[] = ['breakfast', 'suhoor'];
const snack: Slot[] = ['snack', 'extra'];

const dish = (
  id: string,
  slots: Slot[],
  kcal: number,
  protein: number,
  contains: Avoid[] = [],
): Dish => ({ id, slots, kcal, protein, contains });

/**
 * Everyday food from Moroccan kitchens. Every meal keeps at least two dishes for someone who avoids
 * everything on the list; a test checks it.
 */
export const DISHES = [
  dish('eggsTomatoBread', morning, 430, 23, ['egg', 'gluten']),
  dish('bissara', morning, 400, 22),
  dish('oatsBananaMilk', morning, 430, 18, ['gluten', 'dairy']),
  dish('yogurtFruitAlmonds', morning, 390, 25, ['dairy', 'nuts']),
  dish('baghrirCheese', morning, 450, 20, ['gluten', 'dairy']),
  dish('chickpeaPotatoSalad', morning, 420, 16),
  dish('chickenTagine', ['lunch'], 560, 43, ['meat']),
  dish('sardinesRiceSalad', ['lunch'], 580, 39, ['fish']),
  dish('lentilsCarrots', ['lunch'], 510, 28),
  dish('veggieCouscous', ['lunch'], 560, 21, ['gluten']),
  dish('keftaEggTagine', ['lunch'], 610, 41, ['meat', 'egg']),
  dish('loubia', ['lunch'], 520, 27),
  dish('chickenRiceSalad', ['lunch'], 590, 45, ['meat']),
  dish('tunaPotatoEgg', ['lunch'], 500, 37, ['fish', 'egg']),
  dish('veggieOmelette', ['dinner'], 410, 27, ['egg']),
  dish('brochettesZaalouk', ['dinner'], 460, 43, ['meat']),
  dish('chermoulaFish', ['dinner'], 440, 40, ['fish']),
  dish('lentilSoup', ['dinner'], 390, 23),
  dish('chickpeaSpinach', ['dinner'], 420, 20),
  dish('turkeySandwich', ['dinner'], 460, 35, ['meat', 'gluten']),
  dish('hariraDatesEgg', ['ftour'], 560, 27, ['meat', 'gluten', 'egg']),
  dish('chickenSoupDates', ['ftour'], 540, 38, ['meat']),
  dish('lentilHariraDates', ['ftour'], 520, 24),
  dish('bissaraDatesFruit', ['ftour'], 530, 23),
  dish('datesAlmonds', snack, 200, 5, ['nuts']),
  dish('yogurtFruit', snack, 190, 12, ['dairy']),
  dish('boiledEggsOrange', snack, 210, 13, ['egg']),
  dish('roastedChickpeas', snack, 200, 10),
  dish('hummusVeg', snack, 190, 8),
  dish('jbenCucumber', snack, 180, 12, ['dairy']),
] as const satisfies readonly Dish[];

export const dishById = (id: string | undefined): Dish | undefined =>
  DISHES.find((candidate) => candidate.id === id);

export const dishesFor = (slot: Slot, avoid: readonly Avoid[]): Dish[] =>
  (DISHES as readonly Dish[]).filter(
    (candidate) =>
      candidate.slots.includes(slot) && !candidate.contains.some((item) => avoid.includes(item)),
  );
