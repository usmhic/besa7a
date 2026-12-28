import type { DISHES, ExerciseId } from '@besa7a/core';

// Written by scripts/pictures/pack.mjs.

export const SHEET = { ratio: 480 / 381, columns: 5, rows: 4 };

interface Movement {
  still: number;
  /** All positions in one picture, row by row. */
  sheet: number;
  frames: number;
  /** Goes round instead of there and back. */
  loop: boolean;
}

export const MOVE_PICTURES: Record<ExerciseId, Movement> = {
  chairSquat: {
    still: require('../../assets/exercises/chairSquat.webp'),
    sheet: require('../../assets/exercises/chairSquat-moves.webp'),
    frames: 20,
    loop: false,
  },
  squat: {
    still: require('../../assets/exercises/squat.webp'),
    sheet: require('../../assets/exercises/squat-moves.webp'),
    frames: 20,
    loop: false,
  },
  splitSquat: {
    still: require('../../assets/exercises/splitSquat.webp'),
    sheet: require('../../assets/exercises/splitSquat-moves.webp'),
    frames: 20,
    loop: false,
  },
  legPress: {
    still: require('../../assets/exercises/legPress.webp'),
    sheet: require('../../assets/exercises/legPress-moves.webp'),
    frames: 20,
    loop: false,
  },
  gobletSquat: {
    still: require('../../assets/exercises/gobletSquat.webp'),
    sheet: require('../../assets/exercises/gobletSquat-moves.webp'),
    frames: 20,
    loop: false,
  },
  wallPushup: {
    still: require('../../assets/exercises/wallPushup.webp'),
    sheet: require('../../assets/exercises/wallPushup-moves.webp'),
    frames: 20,
    loop: false,
  },
  kneePushup: {
    still: require('../../assets/exercises/kneePushup.webp'),
    sheet: require('../../assets/exercises/kneePushup-moves.webp'),
    frames: 20,
    loop: false,
  },
  pushup: {
    still: require('../../assets/exercises/pushup.webp'),
    sheet: require('../../assets/exercises/pushup-moves.webp'),
    frames: 20,
    loop: false,
  },
  chestPress: {
    still: require('../../assets/exercises/chestPress.webp'),
    sheet: require('../../assets/exercises/chestPress-moves.webp'),
    frames: 20,
    loop: false,
  },
  dumbbellBench: {
    still: require('../../assets/exercises/dumbbellBench.webp'),
    sheet: require('../../assets/exercises/dumbbellBench-moves.webp'),
    frames: 20,
    loop: false,
  },
  backpackRow: {
    still: require('../../assets/exercises/backpackRow.webp'),
    sheet: require('../../assets/exercises/backpackRow-moves.webp'),
    frames: 20,
    loop: false,
  },
  seatedRow: {
    still: require('../../assets/exercises/seatedRow.webp'),
    sheet: require('../../assets/exercises/seatedRow-moves.webp'),
    frames: 20,
    loop: false,
  },
  latPulldown: {
    still: require('../../assets/exercises/latPulldown.webp'),
    sheet: require('../../assets/exercises/latPulldown-moves.webp'),
    frames: 20,
    loop: false,
  },
  gluteBridge: {
    still: require('../../assets/exercises/gluteBridge.webp'),
    sheet: require('../../assets/exercises/gluteBridge-moves.webp'),
    frames: 20,
    loop: false,
  },
  singleLegBridge: {
    still: require('../../assets/exercises/singleLegBridge.webp'),
    sheet: require('../../assets/exercises/singleLegBridge-moves.webp'),
    frames: 20,
    loop: false,
  },
  romanianDeadlift: {
    still: require('../../assets/exercises/romanianDeadlift.webp'),
    sheet: require('../../assets/exercises/romanianDeadlift-moves.webp'),
    frames: 20,
    loop: false,
  },
  backpackPress: {
    still: require('../../assets/exercises/backpackPress.webp'),
    sheet: require('../../assets/exercises/backpackPress-moves.webp'),
    frames: 20,
    loop: false,
  },
  shoulderPress: {
    still: require('../../assets/exercises/shoulderPress.webp'),
    sheet: require('../../assets/exercises/shoulderPress-moves.webp'),
    frames: 20,
    loop: false,
  },
  stepUp: {
    still: require('../../assets/exercises/stepUp.webp'),
    sheet: require('../../assets/exercises/stepUp-moves.webp'),
    frames: 20,
    loop: false,
  },
  reverseLunge: {
    still: require('../../assets/exercises/reverseLunge.webp'),
    sheet: require('../../assets/exercises/reverseLunge-moves.webp'),
    frames: 20,
    loop: false,
  },
  deadBug: {
    still: require('../../assets/exercises/deadBug.webp'),
    sheet: require('../../assets/exercises/deadBug-moves.webp'),
    frames: 20,
    loop: false,
  },
  plank: {
    still: require('../../assets/exercises/plank.webp'),
    sheet: require('../../assets/exercises/plank-moves.webp'),
    frames: 8,
    loop: false,
  },
  briskWalk: {
    still: require('../../assets/exercises/briskWalk.webp'),
    sheet: require('../../assets/exercises/briskWalk-moves.webp'),
    frames: 16,
    loop: true,
  },
  easyWalk: {
    still: require('../../assets/exercises/easyWalk.webp'),
    sheet: require('../../assets/exercises/easyWalk-moves.webp'),
    frames: 16,
    loop: true,
  },
  catCow: {
    still: require('../../assets/exercises/catCow.webp'),
    sheet: require('../../assets/exercises/catCow-moves.webp'),
    frames: 20,
    loop: false,
  },
  hipStretch: {
    still: require('../../assets/exercises/hipStretch.webp'),
    sheet: require('../../assets/exercises/hipStretch-moves.webp'),
    frames: 20,
    loop: false,
  },
  calmBreathing: {
    still: require('../../assets/exercises/calmBreathing.webp'),
    sheet: require('../../assets/exercises/calmBreathing-moves.webp'),
    frames: 12,
    loop: false,
  },
};

export const DISH_PICTURES: Record<(typeof DISHES)[number]['id'], number> = {
  eggsTomatoBread: require('../../assets/dishes/eggsTomatoBread.webp'),
  bissara: require('../../assets/dishes/bissara.webp'),
  oatsBananaMilk: require('../../assets/dishes/oatsBananaMilk.webp'),
  yogurtFruitAlmonds: require('../../assets/dishes/yogurtFruitAlmonds.webp'),
  baghrirCheese: require('../../assets/dishes/baghrirCheese.webp'),
  chickpeaPotatoSalad: require('../../assets/dishes/chickpeaPotatoSalad.webp'),
  chickenTagine: require('../../assets/dishes/chickenTagine.webp'),
  sardinesRiceSalad: require('../../assets/dishes/sardinesRiceSalad.webp'),
  lentilsCarrots: require('../../assets/dishes/lentilsCarrots.webp'),
  veggieCouscous: require('../../assets/dishes/veggieCouscous.webp'),
  keftaEggTagine: require('../../assets/dishes/keftaEggTagine.webp'),
  loubia: require('../../assets/dishes/loubia.webp'),
  chickenRiceSalad: require('../../assets/dishes/chickenRiceSalad.webp'),
  tunaPotatoEgg: require('../../assets/dishes/tunaPotatoEgg.webp'),
  veggieOmelette: require('../../assets/dishes/veggieOmelette.webp'),
  brochettesZaalouk: require('../../assets/dishes/brochettesZaalouk.webp'),
  chermoulaFish: require('../../assets/dishes/chermoulaFish.webp'),
  lentilSoup: require('../../assets/dishes/lentilSoup.webp'),
  chickpeaSpinach: require('../../assets/dishes/chickpeaSpinach.webp'),
  turkeySandwich: require('../../assets/dishes/turkeySandwich.webp'),
  hariraDatesEgg: require('../../assets/dishes/hariraDatesEgg.webp'),
  chickenSoupDates: require('../../assets/dishes/chickenSoupDates.webp'),
  lentilHariraDates: require('../../assets/dishes/lentilHariraDates.webp'),
  bissaraDatesFruit: require('../../assets/dishes/bissaraDatesFruit.webp'),
  datesAlmonds: require('../../assets/dishes/datesAlmonds.webp'),
  yogurtFruit: require('../../assets/dishes/yogurtFruit.webp'),
  boiledEggsOrange: require('../../assets/dishes/boiledEggsOrange.webp'),
  roastedChickpeas: require('../../assets/dishes/roastedChickpeas.webp'),
  hummusVeg: require('../../assets/dishes/hummusVeg.webp'),
  jbenCucumber: require('../../assets/dishes/jbenCucumber.webp'),
};
