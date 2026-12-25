import {
  add,
  between,
  blob,
  direction,
  distance,
  heading,
  mix,
  oval,
  type Point,
  type Shape,
} from './shapes';

/** The figure always stands on this colour, in light and dark mode alike. */
export const STAGE = '#3d1152';
export const INK = {
  near: '#efe4f4',
  far: '#a386b3',
  muscle: '#d3f34b',
  farMuscle: '#93a94a',
  gear: '#8661a0',
  gearDark: '#5f3a78',
  iron: '#ffffff',
};

export const MUSCLES = [
  'thighs',
  'glutes',
  'hamstrings',
  'chest',
  'back',
  'shoulders',
  'arms',
  'core',
  'hips',
] as const;
export type Muscle = (typeof MUSCLES)[number];

/**
 * A position, seen from the side, facing right. Only what matters is placed: hips, back, hands and
 * feet. Knees and elbows follow from the length of the limbs, so feet stay put while hips move.
 */
export interface Pose {
  hip: Point;
  /** Lean of the back in degrees: 0 upright, 90 face down, -90 on the back. */
  lean: number;
  hands: Point;
  feet: Point;
  /** The far arm and leg, when they do something else. */
  farHands?: Point;
  farFeet?: Point;
  /** Where the toes point: 0 right, 90 down. */
  toes?: number;
  farToes?: number;
  /** Rounds (+) or hollows (-) the back. */
  curve?: number;
  /** Bends the neck: + towards the chest. */
  nod?: number;
  /** Fills the belly with air. */
  breath?: number;
}

const UPPER_ARM = 27;
const FOREARM = 25;
const THIGH = 38;
const SHIN = 37;
export const TORSO = 46;
const DEPTH: Point = [5, -2];

/** Joints of two bones between two points, bent towards `side`. */
function joint(a: Point, b: Point, first: number, second: number, side: 1 | -1): Point {
  const reach = Math.min(distance(a, b), first + second - 0.01);
  const along = (first ** 2 - second ** 2 + reach ** 2) / (2 * reach);
  const out = Math.sqrt(Math.max(0, first ** 2 - along ** 2)) * side;
  const [dx, dy] = direction(a, b);
  return [a[0] + dx * along + dy * out, a[1] + dy * along - dx * out];
}

/** A limb or the trunk: a line with a thickness in front and behind at each step. */
type Slice = readonly [t: number, front: number, back: number];
function flesh(path: (t: number) => Point, slices: readonly Slice[], turn: 1 | -1): string {
  const front: Point[] = [];
  const back: Point[] = [];
  const normal = (t: number): Point => {
    const [dx, dy] = direction(path(t - 0.02), path(t + 0.02));
    return [dy * turn, -dx * turn];
  };
  for (const [t, f, b] of slices) {
    front.push(add(path(t), normal(t), f));
    back.unshift(add(path(t), normal(t), -b));
  }
  const cap = (slice: Slice, sign: 1 | -1): Point => {
    const along = direction(path(slice[0] - 0.02), path(slice[0] + 0.02));
    return add(path(slice[0]), along, (sign * (slice[1] + slice[2])) / 2);
  };
  return blob([...front, cap(slices.at(-1)!, 1), ...back, cap(slices[0]!, -1)]);
}
const bone = (a: Point, b: Point) => (t: number) => between(a, b, t);

const PARTS = {
  thigh: [
    [0, 9, 9.5],
    [0.35, 9.2, 8.6],
    [0.75, 7.4, 6.4],
    [1, 6, 5.4],
  ],
  shin: [
    [0, 5.6, 5.2],
    [0.28, 4.8, 7.6],
    [0.6, 4, 5],
    [1, 3.4, 3.4],
  ],
  upperArm: [
    [0, 6.4, 6],
    [0.45, 5.4, 5.2],
    [1, 4.3, 4.3],
  ],
  forearm: [
    [0, 4.4, 4.4],
    [0.3, 4.8, 4.4],
    [1, 3, 3],
  ],
  trunk: [
    [-0.06, 8.5, 10],
    [0.14, 9, 11],
    [0.42, 8.8, 7.8],
    [0.75, 12.4, 10.4],
    [0.95, 8.6, 8.6],
  ],
  quads: [
    [0.14, 7.2, -1.5],
    [0.45, 7.4, -1.2],
    [0.8, 5.4, -1.8],
  ],
  hamstrings: [
    [0.16, -1.5, 7],
    [0.45, -1, 6.8],
    [0.85, -1.5, 4.4],
  ],
  triceps: [
    [0.25, -0.2, 4.2],
    [0.5, 0, 4],
    [0.85, -0.6, 3],
  ],
  biceps: [
    [0.25, 4.4, -0.2],
    [0.5, 4.2, 0],
    [0.85, 3.2, -0.6],
  ],
  chest: [
    [0.6, 9, -3.5],
    [0.74, 10.8, -2],
    [0.88, 8.4, -2],
  ],
  back: [
    [0.42, -2, 6],
    [0.65, -1, 8.6],
    [0.88, -1.5, 7.6],
  ],
  core: [
    [0.1, 7, -2],
    [0.32, 7.2, -1.6],
    [0.54, 7.6, -3],
  ],
  hips: [
    [-0.02, 7, -1.5],
    [0.12, 7.4, -1],
    [0.26, 7, -1.5],
  ],
} as const satisfies Record<string, readonly Slice[]>;

export interface Body {
  shoulder: Point;
  hands: Point;
  farHands: Point;
  feet: Point;
}

export const shoulderOf = ({ hip, lean }: Pose): Point => add(hip, heading(lean - 90), TORSO);

/** Shapes in front of and behind each other: the far side, then the trunk and leg, then the arm. */
export function drawBody(pose: Pose, works: readonly Muscle[]) {
  const { hip, hands, feet, lean, curve = 0, nod = 0, breath = 0 } = pose;
  const shoulder = shoulderOf(pose);
  const uses = (muscle: Muscle) => works.includes(muscle);
  const front: Point = heading(lean);

  const leg = (from: Point, ankle: Point, toes: number, near: boolean): Shape[] => {
    const skin = near ? INK.near : INK.far;
    const lit = near ? INK.muscle : INK.farMuscle;
    const knee = joint(from, ankle, THIGH, SHIN, 1);
    const [toe, sole]: [Point, Point] = [heading(toes), heading(toes + 90)];
    const foot = (along: number, down: number) => add(add(ankle, toe, along), sole, down);
    const shapes: Shape[] = [
      part(
        blob([
          foot(-5, 0),
          foot(-5.5, 5),
          foot(4, 6),
          foot(14.5, 6),
          foot(15.5, 3),
          foot(8, -0.5),
          foot(2.5, -4),
          foot(-3, -4),
        ]),
        skin,
      ),
      part(flesh(bone(knee, ankle), PARTS.shin, 1), skin),
      part(flesh(bone(from, knee), PARTS.thigh, 1), skin),
    ];
    if (uses('thighs')) shapes.push({ d: flesh(bone(from, knee), PARTS.quads, 1), fill: lit });
    if (uses('hamstrings'))
      shapes.push({ d: flesh(bone(from, knee), PARTS.hamstrings, 1), fill: lit });
    return shapes;
  };
  const arm = (from: Point, hand: Point, near: boolean, pulls: boolean): Shape[] => {
    const skin = near ? INK.near : INK.far;
    const lit = near ? INK.muscle : INK.farMuscle;
    const elbow = joint(from, hand, UPPER_ARM, FOREARM, -1);
    const shapes: Shape[] = [
      part(oval(add(hand, direction(elbow, hand), 2), 4.6, 3.9, 0), skin),
      part(flesh(bone(elbow, hand), PARTS.forearm, 1), skin),
      part(flesh(bone(from, elbow), PARTS.upperArm, 1), skin),
    ];
    if (uses('arms'))
      shapes.push({
        d: flesh(bone(from, elbow), pulls ? PARTS.biceps : PARTS.triceps, 1),
        fill: lit,
      });
    if (uses('shoulders'))
      shapes.push({ d: oval(add(from, direction(from, elbow), 2.5), 5.2, 5.6), fill: lit });
    return shapes;
  };

  const spine = (t: number): Point =>
    add(between(hip, shoulder, t), front, -curve * 4 * t * (1 - t));
  const trunk = PARTS.trunk.map(([t, f, b]): Slice => [t, t > 0.1 && t < 0.6 ? f + breath : f, b]);
  const up = heading(lean - 90 + nod);
  const neck = add(shoulder, up, 9);
  const head = add(add(shoulder, up, 20), heading(lean + nod), 2.5);
  const body: Shape[] = [
    part(
      flesh(
        bone(add(shoulder, up, -3), neck),
        [
          [0, 5, 5.5],
          [1, 4.6, 4.8],
        ],
        -1,
      ),
      INK.near,
    ),
    part(oval(head, 9.2, 11.2, lean + nod), INK.near),
    part(flesh(spine, trunk, -1), INK.near),
  ];
  for (const muscle of ['chest', 'back', 'core', 'hips'] as const)
    if (uses(muscle)) body.push({ d: flesh(spine, PARTS[muscle], -1), fill: INK.muscle });
  const glute: Shape[] = uses('glutes')
    ? [{ d: oval(add(add(hip, front, -4.6), up, -1), 5.4, 7.2, lean), fill: INK.muscle }]
    : [];

  const farHands = pose.farHands ?? add(hands, DEPTH);
  const pulls = uses('back');
  return {
    joints: { shoulder, hands, farHands, feet } satisfies Body,
    far: [
      ...arm(add(shoulder, DEPTH, 0.6), farHands, false, pulls),
      ...leg(
        add(hip, DEPTH, 0.6),
        pose.farFeet ?? add(feet, DEPTH),
        pose.farToes ?? pose.toes ?? 0,
        false,
      ),
    ],
    body: [...body, ...leg(hip, feet, pose.toes ?? 0, true), ...glute],
    arm: arm(shoulder, hands, true, pulls),
  };
}

/** Parts are cut out with a thin line in the colour of the stage, like paper. */
const part = (d: string, fill: string): Shape => ({ d, fill, stroke: STAGE, width: 1.6 });

export function blend(a: Pose, b: Pose, t: number): Pose {
  const point = (p?: Point, q?: Point) => (p && q ? between(p, q, t) : undefined);
  const value = (p = 0, q = 0) => mix(p, q, t);
  return {
    hip: between(a.hip, b.hip, t),
    lean: value(a.lean, b.lean),
    hands: between(a.hands, b.hands, t),
    feet: between(a.feet, b.feet, t),
    farHands: point(a.farHands, b.farHands),
    farFeet: point(a.farFeet, b.farFeet),
    toes: value(a.toes, b.toes),
    farToes: a.farToes == null ? undefined : value(a.farToes, b.farToes),
    curve: value(a.curve, b.curve),
    nod: value(a.nod, b.nod),
    breath: value(a.breath, b.breath),
  };
}
