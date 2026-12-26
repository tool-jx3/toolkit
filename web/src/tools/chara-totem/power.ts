/** 能力：繞著人的火、浪、雲、雷…，和散在四周的小東西；座標同 head.ts */
import type { Piece, Tone } from './ink';
import {
  around,
  bar,
  box,
  crescent,
  cut,
  disc,
  flip,
  glyph,
  grow,
  heart,
  hoop,
  joined,
  type Knot,
  type Loops,
  lock,
  move,
  poly,
  put,
  range,
  sm,
  spark,
  spin,
} from './shape';

export interface Paints {
  main: Tone;
  trim: Tone;
}
export interface Around {
  back?: Piece[];
  front?: Piece[];
}
const on = (t: Tone, ...s: Loops[]): Piece => ({ s: joined(...s), t });
const carve = (...s: Loops[]): Piece => ({ s: joined(...s), t: 'paper', bare: true });

/** 火舌：S 形、兩頭尖 */
const flame = (): Loops =>
  joined(
    sm(
      [-24, 170, 1],
      [-74, 70],
      [-52, -20],
      [8, -84],
      [14, -180, 1],
      [66, -84],
      [44, -8],
      [12, 60],
      [8, 110],
    ),
    sm([-24, 170, 1], [4, 90], [50, 50], [70, -20, 1], [92, 50], [50, 120]),
  );
const cloud = (w: number, n = 3): Loops =>
  joined(
    ...range(n, (i) =>
      box(
        -w / 2 + ((i * 37) % 3) * w * 0.1 + (i % 2) * w * 0.2,
        i * 34,
        w * (0.8 - (i % 2) * 0.16),
        34,
        17,
      ),
    ),
  );
const curlWave = (): Loops =>
  sm(
    [-190, 90, 1],
    [-120, 40],
    [-60, -50],
    [40, -96],
    [130, -60],
    [150, 20],
    [104, 62],
    [60, 30, 1],
    [92, 26],
    [96, -14],
    [50, -34],
    [0, 6],
    [-10, 60],
    [30, 90, 1],
  );
const bolt = (): Loops =>
  poly([20, -190], [-60, 20], [-6, 10], [-40, 190], [70, -40], [14, -26], [70, -190]);
const tentacle = (
  pts: readonly Knot[],
  w: number,
  dots: number,
  side: 1 | -1,
): { body: Loops; suck: Loops } => {
  const body = lock(pts, w, { from: 0.3, fat: 0.3 });
  const suck = joined(
    ...range(dots, (i) => {
      const t = ((i + 0.6) / (dots + 1)) * (pts.length - 1);
      const k = Math.floor(t);
      const [a, b] = [pts[k]!, pts[k + 1]!];
      const u = t - k;
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const wide = w * (1 - (t / (pts.length - 1)) ** 1.7);
      return disc(
        a[0] + (b[0] - a[0]) * u + (side * -(b[1] - a[1]) * wide * 0.2) / d,
        a[1] + (b[1] - a[1]) * u + (side * (b[0] - a[0]) * wide * 0.2) / d,
        wide * 0.16,
      );
    }),
  );
  return { body, suck };
};

export const POWERS = {
  none: () => ({}),
  flame: (o) => ({
    back: [
      on(o.trim, put(flame(), 330, -210, 1.5, 24)),
      on(o.main, put(flame(), 250, -330, 0.9, 40)),
      on(o.trim, flip(put(flame(), 330, 130, 1.25, 12))),
      on(o.main, flip(put(flame(), 396, -40, 0.66, 20))),
    ],
    front: [
      on(o.trim, put(flame(), 300, 560, 1.4, 30)),
      on(o.main, put(flame(), 372, 420, 0.7, 10)),
      on(o.trim, flip(put(flame(), 300, 640, 0.9, 34))),
    ],
  }),
  wave: (o) => ({
    back: [
      on(o.trim, put(curlWave(), 262, 400, 1.15, 0)),
      on(o.main, flip(put(curlWave(), 262, 450, 1.05, 0))),
    ],
    front: [
      on(o.main, put(curlWave(), 210, 560, 1.35, 0)),
      on(o.trim, flip(put(curlWave(), 190, 610, 1.2, 0))),
      on(
        o.main,
        sm(
          [-360, 760, 1],
          [-200, 680],
          [0, 740],
          [200, 670],
          [360, 750, 1],
          [200, 730],
          [0, 800],
          [-200, 740],
        ),
      ),
      on(o.trim, disc(-330, 330, 15), disc(-366, 390, 9), disc(356, 300, 14), disc(320, 246, 8)),
    ],
  }),
  cloud: (o) => ({
    back: [on(o.trim, move(cloud(300), -330, -40)), on(o.main, move(cloud(250), 330, 190))],
    front: [on(o.main, move(cloud(300), -290, 560)), on(o.trim, move(cloud(260), 290, 470))],
  }),
  smoke: (o) => ({
    back: [
      on(
        o.trim,
        lock(
          [
            [250, 330],
            [390, 220],
            [300, 80],
            [260, -60],
            [370, -170],
            [330, -320],
            [250, -360],
          ],
          84,
          { from: 0.1, fat: 0.4 },
        ),
      ),
      on(
        o.main,
        lock(
          [
            [-260, 260],
            [-380, 160],
            [-330, 20],
            [-400, -110],
            [-330, -210],
          ],
          60,
          { from: 0.1, fat: 0.4 },
        ),
      ),
    ],
    front: [
      on(
        o.trim,
        lock(
          [
            [-160, 780],
            [-330, 700],
            [-300, 560],
            [-390, 470],
            [-350, 370],
          ],
          70,
          { from: 0.1, fat: 0.35 },
        ),
      ),
    ],
  }),
  bolt: (o) => ({
    back: [
      on(o.trim, put(bolt(), 330, -170, 1.3, 20)),
      on(o.trim, flip(put(bolt(), 350, 60, 1, 14))),
      on(o.main, put(bolt(), 236, -330, 0.6, 30)),
    ],
    front: [
      on(o.trim, put(bolt(), 300, 560, 1, 24)),
      on(o.main, flip(put(bolt(), 330, 500, 0.62, 10))),
    ],
  }),
  vine: (o) => ({
    back: [
      on(
        o.main,
        bar(
          [
            [-250, 330],
            [-380, 200],
            [-392, 20],
            [-320, -160],
            [-220, -280],
          ],
          11,
        ),
      ),
      ...leavesAlong(
        o,
        [
          [-330, 260],
          [-392, 130],
          [-396, 0],
          [-356, -110],
          [-296, -200],
          [-220, -290],
        ],
        -1,
      ),
    ],
    front: [
      on(
        o.main,
        bar(
          [
            [120, 760],
            [290, 660],
            [350, 500],
            [330, 330],
            [380, 210],
          ],
          11,
        ),
      ),
      ...leavesAlong(
        o,
        [
          [200, 720],
          [300, 630],
          [348, 520],
          [340, 400],
          [350, 290],
          [384, 200],
        ],
        1,
      ),
    ],
  }),
  hanging: (o) => ({
    back: [
      on(
        o.main,
        bar(
          [
            [330, -380],
            [220, -430],
            [60, -410],
          ],
          11,
        ),
      ),
      ...hang(o, 330, -370, 8, 1),
      ...hang(o, 226, -420, 5, 0.8),
    ].map((p) => ({ ...p, s: flip(p.s) })),
  }),
  tentacle: (o) => {
    const list = [
      tentacle(
        [
          [180, 700],
          [330, 560],
          [300, 380],
          [380, 230],
          [330, 100],
          [390, 20],
        ],
        88,
        9,
        -1,
      ),
      tentacle(
        [
          [-190, 690],
          [-340, 600],
          [-330, 430],
          [-400, 300],
          [-340, 190],
        ],
        80,
        8,
        1,
      ),
      tentacle(
        [
          [230, 260],
          [360, 110],
          [330, -60],
          [400, -190],
          [340, -300],
        ],
        64,
        8,
        -1,
      ),
      tentacle(
        [
          [-230, 240],
          [-370, 90],
          [-330, -80],
          [-390, -220],
          [-310, -320],
        ],
        64,
        8,
        1,
      ),
    ];
    const show = ({ body, suck }: (typeof list)[number], t: Tone): Piece[] => [
      on(t, body),
      carve(suck),
    ];
    return {
      back: [...show(list[2]!, o.main), ...show(list[3]!, o.trim)],
      front: [...show(list[1]!, o.main), ...show(list[0]!, o.trim)],
    };
  },
  wings: (o) => ({
    back: [1, -1].flatMap((k) =>
      range(6, (i) =>
        on(
          i % 2 ? o.trim : o.main,
          grow(
            put(
              sm([0, 0, 1], [70, -70], [240, -110], [380, -60, 1], [240, 0], [100, 40]),
              120,
              250 + i * 8,
              1.05 - i * 0.12,
              -58 + i * 24,
            ),
            k,
            1,
          ),
        ),
      ),
    ),
  }),
  batwings: (o) => ({
    back: [1, -1].flatMap((k) => [
      on(
        o.main,
        grow(
          sm(
            [110, 300, 1],
            [200, 60],
            [330, -170],
            [420, -260, 1],
            [408, -80],
            [436, 110, 1],
            [360, 90],
            [330, 250, 1],
            [270, 210],
            [220, 360, 1],
          ),
          k,
          1,
        ),
      ),
      carve(
        grow(
          joined(
            bar(
              [
                [150, 240],
                [280, 40],
                [414, -230],
              ],
              8,
            ),
            bar(
              [
                [190, 180],
                [330, 70],
                [424, 96],
              ],
              8,
            ),
            bar(
              [
                [180, 220],
                [260, 180],
                [322, 232],
              ],
              8,
            ),
          ),
          k,
          1,
        ),
      ),
    ]),
  }),
  butterfly: (o) => ({
    back: [1, -1].flatMap((k) => [
      on(
        o.main,
        grow(sm([90, 220, 1], [150, -40], [300, -220], [410, -200], [420, -40], [320, 130]), k, 1),
      ),
      on(
        o.main,
        grow(sm([110, 270, 1], [300, 190], [390, 280], [340, 430], [250, 470], [160, 390]), k, 1),
      ),
      on(o.trim, grow(sm([170, 110, 1], [230, -30], [330, -140], [366, -60], [290, 70]), k, 1)),
      on(o.trim, grow(sm([170, 290, 1], [270, 250], [320, 310], [270, 390], [210, 360]), k, 1)),
      carve(
        grow(
          joined(
            disc(384, -154, 13),
            disc(396, -100, 11),
            disc(392, -48, 9),
            disc(352, 392, 10),
            disc(368, 344, 8),
          ),
          k,
          1,
        ),
      ),
    ]),
  }),
  crystal: (o) => ({
    back: range(7, (i) => {
      const a = -72 + i * 24;
      const long = 330 + ((i * 53) % 3) * 50;
      return on(
        i % 2 ? o.trim : o.main,
        put(
          poly([-40, 0], [-40, -long * 0.72], [6, -long], [40, -long * 0.8], [40, 0]),
          0,
          330,
          1.35,
          a,
        ),
      );
    }),
    front: [
      on(o.main, put(poly([-34, 0], [-34, -150], [6, -210], [34, -160], [34, 0]), 270, 700, 1, 24)),
      on(o.trim, put(poly([-24, 0], [-24, -90], [4, -140], [24, -100], [24, 0]), 210, 730, 1, 46)),
      on(
        o.main,
        put(poly([-30, 0], [-30, -120], [-4, -180], [30, -130], [30, 0]), -280, 700, 1, -24),
      ),
      on(
        o.trim,
        put(poly([-22, 0], [-22, -80], [-4, -124], [22, -90], [22, 0]), -216, 730, 1, -44),
      ),
    ],
  }),
  thread: (o) => ({
    back: [
      on(
        o.trim,
        bar(
          [
            [-420, -180],
            [-200, -330],
            [60, -250],
            [300, -360],
            [420, -240],
          ],
          7,
        ),
      ),
      on(
        o.trim,
        bar(
          [
            [-430, 160],
            [-300, 60],
            [-180, 170],
          ],
          7,
        ),
      ),
    ],
    front: [
      on(
        o.trim,
        bar(
          [
            [-420, 430],
            [-240, 560],
            [-20, 480],
            [190, 600],
            [420, 470],
          ],
          8,
        ),
      ),
      on(
        o.trim,
        bar(
          [
            [-400, 560],
            [-200, 470],
            [40, 600],
            [240, 500],
            [410, 610],
          ],
          8,
        ),
      ),
      ...range(4, (i) => on(o.main, disc(-240 + i * 160, 520 + (i % 2 ? 20 : -6), 15))),
    ],
  }),
  chain: (o) => {
    const link = (x: number, y: number, a: number, i: number) =>
      on(
        i % 2 ? o.trim : o.main,
        put(i % 2 ? box(-9, -36, 18, 72, 9) : hoop(0, 0, 24, 13, 42), x, y, 1, a),
      );
    const line = (
      a: readonly [number, number],
      b: readonly [number, number],
      sag: number,
      n: number,
    ) =>
      range(n, (i) => {
        const t = i / (n - 1);
        const x = a[0] + (b[0] - a[0]) * t;
        const y = a[1] + (b[1] - a[1]) * t + Math.sin(Math.PI * t) * sag;
        const dy = b[1] - a[1] + Math.cos(Math.PI * t) * Math.PI * sag;
        return link(x, y, (Math.atan2(dy, b[0] - a[0]) * 180) / Math.PI + 90, i);
      });
    return {
      back: line([-430, -260], [430, -340], 40, 15),
      front: line([-400, 420], [400, 330], 150, 15),
    };
  },
  music: (o) => ({
    front: [
      on(
        o.main,
        ...range(3, (i) =>
          bar(
            [
              [-420, 480 + i * 30],
              [-220, 560 + i * 30],
              [20, 470 + i * 30],
              [240, 540 + i * 30],
              [420, 430 + i * 30],
            ],
            7,
          ),
        ),
      ),
      on(o.trim, put(note(), -290, 520, 1.1, -8), put(note(), 300, 470, 1.2, 10)),
    ],
    back: [
      on(o.trim, put(note(), 340, -180, 1.3, 14)),
      on(o.main, put(note(), -360, -60, 0.9, -12)),
    ],
  }),
} satisfies Record<string, (o: Paints) => Around>;
export type PowerId = keyof typeof POWERS;

function leavesAlong(o: Paints, pts: readonly (readonly [number, number])[], k: 1 | -1): Piece[] {
  const one = sm([0, 0, 1], [-34, -40], [-6, -110, 1], [30, -50]);
  return pts.flatMap(([x, y], i): Piece[] => [
    on(i % 2 ? o.main : o.trim, put(one, x, y, 0.8, k * 62)),
    on(i % 2 ? o.trim : o.main, put(one, x, y, 0.72, k * -44)),
  ]);
}
function hang(o: Paints, x: number, y: number, n: number, k: number): Piece[] {
  const drop = sm([0, 0, 1], [26, 16], [34, 44], [10, 40]);
  return [
    on(
      o.main,
      bar(
        [
          [x, y],
          [x + 8, y + n * 40 * k],
        ],
        7,
      ),
    ),
    ...range(n, (i) =>
      on(
        i > n - 3 ? o.main : o.trim,
        put(drop, x + 2, y + 20 + i * 40 * k, k * (1.24 - i * 0.07)),
        put(flip(drop), x + 2, y + 34 + i * 40 * k, k * (1.24 - i * 0.07)),
      ),
    ),
    on(o.main, put(sm([0, 0, 1], [14, 24], [0, 46], [-14, 24]), x + 8, y + n * 40 * k + 8, k)),
  ];
}
function note(): Loops {
  return joined(
    put(disc(0, 0, 26, 19), 0, 0, 1, -24),
    bar(
      [
        [21, -4],
        [21, -120],
      ],
      9,
    ),
    sm([17, -124, 1], [40, -92], [66, -76], [58, -30, 1], [50, -62], [17, -82, 1]),
  );
}

/* ---------- 散落的小東西：中心 (0, 0)、大約 100 × 100 ---------- */

type Bit = (o: Paints) => Piece[];
export const BITS = {
  none: () => [],
  petal: (o) => [on(o.trim, sm([0, 46, 1], [-34, 6], [-20, -40], [0, -28, 1], [20, -40], [34, 6]))],
  star: (o) => [on(o.trim, spark(4, 50, 8))],
  dot: (o) => [on(o.trim, disc(0, 0, 18))],
  leaf: (o) => [
    on(o.trim, sm([0, 50, 1], [-32, 0], [0, -56, 1], [32, 0])),
    carve(
      bar(
        [
          [0, 40],
          [0, -30],
        ],
        5,
      ),
    ),
  ],
  butterfly: (o) => [
    on(
      o.trim,
      joined(
        sm([0, 6, 1], [-20, -44], [-60, -50], [-54, 0]),
        sm([0, 6, 1], [20, -44], [60, -50], [54, 0]),
      ),
    ),
    on(
      o.main,
      joined(
        sm([0, 8, 1], [-40, 10], [-40, 46], [-10, 40]),
        sm([0, 8, 1], [40, 10], [40, 46], [10, 40]),
      ),
    ),
  ],
  bat: (o) => [
    on(
      o.main,
      sm(
        [0, -10, 1],
        [10, -26, 1],
        [20, -8],
        [44, -34],
        [84, -30, 1],
        [70, 4, 1],
        [44, 0],
        [34, 22, 1],
        [14, 12],
        [0, 34, 1],
        [-14, 12],
        [-34, 22, 1],
        [-44, 0],
        [-70, 4, 1],
        [-84, -30, 1],
        [-44, -34],
        [-20, -8],
        [-10, -26, 1],
      ),
    ),
  ],
  feather: (o) => [
    on(o.trim, sm([-30, 60, 1], [-34, 0], [0, -50], [40, -66, 1], [38, -10], [6, 40])),
    carve(
      bar(
        [
          [-22, 46],
          [22, -38],
        ],
        5,
      ),
    ),
  ],
  snow: (o) => [
    on(
      o.trim,
      joined(
        ...range(6, (i) =>
          spin(
            joined(
              bar(
                [
                  [0, 0],
                  [0, -48],
                ],
                7,
              ),
              bar(
                [
                  [-13, -44],
                  [0, -30],
                  [13, -44],
                ],
                6,
              ),
            ),
            i * 60,
          ),
        ),
      ),
    ),
  ],
  drop: (o) => [on(o.trim, sm([0, -52, 1], [30, 6], [0, 42], [-30, 6]))],
  ember: (o) => [on(o.trim, grow(flame(), 0.4))],
  heart: (o) => [on(o.trim, heart(0.44))],
  gear: (o) => [
    on(
      o.main,
      cut(
        joined(
          disc(0, 0, 34),
          around(8, () => box(-8, -46, 16, 16)),
        ),
        disc(0, 0, 14),
      ),
    ),
  ],
  eye: (o) => [
    on(o.main, sm([-54, 0, 1], [0, -32], [54, 0, 1], [0, 32])),
    carve(disc(0, 0, 19)),
    on(o.trim, disc(0, 0, 10)),
  ],
  gem: (o) => [on(o.trim, poly([0, -48], [28, 0], [0, 48], [-28, 0]))],
  moon: (o) => [on(o.trim, spin(crescent(38, 32, 0, -15), 60))],
  dice: (o) => [
    on(o.main, put(box(-32, -32, 64, 64, 12), 0, 0, 1, 14)),
    carve(put(joined(disc(-14, -14, 7), disc(14, 14, 7), disc(0, 0, 7)), 0, 0, 1, 14)),
  ],
  card: (o) => [
    on(o.main, put(box(-28, -40, 56, 80, 8), 0, 0, 1, 16)),
    carve(put(heart(0.17), 0, 0, 1, 16)),
  ],
  note: (o) => [on(o.trim, put(note(), -14, 34, 0.7))],
  key: (o) => [on(o.trim, put(glyph('key'), 0, 0, 0.9, 40))],
  skull: (o) => [on(o.main, put(glyph('skull'), 0, 0, 0.8))],
  motif: () => [],
} satisfies Record<string, Bit>;
export type BitId = keyof typeof BITS;

/** 放小東西的位置（避開臉）：前面的先用 */
const SPOTS: readonly (readonly [x: number, y: number, size: number, deg: number])[] = [
  [330, -300, 1.1, 24],
  [-350, 330, 1, -30],
  [360, 380, 0.9, 40],
  [-330, -270, 0.8, -14],
  [310, 620, 1, 14],
  [-300, 640, 0.8, 30],
  [396, -80, 0.7, -20],
  [-396, 60, 0.7, 50],
  [200, -420, 0.62, 10],
  [-210, -400, 0.56, -36],
  [400, 180, 0.56, 66],
  [-400, 480, 0.6, -60],
];
export const MAX_BITS = SPOTS.length;
export function bits(id: BitId, n: number, o: Paints, motif: Loops): Piece[] {
  const list: Piece[] = id === 'motif' ? [on(o.trim, grow(motif, 0.9))] : BITS[id](o);
  return SPOTS.slice(0, n).flatMap(([x, y, k, a]) =>
    list.map((p) => ({ ...p, s: put(p.s, x, y, k, a) })),
  );
}
