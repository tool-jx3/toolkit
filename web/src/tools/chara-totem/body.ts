/** 上半身（一律正面，兩種臉共用）：座標同 head.ts，肩膀在 y 約 300 */
import type { View } from './head';
import type { Piece, Tone } from './ink';
import {
  bar,
  box,
  cut,
  disc,
  flip,
  glyph,
  joined,
  type Knot,
  type Loops,
  lock,
  move,
  poly,
  put,
  range,
  shared,
  sm,
  twin,
} from './shape';

const NECK: Record<View, Loops> = {
  side: sm(
    [-62, 110, 1],
    [-54, 170],
    [-60, 220],
    [-110, 262],
    [-150, 330, 1],
    [150, 330, 1],
    [110, 262],
    [76, 214],
    [66, 150],
    [66, 60, 1],
  ),
  front: sm(
    [-56, 100, 1],
    [-52, 180],
    [-60, 222],
    [-110, 262],
    [-150, 330, 1],
    [150, 330, 1],
    [110, 262],
    [60, 222],
    [52, 180],
    [56, 100, 1],
  ),
};
/** 脖子和肩膀接在一起，下巴下面一道影子 */
const CHIN_SHADE: Record<View, Loops> = {
  side: sm([-62, 110, 1], [-56, 168, 1], [10, 168], [68, 120, 1], [66, 60, 1]),
  front: sm([-56, 100, 1], [-52, 172, 1], [0, 196], [52, 172, 1], [56, 100, 1]),
};

/** 身體的外形：窄肩、往下收；下緣由 hem 決定 */
const TORSO = twin(
  [0, 262, 1],
  [64, 226, 1],
  [118, 256],
  [182, 290],
  [224, 344],
  [240, 430],
  [244, 560],
  [236, 900, 1],
  [0, 900, 1],
);

export interface Dress {
  main: Tone;
  trim: Tone;
}
type Outfit = (o: Dress) => Piece[];
const seam = (...pts: Knot[]): Loops => bar(pts, 7);
const mirrored = (s: Loops): Loops => joined(s, flip(s));

const cutLine = (...s: Loops[]): Piece => ({ s: joined(...s), t: 'paper', bare: true });
const on = (t: Tone, ...s: Loops[]): Piece => ({ s: joined(...s), t });
/** 接在後面那一塊上，不留縫 */
const sewn = (t: Tone, ...s: Loops[]): Piece => ({ s: joined(...s), t, flush: true });
/** 手臂和身體分開的線 */
const ARMS = mirrored(seam([148, 440], [136, 580], [104, 800]));
/** 立起來的領子 */
const STAND = mirrored(
  sm([54, 168, 1], [86, 202], [96, 262, 1], [48, 316], [2, 350, 1], [34, 258]),
);

export const OUTFITS = {
  coat: ({ main, trim }) => [
    on(main, TORSO),
    cutLine(ARMS),
    on('paper', sm([-60, 226, 1], [0, 262, 1], [60, 226, 1], [34, 420], [0, 640, 1], [-34, 420])),
    on(
      trim,
      mirrored(
        sm(
          [60, 214, 1],
          [112, 254],
          [140, 330, 1],
          [104, 356, 1],
          [118, 392, 1],
          [60, 520],
          [0, 660, 1],
          [28, 430],
          [44, 300],
        ),
      ),
    ),
    on(main, STAND),
  ],
  suit: ({ main, trim }) => [
    on(main, TORSO),
    cutLine(ARMS),
    on('paper', sm([-66, 222, 1], [0, 300, 1], [66, 222, 1], [60, 400], [0, 620, 1], [-60, 400])),
    on(trim, poly([-20, 306], [20, 306], [14, 340], [30, 520], [0, 580], [-30, 520], [-14, 340])),
    on('paper', mirrored(sm([54, 206, 1], [74, 236, 1], [56, 326, 1], [2, 292, 1]))),
    on(
      main,
      mirrored(
        sm(
          [74, 222, 1],
          [122, 262],
          [146, 350, 1],
          [100, 372, 1],
          [112, 404, 1],
          [54, 540],
          [0, 660, 1],
          [42, 470],
          [62, 330],
        ),
      ),
    ),
    on(trim, move(poly([0, 0], [34, -12], [28, 14]), 128, 440)),
  ],
  kimono: ({ main, trim }) => [
    on(main, TORSO),
    cutLine(mirrored(seam([150, 420], [128, 560], [120, 800]))),
    on('paper', sm([-70, 218, 1], [0, 300, 1], [70, 218, 1], [40, 360], [0, 430, 1], [-40, 360])),
    on(trim, sm([70, 210, 1], [98, 236, 1], [40, 390], [-90, 570, 1], [-128, 540, 1], [10, 370])),
    on(trim, sm([-70, 210, 1], [-98, 236, 1], [-40, 390], [90, 570, 1], [128, 540, 1], [-10, 370])),
    on(main, sm([-98, 236, 1], [-122, 254, 1], [-66, 400], [62, 596, 1], [90, 570, 1], [-40, 390])),
    on(trim, poly([-150, 580], [150, 580], [146, 690], [-146, 690])),
    cutLine(
      bar(
        [
          [-150, 634],
          [150, 634],
        ],
        8,
      ),
      mirrored(
        bar(
          [
            [60, 590],
            [60, 680],
          ],
          6,
        ),
      ),
    ),
  ],
  armor: ({ main, trim }) => [
    on(main, TORSO),
    on(main, twin([0, 330, 1], [84, 312], [150, 380], [140, 500], [70, 590], [0, 640, 1])),
    cutLine(seam([0, 336], [0, 640]), mirrored(seam([14, 470], [80, 460], [134, 420]))),
    on(
      trim,
      twin([0, 640, 1], [70, 594, 1], [142, 520, 1], [134, 620, 1], [70, 690, 1], [0, 740, 1]),
    ),
    on(main, twin([0, 740, 1], [70, 694, 1], [132, 628, 1], [124, 730, 1], [0, 850, 1])),
    ...[0, 1, 2].map((i) =>
      on(
        i === 1 ? trim : main,
        mirrored(
          sm(
            [112 + i * 14, 300 - i * 6, 1],
            [178, 262 - i * 8],
            [250 - i * 14, 310 - i * 12],
            [280 - i * 24, 420 - i * 44, 1],
            [200, 396 - i * 40],
            [128 + i * 12, 404 - i * 44, 1],
          ),
        ),
      ),
    ),
    on(main, twin([0, 292, 1], [54, 268], [96, 214, 1], [116, 262], [70, 322], [0, 356, 1])),
    on(trim, move(poly([0, -30], [22, 0], [0, 30], [-22, 0]), 0, 398)),
  ],
  cloak: ({ main, trim }) => [
    on(
      main,
      twin([0, 230, 1], [90, 230], [186, 284], [246, 400], [262, 600], [250, 900, 1], [0, 900, 1]),
    ),
    on(trim, sm([-12, 380, 1], [-70, 560], [-60, 900, 1], [60, 900, 1], [70, 560], [12, 380, 1])),
    cutLine(
      mirrored(
        joined(seam([96, 330], [150, 520], [150, 800]), seam([170, 330], [206, 480], [210, 700])),
      ),
    ),
    on(
      main,
      mirrored(sm([4, 340, 1], [70, 296], [100, 210, 1], [142, 268], [118, 350], [10, 400, 1])),
    ),
    on(trim, disc(0, 368, 30)),
    on('paper', move(spark4(16), 0, 368)),
  ],
  hood: ({ main, trim }) => [
    on(main, TORSO),
    cutLine(ARMS, seam([0, 400], [0, 860])),
    on(
      main,
      twin([0, 356, 1], [70, 336], [150, 270], [128, 212], [84, 190, 1], [60, 260], [0, 300, 1]),
    ),
    sewn(
      'paper',
      mirrored(
        joined(
          bar(
            [
              [40, 344],
              [46, 470],
            ],
            9,
          ),
          disc(46, 482, 9),
        ),
      ),
    ),
    on(
      trim,
      sm([-130, 640, 1], [-96, 590, 1], [96, 590, 1], [130, 640, 1], [120, 740, 1], [-120, 740, 1]),
    ),
    cutLine(seam([0, 580], [0, 760])),
  ],
  gown: ({ main, trim }) => [
    on(main, TORSO),
    cutLine(
      mirrored(
        joined(seam([40, 420], [66, 560], [40, 760]), seam([100, 400], [136, 560], [110, 760])),
      ),
    ),
    ...[3, 2, 1, 0].map((i) =>
      on(i % 2 ? trim : 'paper', scallop(0, 268 + i * 26, 150 + i * 26, 7 + i)),
    ),
    on(main, twin([0, 210, 1], [64, 176, 1], [80, 216], [70, 262], [0, 286, 1])),
    on(trim, gem(0, 288, 34)),
  ],
  sailor: ({ main, trim }) => [
    on('paper', TORSO),
    { s: ARMS, t: 'ink', flush: true },
    on(
      main,
      mirrored(
        sm(
          [58, 208, 1],
          [130, 256],
          [196, 320, 1],
          [160, 420, 1],
          [80, 400],
          [0, 500, 1],
          [30, 350],
        ),
      ),
    ),
    cutLine(
      mirrored(
        bar(
          [
            [178, 326],
            [148, 402],
            [76, 380],
            [8, 464],
          ],
          7,
        ),
      ),
    ),
    on(
      trim,
      mirrored(sm([0, 480, 1], [60, 440], [110, 470, 1], [90, 530], [20, 520, 1])),
      mirrored(sm([4, 500, 1], [40, 560], [46, 660, 1], [16, 620])),
    ),
    on(trim, disc(0, 496, 20)),
  ],
  mage: ({ main, trim }) => [
    on(main, TORSO),
    on(trim, twin([0, 300, 1], [40, 460, 1], [34, 900, 1], [0, 900, 1])),
    cutLine(
      mirrored(
        joined(seam([74, 420], [90, 640], [70, 860]), seam([130, 400], [160, 600], [130, 820])),
      ),
    ),
    on(
      main,
      twin([0, 230, 1], [80, 220], [190, 290], [262, 380, 1], [130, 390], [60, 470], [0, 560, 1]),
    ),
    sewn(
      'paper',
      cut(
        twin([0, 256, 1], [80, 246], [180, 306], [228, 360, 1], [120, 368], [48, 446], [0, 524, 1]),
        twin([0, 240, 1], [80, 230], [176, 290], [208, 346, 1], [112, 356], [40, 434], [0, 506, 1]),
      ),
    ),
    on(trim, disc(0, 356, 44)),
    on('paper', put(glyph('star8'), 0, 356, 0.6)),
  ],
  dragon: ({ main, trim }) => [
    on(main, TORSO),
    cutLine(scales(main)),
    on(
      trim,
      mirrored(
        sm(
          [60, 210, 1],
          [116, 248],
          [196, 280],
          [286, 250, 1],
          [236, 330],
          [150, 340],
          [60, 320],
          [0, 380, 1],
          [30, 290],
        ),
      ),
    ),
    cutLine(mirrored(joined(seam([90, 270], [150, 296], [226, 280])))),
  ],
  priest: ({ main, trim }) => [
    on(main, TORSO),
    cutLine(ARMS, ...range(7, (i) => disc(0, 400 + i * 60, 7))),
    on(
      trim,
      mirrored(
        sm(
          [64, 214, 1],
          [104, 244, 1],
          [76, 420],
          [84, 900, 1],
          [30, 900, 1],
          [30, 420],
          [22, 330],
        ),
      ),
    ),
    on('paper', mirrored(joined(box(50, 560, 14, 74), box(32, 582, 50, 14)))),
    on(
      main,
      twin([0, 322, 1], [40, 280], [62, 176, 1], [90, 214], [86, 262], [40, 330], [0, 352, 1]),
    ),
    on('paper', poly([-20, 250], [20, 250], [14, 300], [-14, 300])),
  ],
  tech: ({ main, trim }) => [
    on(main, TORSO),
    cutLine(
      mirrored(
        joined(
          bar(
            [
              [40, 330, 1],
              [120, 380, 1],
              [120, 500, 1],
              [170, 560, 1],
              [170, 800, 1],
            ],
            7,
          ),
          bar(
            [
              [70, 700, 1],
              [70, 580, 1],
              [40, 540, 1],
            ],
            7,
          ),
          disc(70, 712, 11),
        ),
      ),
    ),
    on(trim, mirrored(poly([150, 300], [214, 330], [226, 440], [196, 470], [160, 420]))),
    on(trim, hexa(0, 460, 66)),
    on('paper', hexa(0, 460, 44)),
    on(trim, hexa(0, 460, 22)),
    on(
      main,
      twin(
        [0, 290, 1],
        [60, 262, 1],
        [66, 184, 1],
        [100, 214, 1],
        [106, 290, 1],
        [50, 344, 1],
        [0, 356, 1],
      ),
    ),
    cutLine(
      mirrored(
        bar(
          [
            [18, 322],
            [82, 280],
          ],
          7,
        ),
      ),
    ),
  ],
  fur: ({ main, trim }) => [
    on(main, TORSO),
    cutLine(seam([0, 440], [0, 860]), mirrored(seam([120, 460], [110, 600], [90, 800]))),
    sewn(
      'paper',
      ...range(3, (i) =>
        mirrored(
          bar(
            [
              [24, 500 + i * 80],
              [64, 500 + i * 80],
            ],
            12,
          ),
        ),
      ),
    ),
    on(trim, mirrored(tuft())),
  ],
  guard: ({ main, trim }) => [
    on(main, TORSO),
    cutLine(ARMS),
    on(trim, sm([-90, 370, 1], [0, 390], [90, 370, 1], [56, 600], [0, 760, 1], [-56, 600])),
    sewn('paper', ...range(4, (i) => mirrored(disc(56 - i * 7, 430 + i * 62, 10)))),
    on(trim, mirrored(sm([150, 268, 1], [214, 300], [262, 380, 1], [196, 372], [140, 316, 1]))),
    cutLine(
      mirrored(
        joined(
          ...range(5, (i) =>
            bar(
              [
                [158 + i * 21, 330 + i * 9],
                [160 + i * 23, 392 + i * 7],
              ],
              6,
            ),
          ),
        ),
      ),
    ),
    on(main, STAND),
  ],
  bones: ({ main }) => [
    on(main, TORSO),
    on('paper', twin([0, 330, 1], [16, 340], [16, 660], [0, 700, 1])),
    on(
      'paper',
      ...range(5, (i) =>
        mirrored(
          cut(
            shared(
              disc(0, 352 + i * 62, 150 - i * 12, 62),
              poly([22, 200], [300, 200], [300, 420 + i * 62], [22, 420 + i * 62]),
            ),
            disc(0, 340 + i * 62, 146 - i * 12, 46),
          ),
        ),
      ),
    ),
    on(
      'paper',
      mirrored(
        lock(
          [
            [10, 300],
            [90, 282],
            [190, 322],
          ],
          22,
          { from: 1, fat: 0.5, end: 0.7 },
        ),
      ),
    ),
  ],
  sash: ({ main, trim }) => [
    on(main, TORSO),
    cutLine(ARMS),
    on('paper', sm([-74, 214, 1], [0, 330, 1], [74, 214, 1], [36, 380], [0, 470, 1], [-36, 380])),
    on(
      trim,
      sm([92, 236, 1], [168, 280, 1], [40, 480], [-150, 700, 1], [-214, 620, 1], [-20, 440]),
    ),
    cutLine(
      bar(
        [
          [112, 262],
          [10, 440],
          [-180, 650],
        ],
        7,
      ),
    ),
    on(main, mirrored(sm([70, 206, 1], [110, 246], [70, 380], [0, 500, 1], [40, 340]))),
  ],
} satisfies Record<string, Outfit>;
export type OutfitId = keyof typeof OUTFITS;

function spark4(r: number): Loops {
  return poly(
    [0, -r],
    [r * 0.28, -r * 0.28],
    [r, 0],
    [r * 0.28, r * 0.28],
    [0, r],
    [-r * 0.28, r * 0.28],
    [-r, 0],
    [-r * 0.28, -r * 0.28],
  );
}
function gem(x: number, y: number, r: number): Loops {
  return poly([x, y - r], [x + r * 0.72, y], [x, y + r * 1.25], [x - r * 0.72, y]);
}
function hexa(x: number, y: number, r: number): Loops {
  return poly(
    ...range(6, (i): readonly [number, number] => [
      x + r * Math.sin((i * Math.PI) / 3),
      y - r * Math.cos((i * Math.PI) / 3),
    ]),
  );
}
/** 一圈花邊：下緣一格一格的圓弧 */
function scallop(x: number, y: number, w: number, n: number): Loops {
  const at = (i: number): readonly [number, number] => {
    const a = ((i / (n - 1)) * 2 - 1) * 1.15;
    return [x + Math.sin(a) * w, y + Math.cos(a) * w * 0.42];
  };
  return joined(
    disc(x, y - 10, w * 0.92, w * 0.42),
    ...range(n, (i) => {
      const [a, b] = at(i);
      return disc(a, b, (w * 1.08) / n + 6);
    }),
  );
}
/** 一排一排的鱗片（只有線） */
function scales(_: Tone): Loops {
  const r = 34;
  return joined(
    ...range(9, (row) =>
      joined(
        ...range(9, (i) => {
          const x = (i - 4) * r * 2 + (row % 2 ? r : 0);
          const y = 390 + row * 46;
          return shared(cut(disc(x, y, r + 3), disc(x, y, r - 4)), box(x - 50, y + 2, 100, 60));
        }),
      ),
    ),
  );
}
/** 毛領：一撮一撮 */
function tuft(): Loops {
  const tips: Knot[] = [
    [70, 178, 1],
    [120, 216],
    [186, 232, 1],
    [176, 262],
    [238, 306, 1],
    [206, 326],
    [246, 392, 1],
    [196, 384],
    [204, 456, 1],
    [152, 412],
    [140, 490, 1],
    [98, 432],
    [70, 510, 1],
    [44, 440],
    [4, 500, 1],
    [10, 380],
    [46, 290],
  ];
  return sm(...tips);
}

/** 下緣：和身體取交集 */
const HEMS = {
  point: shared(disc(-190, 300, 520), disc(190, 300, 520)),
  round: disc(0, 330, 400),
  bars: joined(
    box(-400, 100, 800, 480),
    ...range(7, (i) => {
      const w = 240 - i * 28;
      return box(-w, 596 + i * 36, w * 2, 26 - i * 3, (26 - i * 3) / 2);
    }),
  ),
  tips: cut(
    shared(disc(-230, 260, 590), disc(230, 260, 590)),
    ...range(6, (i) =>
      mirrored(poly([30 + i * 62, 640 - i * 26], [62 + i * 62, 940], [-2 + i * 62, 940])),
    ),
  ),
} as const;
export type HemId = keyof typeof HEMS;

export function body(v: View, o: Dress & { outfit: OutfitId; hem: HemId; skin: Tone }): Piece[] {
  const hem = HEMS[o.hem];
  return [
    { s: NECK[v], t: o.skin },
    { s: CHIN_SHADE[v], t: 'ink', flush: true },
    ...OUTFITS[o.outfit](o).map((p): Piece => ({ ...p, s: shared(p.s, hem) })),
  ];
}
