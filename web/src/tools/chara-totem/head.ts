/** 臉與五官（側面朝左、正面）：頭的中心 (0, 0)、頭骨半徑約 150 */
import type { Piece, Tone } from './ink';
import {
  bar,
  cut,
  disc,
  flip,
  grow,
  joined,
  type Loops,
  lock,
  move,
  offset,
  put,
  shared,
  sm,
  spark,
  twin,
} from './shape';

export type View = 'side' | 'front';

const SIDE_FACE = sm(
  [-60, -128],
  [-112, -80],
  [-131, -20],
  [-131, 20],
  [-139, 44],
  [-152, 67, 1],
  [-139, 79],
  [-137, 92],
  [-140, 101],
  [-134, 112],
  [-133, 128],
  [-122, 147],
  [-100, 155],
  [-74, 149],
  [-18, 120],
  [24, 84],
  [46, 40],
  [50, -20],
  [36, -90],
  [0, -126],
);
const FRONT_FACE = twin(
  [0, -132],
  [70, -118],
  [116, -60],
  [122, 10],
  [108, 66],
  [72, 116],
  [26, 153],
  [0, 160],
);
export const faceShape = (v: View): Loops => (v === 'side' ? SIDE_FACE : FRONT_FACE);

/* ---------- 眼睛：中心 (0, 0)，-x 是靠鼻子那一邊 ---------- */

const LID = sm(
  [-37, 8, 1],
  [-26, -14],
  [-4, -26],
  [22, -24],
  [48, -20, 1],
  [36, -8],
  [33, 6, 1],
  [22, -8],
  [0, -14],
  [-20, -7],
);
/** 眼睛睜開的範圍 */
const OPEN = sm([-34, 6], [-20, -12], [2, -20], [26, -14], [36, 6], [24, 28], [0, 34], [-22, 28]);
const LOW = lock(
  [
    [-18, 32],
    [0, 35],
    [20, 29],
  ],
  4.5,
  { from: 0.3, fat: 0.5 },
);
type EyeDraw = (iris: Tone) => Piece[];
const inkOn = (...s: Loops[]): Piece => ({ s: joined(...s), t: 'ink', flush: true });
const paperOn = (...s: Loops[]): Piece => ({ s: joined(...s), t: 'paper', bare: true });
const iris = (t: Tone, s: Loops, pupil: Loops, shine: Loops = disc(-7, -8, 5.5, 6.5)): Piece[] => [
  { s, t, flush: true },
  inkOn(pupil),
  paperOn(shine),
];
const BALL = shared(disc(0, 5, 19, 28), OPEN);
const NARROW = sm([-36, 8, 1], [-10, -10], [26, -14], [38, -6, 1], [24, 12], [-6, 16]);
const SHARP_LID = sm([-42, 10, 1], [-14, -16], [22, -24], [58, -28, 1], [40, -10], [-4, -4]);
export const EYES = {
  open: (t) => [...iris(t, BALL, disc(0, 7, 8.5, 14)), inkOn(LID, LOW)],
  sharp: (t) => [
    ...iris(t, shared(disc(0, 0, 16, 22), NARROW), disc(0, 0, 6, 11), disc(-6, -4, 3.6)),
    inkOn(
      SHARP_LID,
      lock(
        [
          [-14, 17],
          [6, 17],
          [26, 10],
        ],
        4.5,
        { from: 0.3, fat: 0.5 },
      ),
    ),
  ],
  half: (t) => [
    ...iris(
      t,
      shared(disc(0, 8, 19, 24), sm([-40, 4, 1], [44, -2, 1], [30, 28], [0, 34], [-24, 28])),
      disc(0, 12, 8, 10),
      disc(-8, 8, 4),
    ),
    inkOn(sm([-40, 4, 1], [-10, -8], [22, -10], [50, -6, 1], [30, 2], [0, 4]), LOW),
  ],
  slit: (t) => [
    ...iris(
      t,
      shared(disc(0, 2, 20, 26), OPEN),
      sm([0, -20, 1], [5, 4], [0, 30, 1], [-5, 4]),
      disc(-9, -6, 4),
    ),
    inkOn(SHARP_LID, LOW),
  ],
  star: (t) => [...iris(t, BALL, move(spark(4, 17, 3), 0, 6), disc(-10, -9, 4)), inkOn(LID, LOW)],
  hollow: (t) => [{ s: cut(BALL, disc(0, 6, 11, 19)), t, flush: true }, inkOn(LID, LOW)],
  closed: () => [
    inkOn(
      sm([-40, 2, 1], [-16, 16], [12, 18], [46, 2, 1], [16, 28], [-14, 26]),
      lock(
        [
          [24, 20],
          [36, 30],
        ],
        6,
        { from: 1, fat: 0.1 },
      ),
      lock(
        [
          [8, 24],
          [14, 36],
        ],
        6,
        { from: 1, fat: 0.1 },
      ),
    ),
  ],
  smile: () => [inkOn(sm([-38, 18, 1], [-14, -8], [14, -8], [42, 16, 1], [14, 3], [-14, 3]))],
  glow: (t) => [
    { s: sm([-34, 10, 1], [-6, -14], [30, -18], [92, -46, 1], [44, 0], [14, 16]), t, flush: true },
    paperOn(sm([-14, 6, 1], [6, -4], [28, -8, 1], [10, 6])),
  ],
  blank: () => [inkOn(cut(offset(OPEN, 3, 'round'), offset(OPEN, -3, 'round')), LID)],
  cross: () => [
    inkOn(
      bar(
        [
          [-20, -14],
          [20, 24],
        ],
        9,
      ),
      bar(
        [
          [20, -14],
          [-20, 24],
        ],
        9,
      ),
    ),
  ],
} satisfies Record<string, EyeDraw>;
export type EyeId = keyof typeof EYES;

const BROW = {
  soft: lock(
    [
      [-40, 2],
      [-6, -12],
      [42, -2],
    ],
    9,
    { from: 0.6, fat: 0.3 },
  ),
  angry: lock(
    [
      [-42, 14],
      [0, -4],
      [44, -18],
    ],
    11,
    { from: 0.8, fat: 0.3 },
  ),
  sad: lock(
    [
      [-40, -14],
      [0, -10],
      [42, 8],
    ],
    9,
    { from: 0.7, fat: 0.3 },
  ),
  dot: disc(-8, -4, 12, 7),
  none: [] as Loops,
};
export type BrowId = keyof typeof BROW;

const MOUTH_SIDE = {
  calm: lock(
    [
      [-141, 97],
      [-126, 99],
      [-108, 95],
    ],
    6,
    { from: 1, fat: 0.2 },
  ),
  smile: lock(
    [
      [-141, 98],
      [-124, 100],
      [-103, 87],
    ],
    6,
    { from: 1, fat: 0.2 },
  ),
  frown: lock(
    [
      [-141, 96],
      [-126, 95],
      [-108, 106],
    ],
    6,
    { from: 1, fat: 0.2 },
  ),
  fang: joined(
    lock(
      [
        [-141, 98],
        [-124, 100],
        [-100, 86],
      ],
      6,
      { from: 1, fat: 0.2 },
    ),
    sm([-122, 99, 1], [-110, 95, 1], [-114, 110, 1]),
  ),
  open: sm([-140, 95, 1], [-120, 96], [-104, 90, 1], [-108, 108], [-126, 114], [-137, 110, 1]),
  lips: sm([-142, 97, 1], [-130, 91], [-108, 96, 1], [-122, 106], [-138, 108, 1]),
  none: [] as Loops,
};
const MOUTH_FRONT: Record<keyof typeof MOUTH_SIDE, Loops> = {
  calm: lock(
    [
      [-18, 104],
      [0, 106],
      [18, 104],
    ],
    6,
    { from: 0.5, fat: 0.5 },
  ),
  smile: lock(
    [
      [-24, 98],
      [0, 108],
      [24, 98],
    ],
    6.5,
    { from: 0.4, fat: 0.5 },
  ),
  frown: lock(
    [
      [-20, 109],
      [0, 101],
      [20, 109],
    ],
    6.5,
    { from: 0.4, fat: 0.5 },
  ),
  fang: joined(
    lock(
      [
        [-26, 97],
        [0, 107],
        [28, 95],
      ],
      6.5,
      { from: 0.4, fat: 0.5 },
    ),
    sm([9, 103, 1], [21, 99, 1], [17, 115, 1]),
  ),
  open: sm([-20, 97, 1], [0, 101], [20, 97, 1], [14, 113], [0, 119], [-14, 113]),
  lips: sm([-19, 104, 1], [-7, 98], [0, 101, 1], [7, 98], [19, 104, 1], [0, 114]),
  none: [],
};
export type MouthId = keyof typeof MOUTH_SIDE;

export interface FaceLook {
  eye: EyeId;
  brow: BrowId;
  mouth: MouthId;
  skin: Tone;
  iris: Tone;
}
const each = (list: readonly Piece[], f: (s: Loops) => Loops): Piece[] =>
  list.map((p) => ({ ...p, s: f(p.s) }));
export function face(v: View, o: FaceLook): Piece[] {
  const eye = EYES[o.eye](o.iris);
  const brow = inkOn(BROW[o.brow]);
  const out: Piece[] = [{ s: faceShape(v), t: o.skin }];
  if (v === 'side')
    out.push(
      ...each(eye, (s) => put(grow(s, 0.92, 1), -84, 32)),
      { ...brow, s: move(brow.s, -84, -22) },
      inkOn(MOUTH_SIDE[o.mouth]),
    );
  else {
    const right = (s: Loops) => move(grow(s, 0.92, 1), 56, 34);
    out.push(
      ...each(eye, right),
      ...each(eye, (s) => {
        const x = right(s);
        return flip(x);
      }),
      { ...brow, s: joined(move(brow.s, 56, -20), flip(move(brow.s, 56, -20))) },
      inkOn(
        MOUTH_FRONT[o.mouth],
        lock(
          [
            [2, 72],
            [-3, 80],
          ],
          5,
          { from: 1, fat: 0.4, end: 0.6 },
        ),
      ),
    );
  }
  return out;
}
