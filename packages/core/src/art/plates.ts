import type { DISHES } from '../dishes';
import { add, blob, box, heading, line, oval, type Point, type Shape } from './shapes';

/** Food seen from above, 120 by 120. */
export const PLATE_SIZE = 120;
const MIDDLE: Point = [60, 60];

/** Always the same scatter for the same seed: a dish must not change between two looks. */
function dice(seed: number) {
  let state = seed * 7919 + 17;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}
/** Points spread evenly over a disc, slightly shaken. */
function spread(at: Point, radius: number, count: number, seed: number): [Point, number][] {
  const roll = dice(seed);
  return Array.from({ length: count }, (_, i) => {
    const r = radius * Math.sqrt((i + 0.5) / count);
    const angle = i * 137.5 + roll() * 30;
    return [add(at, heading(angle), r), roll() * 180];
  });
}
/** An uneven round heap. */
function heap(at: Point, rx: number, ry: number, seed: number, turn = 0): string {
  const roll = dice(seed);
  const points = Array.from({ length: 11 }, (_, i): Point => {
    const [c, s] = heading((i * 360) / 11);
    const [ct, st] = heading(turn);
    const wobble = 0.92 + roll() * 0.14;
    const [x, y] = [c * rx * wobble, s * ry * wobble];
    return [at[0] + x * ct - y * st, at[1] + x * st + y * ct];
  });
  return blob(points);
}
const f = (d: string, fill: string): Shape => ({ d, fill });
const s = (d: string, stroke: string, width: number): Shape => ({ d, stroke, width });

/** Many small pieces, as one path per colour: a plate stays quick to draw. */
const byColor = (
  pieces: [Point, number][],
  colors: string[],
  draw: (at: Point, turn: number) => string,
): Shape[] =>
  colors.map((color, c) => ({
    d: pieces
      .filter((_, i) => i % colors.length === c)
      .map(([at, turn]) => draw(at, turn))
      .join(''),
    fill: color,
  }));

/* What the food is served in. */
const shadow = f(oval([60, 63], 55), '#210a2e22');
const plate = [
  shadow,
  f(oval(MIDDLE, 55), '#ffffff'),
  s(oval(MIDDLE, 54), '#e4dbe8', 1.5),
  f(oval(MIDDLE, 41), '#f6f1f7'),
];
const rimmed =
  (rim: string, edge: string, inside: string) =>
  (food: string): Shape[] => [
    shadow,
    f(oval(MIDDLE, 55), rim),
    s(oval(MIDDLE, 51), edge, 2),
    f(oval(MIDDLE, 45), inside),
    f(oval([60, 61], 43), food),
  ];
const bowl = rimmed('#ffffff', '#3f6fb0', '#dfe6ee');
const tagine = rimmed('#b5532c', '#d9825a', '#8c3d1e');
/** A smaller bowl or dish, next to something else. */
const cup = (at: Point, r: number, food: string): Shape[] => [
  f(oval(add(at, [0, 2]), r), '#210a2e22'),
  f(oval(at, r), '#ffffff'),
  s(oval(at, r - 1), '#3f6fb0', 1.4),
  f(oval(at, r - 4), food),
];

/* What is on it. */
const crumbs = (
  at: Point,
  r: number,
  count: number,
  size: number,
  colors: string[],
  seed: number,
) => byColor(spread(at, r, count, seed), colors, (p, turn) => oval(p, size, size * 0.78, turn));
const oil = (at: Point, r: number) => [
  s(
    `M${at[0] - r} ${at[1]}q${r * 0.4} ${-r} ${r} ${-r * 0.35}t${r * 0.9} ${r * 0.2}`,
    '#c9b43a',
    3,
  ),
];
const herbs = (at: Point, r: number, count: number, seed: number): Shape[] =>
  spread(at, r, count, seed).flatMap(([p, turn]) => [
    f(oval(p, 2.8, 1.5, turn), '#4f8f3a'),
    f(oval(add(p, heading(turn + 60), 2.4), 2.4, 1.3, turn + 70), '#6bab4c'),
  ]);
const salad = (at: Point, r: number, seed: number): Shape[] => [
  ...spread(at, r * 0.72, 8, seed).map(([p], i) =>
    f(heap(p, r * 0.42, r * 0.34, seed + i, i * 47), ['#5f9e3f', '#7db955', '#93c96a'][i % 3]!),
  ),
  ...spread(at, r * 0.6, 3, seed + 5).flatMap(([p]) => tomato(p, r * 0.26)),
  ...spread(add(at, [3, 2]), r * 0.55, 3, seed + 9).map(([p, turn]) =>
    s(oval(p, r * 0.2, r * 0.13, turn), '#b85c93', 1.4),
  ),
];
const tomato = (at: Point, r: number): Shape[] => [
  f(oval(at, r), '#d63d2e'),
  f(oval(at, r * 0.78), '#ee6a53'),
  ...[0, 120, 240].map((a) =>
    f(oval(add(at, heading(a), r * 0.42), r * 0.27, r * 0.18, a), '#f9b28f'),
  ),
];
const cucumber = (at: Point, r: number): Shape[] => [
  f(oval(at, r), '#3f7f37'),
  f(oval(at, r * 0.84), '#d3ebb0'),
  ...[0, 60, 120, 180, 240, 300].map((a) =>
    f(oval(add(at, heading(a), r * 0.4), r * 0.13, r * 0.07, a), '#a9cf82'),
  ),
];
const boiledEgg = (at: Point, turn = 0, size = 11): Shape[] => [
  f(oval(add(at, [0, 1.5]), size * 1.18, size * 0.92, turn), '#210a2e22'),
  f(oval(at, size * 1.18, size * 0.92, turn), '#ffffff'),
  s(oval(at, size * 1.13, size * 0.87, turn), '#ebe3dc', 1),
  f(oval(add(at, heading(turn), size * 0.14), size * 0.55), '#f3a81f'),
  f(oval(add(at, [-1.5, -1.5]), size * 0.2), '#f9cd6a'),
];
const friedEgg = (at: Point, seed: number, size = 14): Shape[] => [
  f(heap(at, size, size * 0.9, seed), '#fffdf8'),
  s(heap(at, size, size * 0.9, seed), '#eadfce', 1),
  f(oval(at, size * 0.42), '#f3a81f'),
  f(oval(add(at, [-1.5, -1.8]), size * 0.14), '#fbdc8e'),
];
const bread = (at: Point, r: number, turn: number): Shape[] => {
  const wedge = (size: number): string => {
    const [a, b] = [add(at, heading(turn), size), add(at, heading(turn + 95), size)];
    return `M${at[0]} ${at[1]}L${a[0]} ${a[1]}A${size} ${size} 0 0 1 ${b[0]} ${b[1]}Z`;
  };
  return [
    { d: wedge(r), fill: '#b9793a', stroke: '#b9793a', width: 5 },
    { d: wedge(r - 4), fill: '#dca765', stroke: '#dca765', width: 3 },
    ...spread(add(at, heading(turn + 47), r * 0.58), r * 0.28, 7, r + turn).map(([p, a]) =>
      f(oval(p, 1.5, 0.8, a), '#a4672f'),
    ),
  ];
};
const date = (at: Point, turn: number): Shape[] => [
  f(oval(add(at, [0.5, 1.5]), 9.5, 5.4, turn), '#210a2e33'),
  f(oval(at, 9.5, 5.4, turn), '#5e2b17'),
  s(line(add(at, heading(turn), -5), add(at, heading(turn), 4)), '#8c4a2a', 1.5),
  f(oval(add(at, heading(turn), 8.6), 1.5), '#c98a4b'),
];
const almond = (at: Point, turn: number): Shape[] => [
  f(oval(at, 6.4, 3.7, turn), '#a9632f'),
  s(line(add(at, heading(turn), -3.4), add(at, heading(turn), 3.4)), '#c98850', 1.1),
];
const orange = (at: Point, r: number): Shape[] => [
  f(oval(at, r), '#f08a1d'),
  f(oval(at, r * 0.88), '#fde2b5'),
  ...Array.from({ length: 8 }, (_, i) =>
    f(oval(add(at, heading(i * 45), r * 0.47), r * 0.33, r * 0.16, i * 45), '#f7a53a'),
  ),
];
const banana = (at: Point): Shape[] => [
  f(oval(at, 7), '#f2d675'),
  f(oval(at, 5.8), '#fbf0bf'),
  ...[30, 150, 270].map((a) => f(oval(add(at, heading(a), 1.7), 0.9, 0.6), '#a98b4a')),
];
const strawberry = (at: Point, turn: number): Shape[] => {
  const tip = add(at, heading(turn), 8);
  return [
    f(
      blob([
        add(at, heading(turn + 90), 5.5),
        tip,
        add(at, heading(turn - 90), 5.5),
        add(at, heading(turn), -5),
      ]),
      '#dc3545',
    ),
    f(oval(add(at, heading(turn), 0.5), 2.6, 3.4, turn), '#f28b8b'),
    f(oval(add(at, heading(turn), -5), 1.6, 4, turn), '#5b9b3e'),
  ];
};
const berries = (at: Point, r: number, count: number, seed: number) =>
  spread(at, r, count, seed).flatMap(([p]) => [
    f(oval(p, 3.5), '#41528f'),
    f(oval(add(p, [-0.8, -0.8]), 1.2), '#8391c7'),
  ]);
const olive = (at: Point, color = '#7a8b2f'): Shape[] => [
  f(oval(at, 4.4, 3.6, 20), color),
  f(oval(at, 1.3), '#3d4715'),
];
const lemon = (at: Point, r: number): Shape[] => [
  f(oval(at, r), '#edc91f'),
  f(oval(at, r * 0.8), '#fbf0a5'),
  ...[0, 60, 120, 180, 240, 300].map((a) =>
    f(oval(add(at, heading(a), r * 0.42), r * 0.28, r * 0.13, a), '#f3da55'),
  ),
];
const drumstick = (at: Point, turn: number, size = 1): Shape[] => {
  const p = (along: number, side: number) =>
    add(add(at, heading(turn), along * size), heading(turn + 90), side * size);
  return [
    s(line(p(14, 0), p(26, 0)), '#f3e6d2', 5 * size),
    f(oval(p(27, -2.4), 3.2 * size), '#f3e6d2'),
    f(oval(p(27, 2.4), 3.2 * size), '#f3e6d2'),
    f(
      blob([p(-15, 0), p(-9, -11), p(4, -9.5), p(17, -3.5), p(18, 3.5), p(4, 9.5), p(-9, 11)]),
      '#c0752c',
    ),
    f(blob([p(-11, -2), p(-6, -8), p(5, -6.5), p(12, -2.5), p(2, -2)]), '#e09a48'),
  ];
};
const slices = (at: Point, turn: number, count: number, out: string, inside: string): Shape[] =>
  Array.from({ length: count }, (_, i) => {
    const p = add(at, heading(turn), (i - (count - 1) / 2) * 8.5);
    return [f(oval(p, 6, 13, turn + 8), out), f(oval(add(p, [0.8, 0]), 4.2, 11, turn + 8), inside)];
  }).flat();
const sardine = (at: Point, turn: number): Shape[] => {
  const p = (along: number, side: number) =>
    add(add(at, heading(turn), along), heading(turn + 90), side);
  return [
    f(
      blob([
        p(21, 0),
        p(12, -5.5),
        p(-8, -5),
        p(-19, -1.4),
        p(-27, -6),
        p(-25, 0),
        p(-27, 6),
        p(-19, 1.4),
        p(-8, 5),
        p(12, 5.5),
      ]),
      '#7f93a3',
    ),
    f(blob([p(17, 1), p(8, 0), p(-10, 0), p(-16, 1), p(-6, 4), p(10, 4.4)]), '#cfdbe2'),
    ...[-6, 0, 6].map((x) => s(line(p(x - 2, -4), p(x + 1, 3)), '#4c5c68', 1.4)),
    f(oval(p(15.5, -1.5), 1.3), '#22303a'),
  ];
};
const fillet = (at: Point, turn: number): Shape[] => {
  const p = (along: number, side: number) =>
    add(add(at, heading(turn), along), heading(turn + 90), side);
  return [
    f(
      blob([p(27, 0), p(16, -11), p(-6, -12), p(-24, -7), p(-26, 5), p(-8, 11), p(15, 10)]),
      '#efe0c8',
    ),
    f(
      blob([p(23, 0), p(14, -8), p(-6, -9), p(-20, -5), p(-22, 3), p(-7, 7.5), p(13, 7)]),
      '#a9b04c',
    ),
    ...spread(at, 15, 11, turn + 3).map(([q, a]) =>
      f(oval(q, 2, 1.2, a), a > 90 ? '#c8472f' : '#5f8a2f'),
    ),
  ];
};
const skewer = (at: Point, turn: number): Shape[] => {
  const p = (along: number) => add(at, heading(turn), along);
  return [
    s(line(p(-33), p(33)), '#b7a58c', 2.4),
    ...[-20, -7, 6, 19].flatMap((x) => [
      f(box(p(x), 11.5, 13, 3.5, turn), '#b5692a'),
      f(box(add(p(x), [-0.6, -1.4]), 8, 6, 2.5, turn), '#dc9a4e'),
    ]),
    ...[-13.5, -0.5, 12.5].map((x) => f(box(p(x), 2.6, 12, 1, turn), '#c93f35')),
  ];
};
const kefta = (at: Point, r = 8): Shape[] => [
  f(oval(add(at, [0, 1]), r), '#4c2314'),
  f(oval(at, r), '#7a3f25'),
  f(oval(add(at, [-2, -2.4]), r * 0.45, r * 0.32, -30), '#a3623f'),
];
const carrot = (at: Point, r = 5.5): Shape[] => [
  f(oval(at, r), '#e6751d'),
  f(oval(at, r * 0.62), '#f59a45'),
];
const potato = (at: Point, turn: number, r = 8): Shape[] => [
  f(box(at, r * 2, r * 1.6, 4, turn), '#e2b94f'),
  f(box(add(at, [-0.8, -1]), r * 1.4, r, 3, turn), '#f3d984'),
];
const stick = (at: Point, turn: number, length: number, color: string, tone: string): Shape[] => [
  s(line(add(at, heading(turn), -length / 2), add(at, heading(turn), length / 2)), color, 7),
  s(
    line(add(at, heading(turn), 2 - length / 2), add(at, heading(turn), length / 2 - 2)),
    tone,
    2.6,
  ),
];
const RICE = ['#ffffff', '#f3ead6', '#fbf6ea'];
const rice = (at: Point, r: number, seed: number): Shape[] => [
  f(heap(at, r, r * 0.92, seed), '#efe5cf'),
  ...byColor(spread(at, r * 0.86, 60, seed), RICE, (p, turn) => oval(p, 2.7, 1.1, turn)),
];
const CHICKPEAS = ['#d9a951', '#e7bf70', '#cf9a41'];
const LENTILS = ['#7d5228', '#96662f', '#684220'];
const BEANS = ['#f5e6c8', '#ead4aa', '#fbf1dc'];

/** Dates and a small extra on a table, next to the bowl that breaks the fast. */
const ftour = (soup: string, ...extra: Shape[]): Shape[] => [
  shadow,
  f(oval(MIDDLE, 55), '#efe4f4'),
  s(oval(MIDDLE, 53), '#d9c8e2', 1.5),
  ...cup([48, 50], 33, soup),
  ...date([88, 76], 60),
  ...date([76, 90], 25),
  ...date([92, 58], 95),
  ...extra,
];
const each = <T>(items: readonly T[], draw: (item: T, i: number) => Shape[]) => items.flatMap(draw);

const PLATES: Record<(typeof DISHES)[number]['id'], () => Shape[]> = {
  eggsTomatoBread: () => [
    ...plate,
    f(heap([54, 56], 30, 26, 3), '#d9533a'),
    ...crumbs([54, 56], 26, 16, 3.4, ['#ea7a5f', '#c23f29'], 4),
    ...friedEgg([45, 50], 5),
    ...friedEgg([64, 64], 8),
    ...herbs([54, 56], 22, 5, 2),
    ...bread([84, 96], 32, 215),
  ],
  bissara: () => [
    ...bowl('#a9b25a'),
    f(heap([60, 61], 34, 33, 6), '#b7bf68'),
    ...oil([56, 60], 22),
    ...crumbs([64, 62], 24, 14, 1.3, ['#b5472a', '#7d5a26'], 9),
  ],
  oatsBananaMilk: () => [
    ...bowl('#f1e2c6'),
    ...crumbs(MIDDLE, 39, 70, 3, ['#e2c797', '#ecd8b0', '#d6b781'], 5),
    ...each(
      [
        [44, 46],
        [56, 40],
        [69, 43],
        [50, 57],
      ] as Point[],
      banana,
    ),
    ...crumbs([66, 58], 16, 10, 1, ['#8a5529'], 7),
  ],
  yogurtFruitAlmonds: () => [
    ...bowl('#fdfbf6'),
    s('M36 70q14 14 30 8t22-14', '#efe8dc', 4),
    ...strawberry([46, 46], 70),
    ...strawberry([60, 42], 110),
    ...strawberry([50, 60], 30),
    ...berries([72, 50], 9, 6, 4),
    ...each(
      [
        [70, 70],
        [60, 76],
        [79, 66],
      ] as Point[],
      (p, i) => almond(p, 20 + i * 55),
    ),
  ],
  baghrirCheese: () => [
    ...plate,
    f(oval([56, 60], 34), '#d79a45'),
    f(oval([56, 60], 32), '#f0c878'),
    ...spread([56, 60], 29, 62, 3).map(([p], i) => f(oval(p, i % 3 ? 1.2 : 1.8), '#c98f42')),
    s('M36 58q10-14 20-2t20-6M42 72q12-8 26 0', '#e08a12', 3.4),
    f(heap([80, 80], 15, 12, 4), '#ffffff'),
    s(heap([80, 80], 15, 12, 4), '#e6ddea', 1.2),
    ...herbs([80, 80], 5, 2, 6),
  ],
  chickpeaPotatoSalad: () => [
    ...plate,
    f(heap(MIDDLE, 36, 33, 9), '#eed9a0'),
    ...spread(MIDDLE, 29, 9, 11).flatMap(([p, turn]) => potato(p, turn, 6.5)),
    ...crumbs(MIDDLE, 33, 24, 4, CHICKPEAS, 6),
    ...herbs(MIDDLE, 28, 9, 3),
    ...spread(MIDDLE, 26, 5, 8).map(([p, turn]) => s(oval(p, 5, 3, turn), '#b85c93', 1.5)),
  ],
  chickenTagine: () => [
    ...tagine('#d68b2b'),
    ...crumbs(MIDDLE, 36, 20, 4.5, ['#e6a647', '#c97c22'], 5),
    ...drumstick([50, 52], 35, 1.15),
    ...drumstick([68, 74], 200, 1),
    ...lemon([80, 48], 9),
    ...lemon([36, 74], 8),
    ...each(
      [
        [64, 36],
        [88, 64],
        [52, 86],
        [34, 56],
      ] as Point[],
      (p) => olive(p),
    ),
    ...herbs(MIDDLE, 30, 7, 7),
  ],
  sardinesRiceSalad: () => [
    ...plate,
    ...rice([42, 74], 21, 4),
    ...salad([82, 76], 19, 6),
    ...sardine([56, 34], 8),
    ...sardine([64, 47], 8),
    ...lemon([89, 53], 7.5),
  ],
  lentilsCarrots: () => [
    ...bowl('#7a4a22'),
    ...crumbs(MIDDLE, 40, 95, 2.9, LENTILS, 4),
    ...spread(MIDDLE, 30, 9, 7).flatMap(([p]) => carrot(p)),
    ...herbs(MIDDLE, 28, 7, 5),
  ],
  veggieCouscous: () => [
    ...tagine('#edc873'),
    ...crumbs(MIDDLE, 41, 130, 1.5, ['#f7dd97', '#dcb155', '#fbeab8'], 3),
    ...stick([48, 48], 60, 30, '#e6751d', '#f59a45'),
    ...stick([72, 50], 115, 30, '#5f9e3f', '#a7d17c'),
    ...stick([60, 78], 5, 30, '#e6751d', '#f59a45'),
    ...stick([42, 68], 130, 22, '#eee3cd', '#fffaf0'),
    ...stick([79, 70], 60, 22, '#e2a22c', '#f5c863'),
    ...crumbs([60, 62], 15, 15, 3.8, CHICKPEAS, 8),
  ],
  keftaEggTagine: () => [
    ...tagine('#c5402a'),
    ...crumbs(MIDDLE, 38, 26, 4, ['#d85a3f', '#ab3220'], 5),
    ...each(
      [
        [40, 44],
        [58, 33],
        [80, 42],
        [87, 62],
        [74, 82],
        [50, 86],
        [34, 68],
      ] as Point[],
      (p) => kefta(p),
    ),
    ...friedEgg([61, 60], 5, 15),
    ...herbs(MIDDLE, 34, 8, 4),
  ],
  loubia: () => [
    ...bowl('#cf5a33'),
    ...byColor(spread(MIDDLE, 37, 38, 6), BEANS, (p, turn) => oval(p, 5.4, 3.3, turn)),
    ...herbs(MIDDLE, 30, 9, 3),
  ],
  chickenRiceSalad: () => [
    ...plate,
    ...rice([42, 72], 23, 7),
    ...salad([82, 74], 20, 3),
    ...slices([60, 37], 4, 5, '#c0752c', '#f3dcb4'),
  ],
  tunaPotatoEgg: () => [
    ...plate,
    ...salad([60, 62], 36, 4),
    ...each(
      [
        [38, 48],
        [50, 80],
        [84, 70],
      ] as Point[],
      (p, i) => potato(p, i * 50, 7.5),
    ),
    ...crumbs([62, 58], 14, 16, 5, ['#d9a08a', '#e8bba6', '#c78a73'], 6),
    ...boiledEgg([80, 44], 30),
    ...boiledEgg([36, 68], 110),
    ...each(
      [
        [56, 36],
        [70, 84],
      ] as Point[],
      (p) => olive(p, '#4a3348'),
    ),
  ],
  veggieOmelette: () => [
    ...plate,
    f('M22 62A34 30 0 0 1 88 50Q84 62 60 68T22 62Z', '#d99a24'),
    f('M26 59A30 26 0 0 1 84 49Q78 58 58 63T26 59Z', '#f6cb57'),
    ...crumbs([54, 47], 20, 12, 2.6, ['#d63d2e', '#5f9e3f', '#e6751d'], 5),
    ...salad([68, 82], 19, 8),
  ],
  brochettesZaalouk: () => [
    ...plate,
    ...skewer([58, 38], -10),
    ...skewer([62, 54], -10),
    f(heap([44, 80], 20, 14, 5), '#8f4a2f'),
    ...crumbs([44, 80], 14, 16, 3, ['#a85a35', '#74371f', '#c4653d'], 3),
    ...herbs([44, 80], 10, 3, 5),
    ...each(
      [
        [76, 78],
        [86, 68],
        [72, 92],
      ] as Point[],
      (p) => tomato(p, 7),
    ),
  ],
  chermoulaFish: () => [
    ...plate,
    ...fillet([56, 44], -12),
    ...each(
      [
        [36, 74],
        [52, 82],
        [44, 66],
      ] as Point[],
      (p) => carrot(p, 6.5),
    ),
    ...each(
      [
        [70, 80],
        [84, 68],
      ] as Point[],
      (p, i) => stick(p, 40 + i * 70, 18, '#5f9e3f', '#d3ebb0'),
    ),
    ...each(
      [
        [64, 68],
        [86, 82],
      ] as Point[],
      (p) => tomato(p, 7),
    ),
    ...lemon([90, 48], 8),
  ],
  lentilSoup: () => [
    ...bowl('#b9702f'),
    f(heap([60, 61], 35, 34, 4), '#c47c38'),
    ...crumbs(MIDDLE, 34, 26, 2.6, LENTILS, 8),
    ...oil([58, 58], 18),
    ...herbs(MIDDLE, 20, 5, 6),
  ],
  chickpeaSpinach: () => [
    ...bowl('#3f6f2f'),
    ...spread(MIDDLE, 34, 20, 5).map(([p, turn], i) =>
      f(heap(p, 9, 6, i + 2, turn), ['#4d8538', '#376029', '#639c49'][i % 3]!),
    ),
    ...crumbs(MIDDLE, 35, 30, 4.3, CHICKPEAS, 7),
  ],
  turkeySandwich: () => [
    ...plate,
    ...each(
      [
        [46, 46],
        [70, 72],
      ] as Point[],
      (p) => [
        f(box(add(p, [0, 6]), 50, 24, 8, -28), '#7a4a22'),
        f(box(add(p, [0, 3]), 52, 20, 7, -28), '#7db955'),
        f(box(add(p, [0, 0.5]), 48, 18, 6, -28), '#e0584a'),
        f(box(add(p, [0, -1.5]), 50, 18, 6, -28), '#f0cbb4'),
        f(box(add(p, [0, -5]), 50, 22, 9, -28), '#96602c'),
        f(box(add(p, [0, -6.5]), 44, 16, 7, -28), '#b67c42'),
        ...spread(add(p, [0, -6.5]), 10, 9, 5).map(([q, a]) => f(oval(q, 1.5, 0.8, a), '#ecd3a5')),
      ],
    ),
  ],
  hariraDatesEgg: () => [
    ...ftour(
      '#c65a2e',
      ...crumbs([48, 50], 25, 14, 3, CHICKPEAS, 5),
      ...crumbs([48, 50], 24, 14, 2, LENTILS, 9),
      ...herbs([48, 50], 20, 6, 4),
    ),
    ...boiledEgg([44, 94], 10, 10),
  ],
  chickenSoupDates: () => [
    ...ftour(
      '#e6b95c',
      ...crumbs([48, 50], 22, 9, 5, ['#f6e3c2', '#e9cc9b'], 5),
      ...each(
        [
          [38, 42],
          [58, 60],
          [54, 38],
        ] as Point[],
        (p) => carrot(p, 4),
      ),
      ...herbs([48, 50], 20, 6, 3),
    ),
    ...salad([46, 95], 12, 3),
  ],
  lentilHariraDates: () =>
    ftour(
      '#a85f2a',
      ...crumbs([48, 50], 26, 34, 2.4, LENTILS, 5),
      ...crumbs([48, 50], 22, 9, 3.6, CHICKPEAS, 8),
      ...herbs([48, 50], 20, 5, 4),
      ...lemon([46, 96], 9),
    ),
  bissaraDatesFruit: () => [
    ...ftour('#adb65f', ...oil([46, 50], 15), ...crumbs([50, 52], 15, 8, 1.2, ['#b5472a'], 9)),
    ...orange([46, 96], 11),
  ],
  datesAlmonds: () => [
    ...plate,
    ...each(
      [
        [42, 46],
        [52, 62],
        [40, 70],
        [58, 42],
      ] as Point[],
      (p, i) => date(p, 30 + i * 48),
    ),
    ...spread([76, 68], 14, 9, 4).flatMap(([p, turn]) => almond(p, turn)),
  ],
  yogurtFruit: () => [
    ...bowl('#fdfbf6'),
    s('M36 72q14 12 30 6t22-14', '#efe8dc', 4),
    ...each(
      [
        [44, 48],
        [54, 40],
      ] as Point[],
      banana,
    ),
    ...strawberry([68, 46], 80),
    ...strawberry([54, 58], 40),
    ...berries([76, 62], 9, 6, 3),
  ],
  boiledEggsOrange: () => [
    ...plate,
    ...boiledEgg([44, 44], 20, 13),
    ...boiledEgg([42, 74], -20, 13),
    ...orange([80, 60], 18),
  ],
  roastedChickpeas: () => [
    ...bowl('#b5772c'),
    ...crumbs(MIDDLE, 38, 58, 4.8, ['#d08f35', '#e2ab56', '#b87526', '#eec07a'], 5),
    ...crumbs(MIDDLE, 34, 20, 0.9, ['#a5341d'], 3),
  ],
  hummusVeg: () => [
    ...plate,
    ...cup([48, 54], 26, '#e6cf9d'),
    s('M36 56q6-14 16-8t8 10q-6 10-16 4', '#d6b878', 3),
    ...oil([48, 54], 9),
    ...stick([84, 42], 60, 26, '#e6751d', '#f59a45'),
    ...stick([90, 58], 75, 26, '#e6751d', '#f59a45'),
    ...stick([80, 78], 40, 26, '#5f9e3f', '#d3ebb0'),
    ...stick([68, 88], 25, 26, '#c93f35', '#ea7a5f'),
  ],
  jbenCucumber: () => [
    ...plate,
    f(oval([48, 53], 22), '#210a2e22'),
    f(oval([48, 50], 22), '#ffffff'),
    s(oval([48, 50], 21), '#e6ddea', 1.4),
    ...[-12, -4, 4, 12].map((y) => s(line([32, 50 + y], [64, 50 + y]), '#efe8f1', 1.6)),
    ...herbs([48, 50], 8, 3, 4),
    ...each(
      [
        [80, 46],
        [84, 62],
        [76, 76],
        [61, 83],
        [45, 84],
      ] as Point[],
      (p) => cucumber(p, 9),
    ),
  ],
};

/** A dish without a drawing is an empty plate. */
export const drawDish = (id: string): Shape[] => PLATES[id as keyof typeof PLATES]?.() ?? plate;
