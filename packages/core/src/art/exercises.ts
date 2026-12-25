import type { ExerciseId } from '../workout';
import { blend, drawBody, INK, type Body, type Muscle, type Pose } from './figure';
import { add, box, line, oval, type Point, type Shape } from './shapes';

/** What a drawing shows: x, y, width, height. The floor is at 190. Floor exercises come closer. */
type View = readonly [number, number, number, number];
const TALL: View = [30, -22, 214, 222];
const LOW: View = [32, 35, 208, 165];
const FLOOR = 190;

interface Drawing {
  works: readonly Muscle[];
  /** There and back between two poses, or around more of them. */
  poses: readonly Pose[];
  /** Seconds for one repetition. */
  seconds: number;
  low?: true;
  /** What does not move, behind the person. */
  scene?: Shape[];
  /** What moves along: behind and in front of the person. */
  behind?: (body: Body) => Shape[];
  held?: (body: Body) => Shape[];
}

const gear = (d: string, fill = INK.gear): Shape => ({ d, fill });
const pipe = (...points: Point[]): Shape => ({ d: line(...points), stroke: INK.gear, width: 6 });
const cable = (...points: Point[]): Shape => ({ d: line(...points), stroke: INK.near, width: 1.6 });

/** A dumbbell seen from its end. */
const dumbbell = (at: Point): Shape[] => [
  gear(oval(at, 10), INK.gear),
  gear(oval(at, 7.6), INK.iron),
  gear(oval(at, 2.4), INK.gear),
];
const dumbbells = ({ hands }: Body) => dumbbell(add(hands, [1, 1]));
const farDumbbell = ({ farHands }: Body) => [gear(oval(add(farHands, [1, 1]), 10))];
const backpack = (at: Point): Shape[] => [
  { d: oval(add(at, [0, -13]), 5, 5), stroke: INK.iron, width: 2.4 },
  gear(box(at, 30, 27, 8), INK.iron),
  gear(box(add(at, [0, 5]), 20, 10, 3), INK.gear),
];
const mat = gear(box([140, 192], 230, 5, 2.5), INK.gearDark);

const STAND: Pose = { hip: [135, 110], lean: 3, hands: [141, 114], feet: [138, 184] };
const LIE: Pose = { hip: [128, 180], lean: -90, hands: [132, 186], feet: [166, 184] };

const PUSH: Muscle[] = ['chest', 'arms', 'shoulders'];
const PULL: Muscle[] = ['back', 'arms'];
const LEGS: Muscle[] = ['thighs', 'glutes'];

/** Walking: heel, under, toe, swing; the far leg is half a turn behind. */
function walk(stride: number, lean: number, swing: number): Pose[] {
  const steps: [Point, number][] = [
    [[138 + stride, 183], -16],
    [[138, 184], 0],
    [[134 - stride, 178], 32],
    [[132, 170], 22],
  ];
  const arms: Point[] = [
    [140 - swing, 106],
    [146, 112],
    [146 + swing, 102],
    [146, 112],
  ];
  return steps.map(([feet, toes], i) => {
    const [farFeet, farToes] = steps[(i + 2) % 4]!;
    return {
      hip: [136, i % 2 ? 110 : 113],
      lean,
      feet,
      toes,
      farFeet,
      farToes,
      hands: arms[i]!,
      farHands: arms[(i + 2) % 4]!,
    };
  });
}

const DRAWINGS: Record<ExerciseId, Drawing> = {
  chairSquat: {
    works: LEGS,
    seconds: 4,
    scene: [
      gear(box([76, 128], 6, 62, 3), INK.gearDark),
      gear(box([94, 155], 42, 7, 3)),
      pipe([78, 158], [76, 188]),
      pipe([110, 158], [112, 188]),
    ],
    poses: [STAND, { hip: [99, 142], lean: 32, hands: [170, 106], feet: [138, 184] }],
  },
  squat: {
    works: LEGS,
    seconds: 4,
    poses: [STAND, { hip: [105, 148], lean: 38, hands: [180, 108], feet: [138, 184] }],
  },
  splitSquat: {
    works: LEGS,
    seconds: 4,
    poses: [
      {
        hip: [132, 118],
        lean: 2,
        hands: [138, 122],
        feet: [162, 184],
        farFeet: [102, 176],
        farToes: 50,
      },
      {
        hip: [132, 146],
        lean: 4,
        hands: [140, 149],
        feet: [162, 184],
        farFeet: [100, 174],
        farToes: 62,
      },
    ],
  },
  legPress: {
    works: LEGS,
    seconds: 4,
    scene: [
      gear(box([64, 134], 11, 66, 5, -40)),
      gear(box([98, 168], 46, 10, 5, -8)),
      pipe([70, 160], [70, 188], [210, 188], [210, 84]),
      { d: line([112, 172], [208, 118]), stroke: INK.gearDark, width: 5 },
    ],
    behind: ({ feet }) => [
      gear(box(add(feet, [11, -5]), 8, 54, 4, -28), INK.iron),
      gear(box(add(feet, [23, -11]), 14, 34, 4, -28)),
    ],
    poses: [
      { hip: [98, 152], lean: -40, hands: [104, 164], feet: [131, 124], toes: -100 },
      { hip: [98, 152], lean: -40, hands: [104, 164], feet: [161, 117], toes: -100 },
    ],
  },
  gobletSquat: {
    works: LEGS,
    seconds: 4,
    held: ({ hands }) => [
      gear(box(add(hands, [5, 1]), 6, 30, 2), INK.gear),
      gear(box(add(hands, [5, -11]), 20, 11, 3), INK.iron),
      gear(box(add(hands, [5, 13]), 20, 11, 3), INK.iron),
    ],
    poses: [
      { ...STAND, hands: [159, 80] },
      { hip: [105, 148], lean: 32, hands: [155, 122], feet: [138, 184] },
    ],
  },
  wallPushup: {
    works: PUSH,
    seconds: 4,
    scene: [gear(box([211, 90], 12, 200, 2))],
    poses: [
      { hip: [139, 112], lean: 15, hands: [199, 74], feet: [120, 184] },
      { hip: [152, 116], lean: 26, hands: [199, 74], feet: [120, 184], toes: 8 },
    ],
  },
  kneePushup: {
    works: PUSH,
    low: true,
    seconds: 4,
    scene: [mat],
    poses: [
      { hip: [119, 162], lean: 55, hands: [160, 185], feet: [54, 172], toes: 150 },
      { hip: [125, 174], lean: 77, hands: [160, 185], feet: [54, 172], toes: 150 },
    ],
  },
  pushup: {
    works: PUSH,
    low: true,
    seconds: 4,
    scene: [mat],
    poses: [
      { hip: [123, 151], lean: 72, hands: [168, 185], feet: [52, 174], toes: 78 },
      { hip: [126, 168], lean: 86, hands: [168, 185], feet: [52, 174], toes: 86 },
    ],
  },
  chestPress: {
    works: PUSH,
    seconds: 4,
    scene: [
      gear(box([88, 116], 11, 66, 5, -8)),
      gear(box([110, 162], 48, 10, 5)),
      pipe([84, 60], [84, 188], [170, 188]),
      { d: line([84, 62], [150, 40]), stroke: INK.gear, width: 6 },
    ],
    behind: ({ hands }) => [
      { d: line([146, 42], add(hands, [2, 0])), stroke: INK.iron, width: 4.5 },
    ],
    held: ({ hands }) => [gear(box(add(hands, [2, 0]), 7, 18, 3.5), INK.iron)],
    poses: [
      { hip: [108, 148], lean: -8, hands: [130, 108], feet: [150, 184] },
      { hip: [108, 148], lean: -8, hands: [151, 106], feet: [150, 184] },
    ],
  },
  dumbbellBench: {
    works: PUSH,
    low: true,
    seconds: 4,
    scene: [
      gear(box([106, 153], 122, 10, 5)),
      pipe([66, 158], [66, 188]),
      pipe([146, 158], [146, 188]),
    ],
    behind: farDumbbell,
    held: dumbbells,
    poses: [
      { hip: [138, 137], lean: -90, hands: [109, 110], feet: [178, 184] },
      { hip: [138, 137], lean: -90, hands: [95, 87], feet: [178, 184] },
    ],
  },
  backpackRow: {
    works: PULL,
    seconds: 3.5,
    behind: ({ hands }) => backpack(add(hands, [2, 20])),
    poses: [
      { hip: [117, 117], lean: 62, hands: [160, 145], feet: [138, 184] },
      { hip: [117, 117], lean: 62, hands: [138, 123], feet: [138, 184] },
    ],
  },
  seatedRow: {
    works: PULL,
    seconds: 3.5,
    scene: [
      gear(box([102, 166], 70, 9, 4)),
      pipe([80, 170], [80, 188], [226, 188], [226, 96]),
      gear(box([172, 158], 8, 44, 4, -8)),
      gear(box([226, 150], 22, 60, 3), INK.gearDark),
    ],
    behind: ({ hands }) => [cable(add(hands, [4, 0]), [224, 122])],
    held: ({ hands }) => [gear(box(add(hands, [3, 0]), 6, 16, 3), INK.iron)],
    poses: [
      { hip: [100, 151], lean: 10, hands: [153, 126], feet: [160, 158], toes: -84 },
      { hip: [100, 151], lean: -8, hands: [117, 132], feet: [160, 158], toes: -84 },
    ],
  },
  latPulldown: {
    works: PULL,
    seconds: 3.5,
    scene: [
      gear(box([122, 163], 50, 9, 4)),
      pipe([122, 166], [122, 188]),
      pipe([200, 188], [200, -10], [140, -10]),
      gear(box([200, 110], 22, 74, 3), INK.gearDark),
      gear(box([158, 137], 18, 11, 5.5)),
      pipe([158, 140], [198, 140]),
    ],
    behind: ({ hands }) => [cable([142, -8], add(hands, [1, -2]))],
    held: ({ hands }) => [gear(oval(add(hands, [1, 0]), 5), INK.iron)],
    poses: [
      { hip: [124, 149], lean: -4, hands: [140, 54], feet: [160, 184] },
      { hip: [124, 149], lean: -14, hands: [138, 92], feet: [160, 184] },
    ],
  },
  gluteBridge: {
    works: ['glutes', 'hamstrings'],
    low: true,
    seconds: 3.5,
    scene: [mat],
    poses: [LIE, { ...LIE, hip: [121, 153], lean: -124, nod: 34 }],
  },
  singleLegBridge: {
    works: ['glutes', 'hamstrings'],
    low: true,
    seconds: 3.5,
    scene: [mat],
    poses: [
      { ...LIE, farFeet: [190, 146], farToes: -60 },
      { ...LIE, hip: [121, 153], lean: -124, nod: 34, farFeet: [183, 116], farToes: -60 },
    ],
  },
  romanianDeadlift: {
    works: ['hamstrings', 'glutes', 'back'],
    seconds: 4,
    behind: farDumbbell,
    held: dumbbells,
    poses: [
      { ...STAND, hands: [148, 112] },
      { hip: [110, 118], lean: 70, hands: [153, 151], feet: [138, 184] },
    ],
  },
  backpackPress: {
    works: ['shoulders', 'arms'],
    seconds: 3.5,
    held: ({ hands }) => backpack(add(hands, [2, -11])),
    poses: [
      { ...STAND, hands: [159, 68] },
      { ...STAND, hands: [141, 14] },
    ],
  },
  shoulderPress: {
    works: ['shoulders', 'arms'],
    seconds: 3.5,
    behind: farDumbbell,
    held: dumbbells,
    poses: [
      { ...STAND, hands: [157, 60] },
      { ...STAND, hands: [140, 14] },
    ],
  },
  stepUp: {
    works: LEGS,
    seconds: 4,
    scene: [gear(box([186, 175], 66, 30, 3)), gear(box([186, 162], 72, 6, 3), INK.iron)],
    poses: [
      { hip: [138, 113], lean: 14, hands: [150, 116], feet: [168, 153], farFeet: [132, 184] },
      { hip: [167, 80], lean: 3, hands: [172, 84], feet: [168, 153], farFeet: [176, 152] },
    ],
  },
  reverseLunge: {
    works: LEGS,
    seconds: 4,
    poses: [
      {
        hip: [153, 110],
        lean: 2,
        hands: [158, 114],
        feet: [156, 184],
        farFeet: [161, 182],
        farToes: 0,
      },
      {
        hip: [127, 147],
        lean: 6,
        hands: [137, 150],
        feet: [156, 184],
        farFeet: [94, 174],
        farToes: 62,
      },
    ],
  },
  deadBug: {
    works: ['core'],
    low: true,
    seconds: 5,
    scene: [mat],
    poses: [
      {
        hip: [138, 179],
        lean: -90,
        hands: [96, 129],
        farHands: [100, 130],
        feet: [176, 142],
        farFeet: [180, 140],
        toes: -70,
        farToes: -70,
      },
      {
        hip: [138, 179],
        lean: -90,
        hands: [96, 129],
        farHands: [48, 166],
        feet: [209, 170],
        farFeet: [180, 140],
        toes: -60,
        farToes: -70,
      },
    ],
  },
  plank: {
    works: ['core', 'shoulders'],
    low: true,
    seconds: 5,
    scene: [mat],
    poses: [
      { hip: [126, 163], lean: 83, hands: [195, 185], feet: [52, 174], toes: 80 },
      { hip: [126, 162], lean: 83, hands: [195, 185], feet: [52, 174], toes: 80, breath: 2 },
    ],
  },
  briskWalk: { works: LEGS, seconds: 1.1, poses: walk(29, 7, 24) },
  easyWalk: { works: LEGS, seconds: 1.7, poses: walk(21, 2, 14) },
  catCow: {
    works: ['back', 'core'],
    low: true,
    seconds: 6,
    scene: [mat],
    poses: [
      {
        hip: [97, 146],
        lean: 82,
        hands: [146, 185],
        feet: [60, 183],
        toes: 172,
        curve: 15,
        nod: 52,
      },
      {
        hip: [97, 144],
        lean: 82,
        hands: [146, 185],
        feet: [60, 183],
        toes: 172,
        curve: -9,
        nod: -30,
      },
    ],
  },
  hipStretch: {
    works: ['hips', 'thighs'],
    seconds: 6,
    scene: [mat],
    poses: [
      {
        hip: [120, 147],
        lean: 2,
        hands: [160, 132],
        feet: [170, 183],
        farFeet: [78, 183],
        farToes: 172,
      },
      {
        hip: [135, 153],
        lean: -4,
        hands: [166, 138],
        feet: [170, 183],
        farFeet: [78, 183],
        farToes: 172,
      },
    ],
  },
  calmBreathing: {
    works: ['core'],
    low: true,
    seconds: 10,
    scene: [mat],
    poses: [
      { ...LIE, hands: [122, 166] },
      { ...LIE, hands: [122, 162], breath: 4.5 },
    ],
  },
};

/** The position that shows an exercise best when nothing moves. */
export const STILL = 0.5;

export const musclesOf = (id: ExerciseId): readonly Muscle[] => DRAWINGS[id].works;
export const viewOf = (id: ExerciseId): View => (DRAWINGS[id].low ? LOW : TALL);
export const secondsOf = (id: ExerciseId): number => DRAWINGS[id].seconds;

/** One moment of an exercise; `t` goes from 0 to 1 for a repetition. The end position is at 0.5. */
export function drawExercise(id: ExerciseId, t: number): Shape[] {
  const { works, poses, scene = [], behind, held } = DRAWINGS[id];
  let pose: Pose;
  if (poses.length > 2) {
    const at = (t % 1) * poses.length;
    const i = Math.floor(at);
    pose = blend(poses[i]!, poses[(i + 1) % poses.length]!, at - i);
  } else {
    pose = blend(poses[0]!, poses[1]!, (1 - Math.cos(t * 2 * Math.PI)) / 2);
  }
  const { joints, far, body, arm } = drawBody(pose, works);
  return [
    { d: line([-400, FLOOR + 1.5], [680, FLOOR + 1.5]), stroke: INK.gearDark, width: 3 },
    ...scene,
    ...far,
    ...(behind?.(joints) ?? []),
    ...body,
    ...(held?.(joints) ?? []),
    ...arm,
  ];
}
