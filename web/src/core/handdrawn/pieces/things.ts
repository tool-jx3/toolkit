/** 手繪的小東西：緞帶與布、星月與魔法、點心、古董 */
import {
  along,
  arc,
  blade,
  blob,
  box,
  brush,
  curve,
  dot,
  loop,
  type Mark,
  mirrored,
  oval,
  petal,
  place,
  polar,
  poly,
  ring,
  round,
  spin,
  stick,
  type Tone,
  veil,
} from '../marks';
import { FLOWERS } from './flowers';
import type { Green } from './greens';

type P = readonly [number, number];
const starPts = (r: number, n: number, inner: number, turn = -90): P[] =>
  poly(
    ...Array.from({ length: n * 2 }, (_, i) => polar(i % 2 ? r * inner : r, turn + (180 * i) / n)),
  );
/** 四角的閃光 */
export const twinkle = (r: number, tone: Tone): Mark => blob(curveStar(r), tone);
const curveStar = (r: number): P[] => {
  const out: P[] = [];
  for (let i = 0; i < 4; i++) {
    const [a, b, c] = [polar(r, i * 90 - 90), polar(r * 0.16, i * 90 - 45), polar(r, i * 90)];
    for (let j = 0; j < 8; j++) {
      const t = j / 8;
      out.push([
        a[0] * (1 - t) ** 2 + 2 * b[0] * t * (1 - t) + c[0] * t * t,
        a[1] * (1 - t) ** 2 + 2 * b[1] * t * (1 - t) + c[1] * t * t,
      ]);
    }
  }
  return out;
};
/** 手畫的米字星 */
const scratchStar = (r: number, tone: Tone, w = 0.17): Mark[] =>
  [0, 60, 120].map((a, i) => {
    const [x, y] = polar(r * (1 - i * 0.06), a - 82);
    return stick([-x, -y], [x * 0.94, y * 1.02], r * w, tone, [0.7, 0.6]);
  });

/* ---------- 緞帶與布 ---------- */

export const bowTie = (): Mark[] => [
  blob(poly([-5, 2], [-20, 40], [-48, 84], [-30, 78], [-22, 92], [-6, 50], [4, 6]), 'main'),
  blob(poly([5, 2], [20, 40], [50, 82], [32, 78], [26, 92], [8, 50], [-4, 6]), 'main'),
  {
    ...brush(
      [
        [-8, 20],
        [-20, 54],
        [-30, 72],
      ],
      2,
      'deep',
      [0.4, 0.2],
    ),
    a: 0.5,
    veil: true,
  },
  {
    ...brush(
      [
        [8, 20],
        [20, 54],
        [32, 72],
      ],
      2,
      'deep',
      [0.4, 0.2],
    ),
    a: 0.5,
    veil: true,
  },
  ...[-1, 1].flatMap((s) => {
    const f = (pts: P[]): P[] => pts.map(([x, y]) => [x * s, y]);
    return [
      blob(
        f(loop([6, -4], [30, -30], [66, -42], [80, -24], [78, 14], [60, 24], [30, 12], [8, 6])),
        'main',
      ),
      blob(f(loop([22, -3], [44, -15], [68, -20], [70, 2], [60, 9], [38, 6])), 'deep'),
      {
        ...brush(
          f([
            [8, -2],
            [32, -20],
            [58, -30],
          ]),
          2.4,
          'pale',
          [0.3, 0.2],
        ),
        a: 0.7,
        veil: true,
      },
      {
        ...brush(
          f([
            [10, 4],
            [30, 6],
            [52, 16],
          ]),
          1.8,
          'deep',
          [0.4, 0.2],
        ),
        a: 0.5,
        veil: true,
      },
    ];
  }),
  blob(round(-11, -14, 22, 27, 8), 'main'),
  {
    ...brush(
      [
        [-4, -9],
        [-5, 0],
        [-3, 8],
      ],
      1.8,
      'deep',
      [0.3, 0.3],
    ),
    a: 0.55,
    veil: true,
  },
  {
    ...brush(
      [
        [4, -9],
        [5, 0],
        [3, 8],
      ],
      1.8,
      'deep',
      [0.3, 0.3],
    ),
    a: 0.45,
    veil: true,
  },
];
const thinBow = (): Mark[] => [
  brush(
    [
      [0, 0],
      [-34, -34],
      [-68, -28],
      [-62, 2],
      [-28, 6],
      [0, 0],
    ],
    6.5,
    'main',
    [0.7, 0.7],
  ),
  brush(
    [
      [0, 0],
      [34, -36],
      [70, -26],
      [62, 4],
      [28, 7],
      [0, 0],
    ],
    6.5,
    'main',
    [0.7, 0.7],
  ),
  brush(
    [
      [0, 0],
      [-14, 36],
      [-40, 58],
      [-34, 88],
    ],
    6,
    'main',
    [0.7, 0.4],
  ),
  brush(
    [
      [0, 0],
      [16, 34],
      [36, 62],
      [26, 92],
    ],
    6,
    'main',
    [0.7, 0.4],
  ),
  blob(oval(0, 0, 8.6, 8), 'deep'),
];
const ribbonWave = (): Mark[] => {
  const top: P[] = [
    [-96, 10],
    [-60, -26],
    [-20, -6],
    [18, 22],
    [56, 8],
    [96, -26],
  ];
  const mid = curve(top);
  const w = 24;
  const seg = (a: number, b: number, tone: Tone): Mark => {
    const n = 14;
    const up = Array.from({ length: n + 1 }, (_, i) => along(mid, a + ((b - a) * i) / n)).map(
      ({ x, y }): P => [x, y - w / 2],
    );
    return blob([...up, ...up.map(([x, y]): P => [x, y + w]).reverse()], tone);
  };
  return [
    seg(0, 0.24, 'main'),
    seg(0.2, 0.46, 'deep'),
    seg(0.42, 0.78, 'main'),
    seg(0.75, 1, 'deep'),
    {
      ...brush(
        top.map(([x, y]): P => [x, y - 6]),
        1.4,
        'pale',
        [0.3, 0.3],
      ),
      a: 0.6,
      veil: true,
    },
  ];
};
const banner = (): Mark[] => [
  blob(poly([-94, -2], [-60, -10], [-60, 26], [-94, 34], [-82, 16]), 'deep'),
  blob(poly([94, -2], [60, -10], [60, 26], [94, 34], [82, 16]), 'deep'),
  blob([...arc(0, 60, 150, 90, -118, -62), ...arc(0, 98, 150, 90, -62, -118)], 'main'),
  { ...brush(arc(0, 65, 148, 90, -116, -64), 1.3, 'paper', [0.8, 0.8]), a: 0.7, veil: true },
  { ...brush(arc(0, 93, 148, 90, -116, -64), 1.3, 'paper', [0.8, 0.8]), a: 0.7, veil: true },
];
/** 一片綁起來的窗簾（往左收） */
export const drape = (): Mark[] => [
  blob(
    loop(
      [-46, -96],
      [-20, -99],
      [40, -97],
      [48, -90],
      [44, -50],
      [24, 6],
      [0, 28],
      [-16, 26],
      [-42, -2],
      [-48, -50],
    ),
    'main',
  ),
  ...(
    [
      [
        [-40, -90],
        [-10, -58],
        [42, -86],
      ],
      [
        [-44, -66],
        [-8, -30],
        [42, -66],
      ],
      [
        [-44, -40],
        [-14, -6],
        [34, -34],
      ],
      [
        [-42, -16],
        [-18, 12],
        [20, 2],
      ],
    ] as P[][]
  ).map((p) => ({
    ...brush(p, 5, 'deep', [0.1, 0.1]),
    a: 0.55,
    veil: true,
  })),
  ...(
    [
      [
        [-36, -84],
        [-8, -52],
        [38, -80],
      ],
      [
        [-40, -58],
        [-10, -22],
        [36, -56],
      ],
    ] as P[][]
  ).map((p) => ({ ...brush(p, 2.4, 'pale', [0.1, 0.1]), a: 0.6, veil: true })),
  blob(
    loop([-18, 26], [-4, 24], [12, 60], [18, 96], [0, 99], [-26, 98], [-42, 95], [-36, 60]),
    'main',
  ),
  ...(
    [
      [-30, 92, -14],
      [-14, 95, -9],
      [2, 95, -4],
      [12, 90, 0],
    ] as const
  ).map(([x, y, u]) => ({
    ...brush(
      [
        [u, 34],
        [(u + x) / 2 + 1, 62],
        [x, y],
      ],
      3.4,
      'deep',
      [0.4, 0.1],
    ),
    a: 0.5,
    veil: true,
  })),
  brush(
    [
      [-21, 25],
      [-6, 30],
      [9, 23],
    ],
    8,
    'accent',
    [0.9, 0.9],
  ),
  stick([8, 26], [16, 46], 2.4, 'accent'),
  blob(poly([12, 44], [20, 42], [25, 62], [14, 64]), 'accent'),
  /* 下襬的一排小流蘇 */
  ...[-38, -28, -18, -8, 2, 12].map((x) => stick([x, 95], [x - 1, 106], 4, 'accent', [1, 0.6])),
];
const curtains = (): Mark[] => {
  const one = drape();
  return [
    ...place(one, { x: 62, y: 6, flip: true }),
    ...place(one, { x: -62, y: 6 }),
    blob(
      loop(
        [-112, -98],
        [-60, -102],
        [0, -100],
        [60, -102],
        [112, -98],
        [112, -78],
        [84, -62],
        [56, -78],
        [28, -62],
        [0, -78],
        [-28, -62],
        [-56, -78],
        [-84, -62],
        [-112, -78],
      ),
      'deep',
    ),
    ...[-84, -28, 28, 84].map((x) => ({
      ...brush(
        [
          [x - 22, -92],
          [x, -74],
          [x + 22, -92],
        ],
        2,
        'pale',
        [0.1, 0.1],
      ),
      a: 0.6,
      veil: true,
    })),
    brush(
      [
        [-114, -99],
        [0, -103],
        [114, -99],
      ],
      5,
      'accent',
      [1, 1],
    ),
  ];
};
const doily = (): Mark[] => [
  ...spin(16, () => [dot(0, -76, 17, 'paper'), { ...dot(0, -78, 5, 'main'), a: 0.75 }]),
  blob(oval(0, 0, 76), 'paper'),
  ...spin(16, () => [
    {
      ...(blob(petal(17, 8), 'main').pts
        ? blob(
            petal(17, 8).map(([x, y]): P => [x, y - 47]),
            'main',
          )
        : dot(0, 0, 1)),
      a: 0.7,
    },
  ]),
  ...spin(8, () => [
    {
      ...blob(
        petal(25, 13).map(([x, y]): P => [x, y - 14]),
        'main',
      ),
      a: 0.7,
    },
  ]),
  { ...ring(oval(0, 0, 43), 1.4, 'main'), a: 0.7 },
  { ...ring(oval(0, 0, 68), 1.4, 'main'), a: 0.7 },
  { ...dot(0, 0, 6, 'main'), a: 0.7 },
];
const tassel = (): Mark[] => [
  brush(
    [
      [0, -92],
      [16, -78],
      [0, -62],
      [-14, -48],
      [0, -36],
    ],
    4,
    'accent',
    [1, 1],
  ),
  brush(
    [
      [0, -92],
      [-16, -78],
      [0, -62],
      [14, -48],
      [0, -36],
    ],
    4,
    'accent',
    [1, 1],
  ),
  dot(0, -30, 11, 'main'),
  blob(round(-13, -22, 26, 12, 4), 'accent'),
  ...Array.from({ length: 11 }, (_, i) =>
    brush(
      [
        [(i - 5) * 2.2, -10],
        [(i - 5) * 4.2, 30],
        [(i - 5) * 4.6 + (i % 2) * 2, 86 - Math.abs(i - 5) * 1.6],
      ],
      5,
      i % 3 ? 'main' : 'deep',
      [1, 0.4],
    ),
  ),
];
const flags = (): Mark[] => {
  const mid = curve([
    [-98, -30],
    [-40, 4],
    [30, 2],
    [98, -36],
  ]);
  const T: Tone[] = ['main', 'paper', 'accent', 'main', 'pale', 'main', 'accent'];
  return [
    ...T.flatMap((tone, i) => {
      const p = along(mid, 0.08 + i * 0.14);
      return place(
        [
          blob(poly([-12, 0], [12, 0], [0, 32]), tone),
          { ...ring(poly([-9, 3], [9, 3], [0, 26]), 0.9, 'ink'), a: 0.35, veil: true },
        ],
        { ...p, turn: p.turn - 90 },
      );
    }),
    brush(
      [
        [-98, -30],
        [-40, 4],
        [30, 2],
        [98, -36],
      ],
      2.6,
      'ink',
      [0.8, 0.8],
    ),
    ...place(bowTie(), { x: -96, y: -30, scale: 0.2 }),
    ...place(bowTie(), { x: 97, y: -36, scale: 0.2 }),
  ];
};

export const RIBBONS = {
  bow: { name: '蝴蝶結', marks: bowTie },
  thinbow: { name: '細緞帶蝴蝶結', marks: thinBow },
  streamer: { name: '飄動的緞帶', marks: ribbonWave },
  banner: { name: '緞帶橫幅', marks: banner },
  drape: { name: '收起來的窗簾', marks: drape },
  curtains: { name: '舞台布幕', marks: curtains },
  doily: { name: '蕾絲墊', marks: doily },
  tassel: { name: '流蘇', marks: tassel },
  flags: { name: '三角旗串', marks: flags },
} satisfies Record<string, Green>;

/* ---------- 星月與魔法 ---------- */

const moon = (): Mark[] => [
  blob([...arc(0, 0, 78, 78, -53.5, -324), ...arc(26, -4, 62, 62, 53.5, 289)], 'main'),
  ...[
    [-52, -18, 8],
    [-44, 26, 11],
    [-20, 56, 6],
    [-38, -46, 5],
  ].map(([x, y, r]) => ({ ...dot(x!, y!, r!, 'deep'), a: 0.35, veil: true })),
  ...place([twinkle(20, 'accent')], { x: 40, y: -26 }),
  ...place([twinkle(11, 'accent')], { x: 20, y: 22 }),
];
const moonface = (): Mark[] => [
  ...moon().slice(0, 1),
  brush(
    [
      [-34, -12],
      [-26, -7],
      [-17, -12],
    ],
    2.4,
    'ink',
    [0.4, 0.4],
  ),
  brush(
    [
      [-10, 2],
      [-3, 8],
      [-12, 12],
    ],
    2,
    'ink',
    [0.4, 0.4],
  ),
  brush(
    [
      [-26, 24],
      [-19, 29],
      [-10, 25],
    ],
    2.4,
    'ink',
    [0.4, 0.4],
  ),
  { ...dot(-36, 10, 7, 'deep'), a: 0.35, veil: true },
  stick([20, -58], [30, 14], 1.2, 'accent'),
  blob(starPts(17, 5, 0.46), 'accent').pts
    ? {
        ...blob(
          starPts(17, 5, 0.46).map(([x, y]): P => [x + 32, y + 30]),
          'accent',
        ),
      }
    : dot(0, 0, 1),
];
const sun = (): Mark[] => [
  ...spin(12, (i) => [
    i % 2
      ? brush(
          [
            [-3, -46],
            [5, -62],
            [-4, -76],
            [2, -88],
          ],
          9,
          'accent',
          [1, 0.1],
        )
      : blob(poly([-10, -44], [10, -44], [0, -90]), 'main'),
  ]),
  blob(oval(0, 0, 45), 'main'),
  { ...ring(oval(0, 0, 38), 1.6, 'deep'), a: 0.5, veil: true },
  ...[-14, 14].map((x) =>
    brush(
      [
        [x - 7, -4],
        [x, -9],
        [x + 7, -4],
      ],
      2.6,
      'ink',
      [0.4, 0.4],
    ),
  ),
  brush(
    [
      [-12, 14],
      [0, 21],
      [12, 14],
    ],
    2.6,
    'ink',
    [0.4, 0.4],
  ),
  ...[-24, 24].map((x) => ({ ...dot(x, 9, 7, 'deep'), a: 0.35, veil: true })),
];
const stars = (): Mark[] => [
  ...place(
    [
      blob(starPts(44, 5, 0.46), 'main'),
      {
        ...brush(
          [
            [-10, -22],
            [-18, -8],
          ],
          3,
          'paper',
          [0.4, 0.4],
        ),
        a: 0.6,
        veil: true,
      },
    ],
    { x: -20, y: 14, turn: -10 },
  ),
  ...place([blob(starPts(24, 5, 0.46), 'main')], { x: 46, y: -36, turn: 14 }),
  ...place([blob(starPts(16, 5, 0.46), 'accent')], { x: 52, y: 36, turn: -6 }),
  ...place([twinkle(16, 'accent')], { x: -52, y: -50 }),
];
const comet = (): Mark[] => [
  ...[
    [-6, 8, 'pale'],
    [0, 5, 'main'],
    [7, 6, 'deep'],
    [14, 3, 'main'],
  ].map(([d, w, t]) =>
    brush(
      [
        [-34 + (d as number) * 0.7, 34 + (d as number) * 0.4],
        [20 + (d as number), -16 + (d as number)],
        [92, -62 + (d as number) * 0.8],
      ],
      (w as number) * 2,
      t as Tone,
      [1, 0.05],
    ),
  ),
  ...place([blob(starPts(37, 8, 0.4), 'paper'), { ...ring(starPts(37, 8, 0.4), 2, 'ink') }], {
    x: -44,
    y: 42,
  }),
  dot(66, -28, 2.6, 'accent'),
  dot(30, 26, 3.4, 'accent'),
];
const planet = (): Mark[] => {
  const tilt = -18;
  const band = (a: number, b: number): Mark => ({
    ...place([blob([...arc(0, 0, 94, 25, a, b), ...arc(0, 0, 70, 15, b, a)], 'accent')], {
      turn: tilt,
    })[0]!,
  });
  return [
    band(180, 360),
    blob(oval(0, 0, 52), 'main'),
    ...[-26, -4, 20].map((y, i) => ({
      ...place(
        [
          brush(
            [
              [-44, y],
              [0, y + 9],
              [44, y],
            ],
            8 - i,
            i % 2 ? 'pale' : 'deep',
            [0.2, 0.2],
          ),
        ],
        { turn: tilt },
      )[0]!,
      a: 0.5,
      veil: true,
    })),
    band(0, 180),
    ...place([twinkle(12, 'accent')], { x: 70, y: -54 }),
    dot(-68, 46, 3.6, 'main'),
  ];
};
const cloud = (): Mark[] => [
  blob(
    loop(
      [-78, 24],
      [-88, 2],
      [-66, -16],
      [-48, -12],
      [-38, -42],
      [-6, -50],
      [16, -30],
      [38, -38],
      [62, -20],
      [60, -4],
      [84, 2],
      [86, 24],
      [40, 32],
      [-40, 32],
    ),
    'main',
  ),
  {
    ...brush(
      [
        [-34, -8],
        [-28, -26],
        [-8, -32],
      ],
      3.4,
      'paper',
      [0.2, 0.2],
    ),
    a: 0.8,
    veil: true,
  },
  {
    ...brush(
      [
        [22, -8],
        [40, -22],
        [54, -10],
      ],
      3,
      'paper',
      [0.2, 0.2],
    ),
    a: 0.8,
    veil: true,
  },
  {
    ...brush(
      [
        [-68, 22],
        [0, 27],
        [70, 21],
      ],
      4,
      'deep',
      [0.1, 0.1],
    ),
    a: 0.3,
    veil: true,
  },
];
const rainCloud = (): Mark[] => [
  ...place(cloud(), { y: -30 }),
  ...[
    [-54, 22],
    [-28, 44],
    [0, 24],
    [26, 46],
    [54, 22],
  ].map(([x, y]) =>
    blob(loop([x!, y! - 14], [x! + 8, y! + 4], [x!, y! + 13], [x! - 8, y! + 4]), 'main'),
  ),
];
const facet = (out: P[], lines: [P, P, Tone, number][], shade: [P[], Tone, number][]): Mark[] => [
  blob(poly(...out), 'main'),
  ...shade.map(([p, t, a]) => veil(poly(...p), t, a)),
  ...lines.map(([a, b, t, w]): Mark => ({ ...stick(a, b, w, t, [0.9, 0.9]), a: 0.8, veil: true })),
];
const diamond = (): Mark[] => [
  ...facet(
    [
      [-44, -46],
      [44, -46],
      [78, -10],
      [0, 74],
      [-78, -10],
    ],
    [
      [[-78, -10], [78, -10], 'deep', 1.6],
      [[-44, -46], [-28, -10], 'deep', 1.4],
      [[0, -46], [-28, -10], 'deep', 1.4],
      [[0, -46], [28, -10], 'deep', 1.4],
      [[44, -46], [28, -10], 'deep', 1.4],
      [[-28, -10], [0, 72], 'deep', 1.4],
      [[28, -10], [0, 72], 'deep', 1.4],
    ],
    [
      [
        [
          [-44, -46],
          [0, -46],
          [-28, -10],
        ],
        'paper',
        0.6,
      ],
      [
        [
          [28, -10],
          [78, -10],
          [0, 74],
        ],
        'deep',
        0.5,
      ],
      [
        [
          [0, -46],
          [28, -10],
          [-28, -10],
        ],
        'pale',
        0.5,
      ],
      [
        [
          [-78, -10],
          [-28, -10],
          [-14, 30],
        ],
        'pale',
        0.6,
      ],
      [
        [
          [44, -46],
          [78, -10],
          [28, -10],
        ],
        'deep',
        0.3,
      ],
    ],
  ),
  ...place([twinkle(14, 'accent')], { x: 66, y: -48 }),
];
const emerald = (): Mark[] =>
  facet(
    [
      [-26, -80],
      [26, -80],
      [46, -58],
      [46, 58],
      [26, 80],
      [-26, 80],
      [-46, 58],
      [-46, -58],
    ],
    [
      [[-26, -80], [-14, -52], 'deep', 1.4],
      [[26, -80], [14, -52], 'deep', 1.4],
      [[46, -58], [26, -42], 'deep', 1.4],
      [[46, 58], [26, 42], 'deep', 1.4],
      [[26, 80], [14, 52], 'deep', 1.4],
      [[-26, 80], [-14, 52], 'deep', 1.4],
      [[-46, 58], [-26, 42], 'deep', 1.4],
      [[-46, -58], [-26, -42], 'deep', 1.4],
    ],
    [
      [
        [
          [-14, -52],
          [14, -52],
          [26, -42],
          [26, 42],
          [14, 52],
          [-14, 52],
          [-26, 42],
          [-26, -42],
        ],
        'pale',
        0.45,
      ],
      [
        [
          [46, -58],
          [46, 58],
          [26, 42],
          [26, -42],
        ],
        'deep',
        0.5,
      ],
      [
        [
          [-26, 80],
          [26, 80],
          [14, 52],
          [-14, 52],
        ],
        'deep',
        0.35,
      ],
      [
        [
          [-16, -40],
          [4, -44],
          [-18, 8],
        ],
        'paper',
        0.75,
      ],
      [
        [
          [16, 34],
          [20, 0],
          [2, 40],
        ],
        'paper',
        0.4,
      ],
    ],
  );
const crystals = (): Mark[] => {
  const one = (w: number, h: number): Mark[] => [
    blob(poly([-w, 0], [-w, -h * 0.72], [-w * 0.1, -h], [w, -h * 0.66], [w, 0]), 'main'),
    veil(poly([w * 0.2, 0], [w * 0.2, -h * 0.68], [w, -h * 0.66], [w, 0]), 'deep', 0.55),
    veil(poly([-w, 0], [-w, -h * 0.72], [-w * 0.5, -h * 0.64], [-w * 0.5, 0]), 'paper', 0.4),
    { ...stick([w * 0.2, -h * 0.66], [-w * 0.1, -h * 0.98], 1.2, 'deep'), a: 0.7, veil: true },
  ];
  return [
    ...place(one(13, 74), { x: -36, y: 60, turn: -34 }),
    ...place(one(13, 84), { x: 38, y: 60, turn: 32 }),
    ...place(one(16, 112), { x: -18, y: 64, turn: -12 }),
    ...place(one(15, 98), { x: 20, y: 64, turn: 14 }),
    ...place(one(18, 136), { x: 2, y: 68, turn: 1 }),
    ...place(one(11, 48), { x: -16, y: 74, turn: -22 }),
    ...place(one(11, 44), { x: 24, y: 74, turn: 24 }),
    blob(loop([-62, 72], [-30, 62], [0, 70], [34, 62], [64, 72], [40, 84], [-38, 84]), 'ink'),
  ];
};
const wand = (): Mark[] =>
  place(
    [
      brush(
        [
          [0, -26],
          [-3, 30],
          [0, 96],
        ],
        7,
        'ink',
        [0.8, 1],
      ),
      brush(
        [
          [-6, 74],
          [6, 66],
        ],
        3,
        'accent',
      ),
      brush(
        [
          [-6, 60],
          [6, 52],
        ],
        3,
        'accent',
      ),
      blob(
        starPts(37, 5, 0.48).map(([x, y]): P => [x, y - 56]),
        'accent',
      ),
      { ...dot(0, -55, 9, 'main') },
      ...place(bowTie(), { y: -18, scale: 0.3 }),
      ...place([twinkle(12, 'main')], { x: 46, y: -70 }),
      ...place([twinkle(8, 'main')], { x: -44, y: -40 }),
    ],
    { turn: 28 },
  );
const butterfly = (): Mark[] => [
  ...[-1, 1].flatMap((s) => {
    const f = (pts: P[]): P[] => pts.map(([x, y]) => [x * s, y]);
    return [
      blob(f(loop([2, 2], [18, 6], [44, 14], [56, 36], [44, 58], [26, 54], [12, 34])), 'deep'),
      blob(f(loop([2, -4], [20, -40], [54, -64], [82, -56], [82, -26], [58, -2], [24, 6])), 'main'),
      ...(
        [
          [
            [4, -2],
            [36, -34],
            [70, -48],
          ],
          [
            [4, 0],
            [40, -20],
            [74, -28],
          ],
          [
            [4, 2],
            [32, -6],
            [56, -8],
          ],
        ] as P[][]
      ).map((p) => ({ ...brush(f(p), 1.6, 'ink', [0.8, 0.2]), a: 0.6, veil: true })),
      ...[
        [70, -44, 5],
        [66, -28, 4.4],
        [54, -12, 3.6],
        [42, 42, 5],
        [30, 44, 3.6],
      ].map(([x, y, r]) => ({ ...dot(x! * s, y!, r!, 'paper'), a: 0.75, veil: true })),
    ];
  }),
  brush(
    [
      [0, -22],
      [0, 10],
      [0, 40],
    ],
    7,
    'ink',
    [0.7, 0.3],
  ),
  brush(
    [
      [-1, -20],
      [-8, -42],
      [-20, -50],
    ],
    1.4,
  ),
  brush(
    [
      [1, -20],
      [8, -42],
      [20, -50],
    ],
    1.4,
  ),
];
const moth = (): Mark[] => [
  ...[-1, 1].flatMap((s) => {
    const f = (pts: P[]): P[] => pts.map(([x, y]) => [x * s, y]);
    return [
      blob(f(loop([2, 4], [24, 8], [46, 24], [40, 52], [26, 86], [20, 56], [8, 30])), 'pale'),
      blob(
        f(loop([2, -8], [30, -34], [64, -46], [92, -34], [78, -14], [70, 10], [40, 10], [12, 8])),
        'main',
      ),
      blob(f(oval(56, -16, 10)), 'accent'),
      dot(56 * s, -16, 4.4, 'ink'),
      blob(f(oval(28, 36, 6.4)), 'accent'),
      dot(28 * s, 36, 2.8, 'ink'),
      {
        ...brush(
          f([
            [8, -8],
            [40, -34],
            [86, -34],
          ]),
          3.4,
          'deep',
          [0.6, 0.3],
        ),
        a: 0.7,
        veil: true,
      },
      brush(
        f([
          [2, -26],
          [14, -42],
          [28, -44],
        ]),
        4,
        'ink',
        [0.5, 0.2],
      ),
    ];
  }),
  blob(mirrored([0, -28], [8, -20], [9, 0], [6, 28], [0, 36]), 'ink'),
];
export const plume = (): Mark[] =>
  place(
    [
      blob(
        loop(
          [2, 74],
          [-14, 50],
          [-22, 10],
          [-17, -40],
          [0, -92],
          [16, -66],
          [23, -16],
          [18, 30],
          [8, 62],
        ),
        'main',
      ),
      ...[-46, -22, 4, 30].flatMap((y) => [
        {
          ...brush(
            [
              [0, y + 16],
              [-9, y + 5],
              [-18, y - 1],
            ],
            1.4,
            'deep',
            [0.8, 0.1],
          ),
          a: 0.55,
          veil: true,
        },
        {
          ...brush(
            [
              [1, y + 12],
              [10, y + 1],
              [19, y - 6],
            ],
            1.4,
            'deep',
            [0.8, 0.1],
          ),
          a: 0.55,
          veil: true,
        },
      ]),
      veil(poly([-23, 22], [-8, 32], [-20, 30]), 'paper', 1),
      veil(poly([23, 2], [8, 14], [21, 11]), 'paper', 1),
      brush(
        [
          [0, -84],
          [2, 0],
          [4, 98],
        ],
        2.8,
        'ink',
        [0.3, 0.9],
      ),
    ],
    { turn: 22 },
  );
const wings = (): Mark[] =>
  [-1, 1].flatMap((s) => {
    const out: Mark[] = [];
    for (const [n, len, w, tone] of [
      [7, 74, 17, 'main'],
      [6, 50, 15, 'pale'],
      [5, 30, 12, 'main'],
    ] as const)
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        out.push(
          ...place(
            [
              blob(petal(len * (1 - t * 0.44), w, 0.72), tone),
              {
                ...stick([0, -6], [0, -len * (1 - t * 0.44) * 0.8], 1, 'deep'),
                a: 0.4,
                veil: true,
              },
            ],
            { x: s * (62 - t * 50), y: -34 + t * 18, turn: s * (118 + t * 50) },
          ),
        );
      }
    out.push(
      brush(
        [
          [s * 6, 2],
          [s * 26, -30],
          [s * 64, -42],
        ],
        10,
        'main',
        [0.5, 0.7],
      ),
    );
    return out;
  });
const potion = (): Mark[] => [
  blob(round(-9, -82, 18, 16, 3), 'accent'),
  blob(round(-13, -68, 26, 8, 3), 'gray'),
  blob(
    loop(
      [-10, -60],
      [10, -60],
      [11, -30],
      [40, 2],
      [52, 40],
      [34, 72],
      [0, 79],
      [-34, 72],
      [-52, 40],
      [-40, 2],
      [-11, -30],
    ),
    'paper',
  ),
  blob(
    loop(
      [-46, 18],
      [-20, 12],
      [0, 20],
      [24, 12],
      [47, 18],
      [50, 42],
      [32, 68],
      [0, 75],
      [-32, 68],
      [-50, 42],
    ),
    'main',
  ),
  {
    ...ring(
      loop(
        [-10, -60],
        [10, -60],
        [11, -30],
        [40, 2],
        [52, 40],
        [34, 72],
        [0, 79],
        [-34, 72],
        [-52, 40],
        [-40, 2],
        [-11, -30],
      ),
      2.4,
      'ink',
    ),
  },
  ...[
    [-18, 40, 6],
    [6, 32, 4],
    [20, 50, 7],
    [-6, 58, 4],
    [2, 4, 4],
    [-10, -8, 3],
  ].map(([x, y, r]) => ({ ...dot(x!, y!, r!, 'pale'), a: 0.9 })),
  {
    ...brush(
      [
        [-30, 14],
        [-39, 36],
        [-34, 54],
      ],
      4,
      'paper',
      [0.3, 0.3],
    ),
    a: 0.7,
    veil: true,
  },
  ...place(bowTie(), { y: -52, scale: 0.28 }),
];
const orb = (): Mark[] => [
  blob(poly([-34, 58], [34, 58], [48, 86], [-48, 86]), 'accent'),
  blob(round(-54, 80, 108, 11, 4), 'accent'),
  blob(oval(0, 0, 62), 'main'),
  {
    ...brush(
      [
        [-34, 20],
        [-10, 2],
        [14, 24],
        [40, 4],
      ],
      10,
      'deep',
      [0.1, 0.1],
    ),
    a: 0.5,
    veil: true,
  },
  {
    ...brush(
      [
        [-40, -10],
        [-8, -20],
        [24, -6],
      ],
      7,
      'pale',
      [0.1, 0.1],
    ),
    a: 0.7,
    veil: true,
  },
  {
    ...brush(
      [
        [-42, -26],
        [-30, -42],
        [-14, -50],
      ],
      6,
      'paper',
      [0.3, 0.3],
    ),
    a: 0.85,
    veil: true,
  },
  ...place([twinkle(15, 'paper')], { x: 18, y: -20 }),
  ...place([twinkle(9, 'paper')], { x: -14, y: 22 }),
  brush(
    [
      [-46, 46],
      [0, 62],
      [46, 46],
    ],
    7,
    'accent',
    [0.6, 0.6],
  ),
];
const heartGem = (): Mark[] => [
  ...[-1, 1].flatMap((s) =>
    [0, 1, 2].flatMap((i) =>
      place(
        [
          blob(petal(46 - i * 9, 14, 0.7), 'paper'),
          { ...ring(petal(46 - i * 9, 14, 0.7), 1.2, 'gray') },
        ],
        { x: s * 36, y: -12 + i * 12, turn: s * (58 + i * 24) },
      ),
    ),
  ),
  blob(mirrored([0, -26], [14, -46], [38, -44], [46, -20], [32, 14], [0, 52]), 'main'),
  veil(poly([0, -26], [22, -16], [0, 48]), 'deep', 0.4),
  veil(loop([-32, -20], [-22, -36], [-10, -30], [-22, -16]), 'paper', 0.8),
  {
    ...brush(
      [
        [-42, -14],
        [-20, -14],
        [0, -24],
        [20, -14],
        [42, -14],
      ],
      1.4,
      'deep',
      [0.6, 0.6],
    ),
    a: 0.6,
    veil: true,
  },
];

export const SKY = {
  moon: { name: '弦月', marks: moon },
  moonface: { name: '月亮的臉', marks: moonface },
  sun: { name: '太陽', marks: sun },
  stars: { name: '星星', marks: stars },
  comet: { name: '流星', marks: comet },
  planet: { name: '行星', marks: planet },
  cloud: { name: '雲', marks: cloud },
  rain: { name: '下雨的雲', marks: rainCloud },
  diamond: { name: '鑽石', marks: diamond },
  emerald: { name: '方形寶石', marks: emerald },
  crystals: { name: '水晶簇', marks: crystals },
  heartgem: { name: '有翅膀的寶石', marks: heartGem },
  wand: { name: '魔杖', marks: wand },
  potion: { name: '魔藥', marks: potion },
  orb: { name: '水晶球', marks: orb },
  butterfly: { name: '蝴蝶', marks: butterfly },
  moth: { name: '月蛾', marks: moth },
  plume: { name: '羽毛', marks: plume },
  wings: { name: '翅膀', marks: wings },
} satisfies Record<string, Green>;

/* ---------- 點心 ---------- */

const berry = (k = 1): Mark[] =>
  place(
    [
      blob(mirrored([0, -18], [18, -20], [23, -4], [12, 20], [0, 29]), 'main'),
      ...[
        [-9, -6],
        [3, -8],
        [12, -4],
        [-4, 4],
        [7, 6],
        [0, 16],
        [-11, 5],
      ].map(([x, y]) => ({ ...blob(oval(x!, y!, 1.2, 2), 'accent'), veil: true })),
      ...spin(5, () => [blob(blade(15, 7), 'leaf')], 180).map((m) => ({
        ...m,
        pts: m.pts.map(([x, y]): P => [x, y * 0.5 - 20]),
      })),
    ],
    { scale: k },
  );
const shortcake = (): Mark[] => [
  blob(oval(0, 62, 92, 14), 'paper'),
  { ...ring(oval(0, 62, 92, 14), 1.4, 'gray') },
  blob(poly([-68, 0], [64, -14], [70, 40], [-60, 58]), 'accent'),
  blob(poly([-67, 18], [67, 3], [68, 15], [-64, 30]), 'paper'),
  ...[-44, -14, 16, 46].map((x) => blob(oval(x, 23 - x * 0.11, 9, 5.5, -6), 'main')),
  blob(
    loop(
      [-72, -4],
      [-30, -26],
      [22, -38],
      [64, -20],
      [70, -8],
      [58, 4],
      [48, -2],
      [36, 8],
      [22, 0],
      [8, 12],
      [-8, 4],
      [-24, 15],
      [-40, 7],
      [-58, 14],
    ),
    'paper',
  ),
  {
    ...brush(
      [
        [-68, 0],
        [0, -6],
        [66, -14],
      ],
      1.4,
      'gray',
      [0.4, 0.4],
    ),
    a: 0.7,
    veil: true,
  },
  blob(loop([-6, -22], [6, -38], [32, -40], [42, -26], [20, -16]), 'paper'),
  {
    ...brush(
      [
        [-2, -22],
        [16, -30],
        [40, -27],
      ],
      1.3,
      'gray',
      [0.4, 0.4],
    ),
    a: 0.6,
    veil: true,
  },
  ...place(berry(), { x: 18, y: -52, turn: 8 }),
];
const donut = (): Mark[] => [
  blob(oval(0, 6, 76, 62), 'accent'),
  blob(
    loop(
      [0, -56],
      [44, -46],
      [70, -16],
      [72, 8],
      [58, 6],
      [50, 24],
      [32, 22],
      [20, 40],
      [2, 32],
      [-16, 44],
      [-30, 28],
      [-50, 30],
      [-56, 10],
      [-72, 8],
      [-68, -20],
      [-42, -47],
    ),
    'main',
  ),
  blob(oval(0, -6, 24, 15), 'accent'),
  blob(oval(0, -3, 19, 11), 'paper'),
  ...[
    [-46, -14, 30],
    [-30, -34, 80],
    [-4, -42, 10],
    [24, -36, 120],
    [48, -18, 60],
    [40, 6, 20],
    [12, 20, 100],
    [-20, 20, 40],
    [-46, 8, 150],
    [-36, -4, 70],
    [34, -14, 170],
  ].map(([x, y, t], i) => ({
    ...place([stick([-4, 0], [4, 0], 3, (['paper', 'accent', 'pale'] as const)[i % 3]!)], {
      x: x!,
      y: y!,
      turn: t!,
    })[0]!,
    veil: true,
  })),
];
const macaron = (): Mark[] => {
  const one = (tone: Tone): Mark[] => [
    blob(
      loop([-42, 8], [-40, -14], [-18, -28], [18, -28], [40, -14], [42, 8], [20, 13], [-20, 13]),
      tone,
    ),
    {
      ...brush(
        [
          [-26, -12],
          [-10, -20],
        ],
        3,
        'paper',
        [0.3, 0.3],
      ),
      a: 0.6,
      veil: true,
    },
  ];
  const whole = (tone: Tone): Mark[] => [
    ...place(one(tone), { turn: 180, y: 22 }),
    blob(
      loop(
        [-40, 4],
        [-20, 0],
        [0, 4],
        [20, 0],
        [40, 4],
        [42, 14],
        [22, 20],
        [0, 16],
        [-20, 20],
        [-42, 14],
      ),
      'paper',
    ),
    ...one(tone),
    ...Array.from({ length: 9 }, (_, i) => dot(-38 + i * 9.5, 8 + (i % 2) * 2, 5, tone)),
  ];
  return [
    ...place(whole('deep'), { x: -20, y: 40, turn: -4 }),
    ...place(whole('pale'), { x: 26, y: 34, turn: 8, scale: 0.96 }),
    ...place(whole('main'), { x: 2, y: -26, turn: -8 }),
  ];
};
const lollipop = (): Mark[] =>
  place(
    [
      stick([0, 30], [0, 104], 5, 'paper', [1, 1]),
      { ...ring(poly([-2.5, 34], [2.5, 34], [2.5, 102], [-2.5, 102]), 0.9, 'gray') },
      blob(oval(0, -16, 48), 'main'),
      {
        ...brush(
          Array.from({ length: 26 }, (_, i) => polar(3 + i * 1.68, i * 38, 0, -16)),
          8,
          'paper',
          [0.4, 0.8],
        ),
        a: 0.85,
      },
      { ...ring(oval(0, -16, 48), 2, 'deep'), a: 0.6 },
      ...place(bowTie(), { y: 36, scale: 0.36 }),
    ],
    { turn: 14 },
  );
const candy = (): Mark[] =>
  place(
    [
      blob(poly([-34, 0], [-76, -30], [-68, -4], [-80, 26], [-34, 10]), 'pale'),
      blob(poly([34, 0], [76, -30], [68, -4], [80, 26], [34, 10]), 'pale'),
      ...[-1, 1].flatMap((s) =>
        [-14, 0, 13].map((y) => ({
          ...brush(
            [
              [s * 38, y * 0.3],
              [s * 70, y],
            ],
            1.4,
            'deep',
            [0.6, 0.2],
          ),
          a: 0.5,
          veil: true,
        })),
      ),
      blob(oval(0, 0, 40, 33), 'main'),
      ...[-20, 2, 24].map((x) => ({
        ...brush(
          [
            [x - 8, -26],
            [x + 4, 0],
            [x - 4, 27],
          ],
          6.4,
          'paper',
          [0.5, 0.5],
        ),
        a: 0.8,
        veil: true,
      })),
    ],
    { turn: -16 },
  );
const pudding = (): Mark[] => [
  blob(oval(0, 56, 86, 15), 'paper'),
  { ...ring(oval(0, 56, 86, 15), 1.4, 'gray') },
  blob(
    loop([-40, -30], [40, -30], [47, 6], [56, 46], [30, 57], [-30, 57], [-56, 46], [-47, 6]),
    'accent',
  ),
  blob(
    loop(
      [-41, -32],
      [0, -41],
      [41, -32],
      [45, -12],
      [36, 6],
      [28, -6],
      [18, 14],
      [8, -4],
      [-6, 8],
      [-18, -4],
      [-28, 16],
      [-38, 0],
      [-45, -12],
    ),
    'main',
  ),
  {
    ...brush(
      [
        [-26, -28],
        [0, -33],
        [20, -30],
      ],
      3,
      'paper',
      [0.3, 0.3],
    ),
    a: 0.55,
    veil: true,
  },
  blob(loop([-14, -36], [-8, -50], [10, -52], [16, -37]), 'paper'),
  dot(2, -58, 9, 'main'),
  brush(
    [
      [3, -66],
      [8, -80],
      [20, -84],
    ],
    1.6,
    'leaf',
  ),
];
const teacup = (): Mark[] => [
  blob(oval(0, 62, 84, 13), 'main'),
  { ...ring(oval(0, 60, 58, 7), 1.4, 'paper'), a: 0.7, veil: true },
  brush(
    [
      [48, -14],
      [82, -18],
      [80, 16],
      [42, 30],
    ],
    8,
    'main',
    [1, 0.8],
  ),
  blob(loop([-56, -22], [56, -22], [52, 14], [32, 46], [0, 54], [-32, 46], [-52, 14]), 'main'),
  blob(oval(0, -22, 56, 12), 'paper'),
  blob(oval(0, -20, 48, 8.4), 'accent'),
  ...place(FLOWERS.rose.head(), { x: -8, y: 14, scale: 0.36 }),
  ...place([blob(petal(20, 10), 'leaf')], { x: 6, y: 22, turn: 110 }),
  ...place([blob(petal(18, 9), 'leaf')], { x: -22, y: 22, turn: -110 }),
  ...[-16, 4, 22].map((x, i) => ({
    ...brush(
      [
        [x, -40],
        [x + 8, -54],
        [x - 4, -68],
        [x + 5, -84 + i * 4],
      ],
      3.4,
      'gray',
      [0.1, 0.1],
    ),
    a: 0.5,
  })),
];
const teapot = (): Mark[] => [
  brush(
    [
      [46, -14],
      [84, -26],
      [82, 22],
      [44, 30],
    ],
    9,
    'main',
    [1, 0.9],
  ),
  blob(
    loop([-38, 26], [-64, 8], [-72, -22], [-92, -36], [-80, -43], [-62, -30], [-50, -8], [-32, -6]),
    'main',
  ),
  blob(
    loop([-46, -10], [-26, -34], [26, -34], [48, -10], [50, 24], [30, 52], [-30, 52], [-49, 24]),
    'main',
  ),
  blob(loop([-32, -30], [-18, -46], [18, -46], [32, -30], [0, -26]), 'pale'),
  dot(0, -54, 8, 'accent'),
  blob(round(-30, 48, 60, 9, 4), 'accent'),
  {
    ...brush(
      [
        [-34, -4],
        [-37, 14],
        [-31, 32],
      ],
      4,
      'paper',
      [0.3, 0.3],
    ),
    a: 0.6,
    veil: true,
  },
  ...place(FLOWERS.anemone.head(), { x: 4, y: 12, scale: 0.4 }).map((m) =>
    m.tone === 'main' ? { ...m, tone: 'paper' as const } : m,
  ),
  ...place([blob(petal(20, 10), 'leaf')], { x: 24, y: 20, turn: 100 }),
];
const strawberry = (): Mark[] => [
  ...place(berry(1.9), { x: -14, y: 10, turn: -10 }),
  ...place(berry(1.15), { x: 48, y: 32, turn: 16 }),
];
const cherry = (): Mark[] => [
  brush(
    [
      [-32, 30],
      [-18, -20],
      [16, -72],
    ],
    3.2,
    'leaf',
    [0.8, 1],
  ),
  brush(
    [
      [36, 40],
      [34, -16],
      [16, -72],
    ],
    3.2,
    'leaf',
    [0.8, 1],
  ),
  ...place(
    [
      blob(blade(58, 26, 12), 'leaf'),
      {
        ...brush(
          [
            [0, -4],
            [10, -50],
          ],
          1.4,
          'paper',
          [0.8, 0.2],
        ),
        a: 0.5,
        veil: true,
      },
    ],
    { x: 16, y: -70, turn: 74 },
  ),
  blob(
    mirrored([0, -22], [20, -27], [29, -4], [18, 23], [0, 26]).map(([x, y]): P => [x - 34, y + 50]),
    'main',
  ),
  blob(
    mirrored([0, -21], [19, -26], [28, -4], [17, 22], [0, 25]).map(([x, y]): P => [x + 36, y + 60]),
    'main',
  ),
  ...[
    [-44, 40],
    [26, 50],
  ].map(([x, y]) => ({
    ...brush(
      [
        [x! - 2, y! + 8],
        [x!, y! - 2],
        [x! + 7, y! - 6],
      ],
      4,
      'paper',
      [0.3, 0.3],
    ),
    a: 0.7,
    veil: true,
  })),
];
const citrus = (): Mark[] => [
  blob(oval(0, 0, 76), 'main'),
  blob(oval(0, 0, 68), 'paper'),
  ...spin(9, () => [
    blob(loop([0, -9], [12, -34], [18, -54], [8, -62], [-8, -62], [-18, -54], [-12, -34]), 'main'),
    {
      ...brush(
        [
          [-6, -34],
          [-5, -52],
        ],
        2,
        'paper',
        [0.3, 0.3],
      ),
      a: 0.6,
      veil: true,
    },
  ]),
];
const apple = (): Mark[] => [
  blob(mirrored([0, -40], [22, -54], [56, -46], [66, -8], [50, 42], [24, 66], [0, 58]), 'main'),
  blob(mirrored([0, -30], [18, -42], [43, -37], [52, -6], [40, 34], [20, 53], [0, 47]), 'paper'),
  {
    ...brush(
      [
        [0, -28],
        [-3, 6],
        [0, 44],
      ],
      1.8,
      'accent',
      [0.6, 0.6],
    ),
    a: 0.7,
    veil: true,
  },
  blob(loop([-9, -4], [-3, 8], [-8, 20], [-15, 8]), 'ink'),
  blob(loop([9, -4], [15, 8], [8, 20], [3, 8]), 'ink'),
  brush(
    [
      [0, -38],
      [3, -58],
      [13, -74],
    ],
    5,
    'ink',
    [0.7, 1],
  ),
  ...place([blob(blade(42, 20, 8), 'leaf')], { x: 6, y: -54, turn: 62 }),
];
const parfait = (): Mark[] => [
  blob(poly([-6, 40], [6, 40], [5, 74], [-5, 74]), 'gray'),
  blob(oval(0, 80, 32, 8), 'gray'),
  blob(loop([-40, -30], [40, -30], [32, 14], [12, 42], [0, 45], [-12, 42], [-32, 14]), 'paper'),
  blob(poly([-35, -8], [35, -8], [31, 12], [-31, 12]), 'main'),
  blob(poly([-27, 20], [27, 20], [12, 40], [0, 43], [-12, 40]), 'accent'),
  {
    ...ring(
      loop([-40, -30], [40, -30], [32, 14], [12, 42], [0, 45], [-12, 42], [-32, 14]),
      2,
      'ink',
    ),
  },
  ...place(
    [
      blob(poly([-5, 0], [5, 0], [5, -74], [-5, -74]), 'accent'),
      ...[-14, -28, -42, -56].map((y) => ({
        ...stick([-5, y], [5, y - 6], 1.4, 'ink'),
        a: 0.5,
        veil: true,
      })),
    ],
    { x: 26, y: -30, turn: 24 },
  ),
  blob(loop([-42, -30], [-36, -50], [-12, -56], [6, -52], [28, -52], [42, -32], [0, -24]), 'paper'),
  {
    ...brush(
      [
        [-34, -38],
        [-8, -48],
        [26, -44],
      ],
      1.6,
      'gray',
      [0.3, 0.3],
    ),
    a: 0.7,
    veil: true,
  },
  blob(oval(-8, -62, 24, 20), 'pale'),
  ...place(berry(0.74), { x: -8, y: -90 }),
];
const bread = (): Mark[] => [
  blob(
    loop(
      [-64, 30],
      [-62, -14],
      [-74, -34],
      [-52, -54],
      [0, -58],
      [52, -54],
      [74, -34],
      [62, -14],
      [64, 30],
      [52, 46],
      [-52, 46],
    ),
    'accent',
  ),
  blob(
    loop(
      [-52, 28],
      [-50, -12],
      [-60, -30],
      [-44, -42],
      [0, -46],
      [44, -42],
      [60, -30],
      [50, -12],
      [52, 28],
      [42, 35],
      [-42, 35],
    ),
    'paper',
  ),
  blob(loop([-34, 6], [-22, -16], [10, -22], [34, -8], [32, 12], [6, 22], [-22, 20]), 'main'),
  {
    ...brush(
      [
        [-20, 0],
        [-8, -10],
        [8, -12],
      ],
      4,
      'paper',
      [0.3, 0.3],
    ),
    a: 0.6,
    veil: true,
  },
];

export const SWEETS = {
  shortcake: { name: '草莓蛋糕', marks: shortcake },
  parfait: { name: '聖代', marks: parfait },
  pudding: { name: '布丁', marks: pudding },
  donut: { name: '甜甜圈', marks: donut },
  macaron: { name: '馬卡龍', marks: macaron },
  lollipop: { name: '棒棒糖', marks: lollipop },
  candy: { name: '包裝糖果', marks: candy },
  toast: { name: '果醬吐司', marks: bread },
  teacup: { name: '茶杯', marks: teacup },
  teapot: { name: '茶壺', marks: teapot },
  strawberry: { name: '草莓', marks: strawberry },
  cherry: { name: '櫻桃', marks: cherry },
  apple: { name: '切開的蘋果', marks: apple },
  citrus: { name: '柑橘切片', marks: citrus },
} satisfies Record<string, Green>;

/* ---------- 古董 ---------- */

const key = (): Mark[] =>
  place(
    [
      ...spin(
        4,
        () => [
          ring(
            petal(31, 30, 0.6).map(([x, y]): P => [x, y - 4]),
            6,
            'main',
          ),
        ],
        0,
      ).map((m) => ({
        ...m,
        pts: m.pts.map(([x, y]): P => [x, y - 58]),
        line: m.line && { ...m.line, mid: m.line.mid.map(([x, y]): P => [x, y - 58]) },
      })),
      blob(oval(0, -58, 8), 'accent'),
      blob(round(-8, -30, 16, 9, 3), 'main'),
      blob(poly([-4.4, -28], [4.4, -28], [4, 88], [-4, 88]), 'main'),
      blob(
        poly([3, 54], [26, 54], [26, 64], [17, 64], [17, 69], [26, 69], [26, 80], [3, 80]),
        'main',
      ),
      { ...stick([-1.6, -20], [-1.4, 80], 1.4, 'pale'), a: 0.7, veil: true },
    ],
    { turn: 24 },
  );
const candles = (): Mark[] => {
  const one = (h: number): Mark[] => [
    blob(round(-7, -h, 14, h, 3), 'paper'),
    { ...ring(round(-7, -h, 14, h, 3), 1.3, 'gray') },
    blob(
      loop(
        [-8, -h + 2],
        [0, -h - 3],
        [8, -h + 2],
        [7, -h + 16],
        [3, -h + 8],
        [-1, -h + 20],
        [-5, -h + 9],
      ),
      'pale',
    ),
    stick([0, -h], [0, -h - 8], 1.6),
    blob(loop([0, -h - 34], [8, -h - 18], [5, -h - 6], [-5, -h - 6], [-8, -h - 18]), 'main'),
    blob(loop([0, -h - 23], [4, -h - 14], [0, -h - 7], [-4, -h - 14]), 'accent'),
    blob(poly([-13, 0], [13, 0], [8, 8], [-8, 8]), 'ink'),
  ];
  return [
    brush(
      [
        [-56, -14],
        [-52, 16],
        [-20, 22],
        [0, 6],
      ],
      6,
      'ink',
      [1, 0.9],
    ),
    brush(
      [
        [56, -14],
        [52, 16],
        [20, 22],
        [0, 6],
      ],
      6,
      'ink',
      [1, 0.9],
    ),
    blob(mirrored([0, -26], [6, -24], [5, 6], [9, 14], [4, 24], [5, 66], [0, 68]), 'ink'),
    blob(loop([-38, 80], [-20, 66], [0, 62], [20, 66], [38, 80], [0, 86]), 'ink'),
    ...place(one(40), { x: 0, y: -28 }),
    ...place(one(30), { x: -56, y: -18 }),
    ...place(one(34), { x: 56, y: -18 }),
  ];
};
const watch = (): Mark[] => [
  brush(
    [
      [4, -60],
      [34, -92],
      [70, -78],
      [84, -44],
      [70, -10],
      [82, 26],
    ],
    3,
    'accent',
    [1, 1],
  ),
  { ...ring(oval(0, -60, 9), 4, 'accent') },
  blob(round(-6, -50, 12, 9, 3), 'accent'),
  blob(oval(0, 12, 60), 'accent'),
  { ...ring(oval(0, 12, 54), 1.6, 'ink'), a: 0.5, veil: true },
  blob(oval(0, 12, 48), 'paper'),
  ...Array.from({ length: 12 }, (_, i) => {
    const [a, b] = [polar(43, i * 30, 0, 12), polar(i % 3 ? 38 : 34, i * 30, 0, 12)];
    return stick(a, b, i % 3 ? 1.4 : 2.8);
  }),
  brush(
    [
      [0, 12],
      [-12, -8],
    ],
    4,
    'main',
    [0.8, 0.3],
  ),
  brush(
    [
      [0, 12],
      [18, -20],
    ],
    2.8,
    'main',
    [0.8, 0.3],
  ),
  dot(0, 12, 4, 'main'),
];
const mirrorHand = (): Mark[] =>
  place(
    [
      blob(mirrored([0, 30], [7, 34], [5, 56], [9, 80], [0, 96]), 'main'),
      ...spin(14, () => [dot(0, -42, 7, 'main')]).map((m) => ({
        ...m,
        pts: m.pts.map(([x, y]): P => [x * 0.98, y * 1.14 - 26]),
      })),
      blob(oval(0, -26, 43, 50), 'main'),
      blob(oval(0, -26, 34, 41), 'pale'),
      {
        ...brush(
          [
            [-16, -4],
            [10, -52],
          ],
          6,
          'paper',
          [0.3, 0.3],
        ),
        a: 0.85,
        veil: true,
      },
      {
        ...brush(
          [
            [-2, 2],
            [18, -34],
          ],
          3,
          'paper',
          [0.3, 0.3],
        ),
        a: 0.85,
        veil: true,
      },
      ...place(FLOWERS.rose.head(), { y: 26, scale: 0.26 }).map((m) =>
        m.tone === 'main' ? { ...m, tone: 'accent' as const } : m,
      ),
    ],
    { turn: 16 },
  );
const envelope = (): Mark[] =>
  place(
    [
      blob(box(-80, -50, 160, 102), 'paper'),
      { ...ring(box(-80, -50, 160, 102), 1.8, 'ink') },
      { ...stick([-79, 50], [-12, -2], 1.5, 'gray') },
      { ...stick([79, 50], [12, -2], 1.5, 'gray') },
      blob(poly([-80, -50], [80, -50], [0, 18]), 'pale'),
      { ...ring(poly([-80, -50], [80, -50], [0, 18]), 1.6, 'ink') },
      blob(
        loop([0, -5], [15, -1], [21, 14], [16, 29], [0, 34], [-15, 30], [-21, 15], [-14, 0]),
        'main',
      ),
      { ...ring(oval(0, 14, 12), 1.6, 'deep'), a: 0.7, veil: true },
      ...place(scratchStar(8, 'deep', 0.24), { y: 14 }).map((m) => ({ ...m, a: 0.8, veil: true })),
    ],
    { turn: -7 },
  );
const inkwell = (): Mark[] => [
  ...place(plume(), { x: 34, y: -26, scale: 0.98 }),
  blob(loop([-40, 24], [22, 24], [36, 46], [38, 78], [-54, 78], [-52, 46]), 'ink'),
  blob(round(-28, 10, 38, 17, 4), 'accent'),
  blob(oval(-9, 11, 17, 4), 'ink'),
  blob(box(-36, 50, 56, 18), 'paper'),
  {
    ...brush(
      [
        [-30, 59],
        [-16, 55],
        [-4, 62],
        [12, 57],
      ],
      1.4,
    ),
    a: 0.7,
  },
  {
    ...brush(
      [
        [-44, 46],
        [-46, 68],
      ],
      3,
      'paper',
      [0.3, 0.3],
    ),
    a: 0.45,
    veil: true,
  },
];
const hourglass = (): Mark[] => [
  blob(
    mirrored([0, -66], [36, -66], [34, -34], [6, -4], [6, 4], [34, 34], [36, 66], [0, 66]),
    'paper',
  ),
  blob(mirrored([0, -30], [31, -28], [6, -4], [0, 0]), 'main'),
  blob(mirrored([0, 22], [22, 42], [35, 64], [0, 65]), 'main'),
  stick([0, -2], [0, 40], 1.8, 'main', [1, 1]),
  {
    ...ring(
      mirrored([0, -66], [36, -66], [34, -34], [6, -4], [6, 4], [34, 34], [36, 66], [0, 66]),
      1.8,
      'ink',
    ),
  },
  {
    ...brush(
      [
        [-24, -56],
        [-24, -38],
        [-12, -22],
      ],
      3.4,
      'paper',
      [0.3, 0.3],
    ),
    a: 0.8,
    veil: true,
  },
  ...[-44, 44].map((x) => stick([x, -68], [x, 68], 6, 'accent', [1, 1])),
  ...[-78, 66].map((y) => blob(round(-54, y, 108, 13, 5), 'accent')),
];
const lantern = (): Mark[] => [
  brush(
    [
      [-24, -56],
      [-22, -88],
      [22, -88],
      [24, -56],
    ],
    4,
    'ink',
    [1, 1],
  ),
  blob(poly([-20, -64], [20, -64], [38, -40], [-38, -40]), 'ink'),
  blob(poly([-33, -40], [33, -40], [39, 54], [-39, 54]), 'pale'),
  blob(loop([0, -20], [13, 6], [11, 26], [-11, 26], [-13, 6]), 'main'),
  blob(loop([0, 0], [6, 14], [0, 25], [-6, 14]), 'accent'),
  blob(round(-10, 26, 20, 26, 3), 'paper'),
  ...[
    [-33, -39],
    [0, 0],
    [33, 39],
  ].map(([a, b]) => stick([a!, -40], [b!, 54], a ? 5 : 2.4, 'ink', [1, 1])),
  stick([-36, 4], [36, 4], 2.4, 'ink', [1, 1]),
  blob(round(-48, 52, 96, 14, 4), 'ink'),
];
const umbrella = (): Mark[] =>
  place(
    [
      brush(
        [
          [0, -76],
          [0, 20],
          [0, 78],
          [10, 92],
          [22, 80],
        ],
        4.4,
        'accent',
        [0.8, 0.9],
      ),
      blob(
        [
          ...arc(0, 6, 84, 72, 180, 360),
          ...arc(56, 6, 28, 12, 0, -180),
          ...arc(0, 6, 28, 12, 0, -180),
          ...arc(-56, 6, 28, 12, 0, -180),
        ],
        'main',
      ),
      veil(
        [...arc(0, 6, 28, 72, 270, 360), ...arc(0, 6, 84, 72, 360, 270)].slice(0, 30),
        'deep',
        0,
      ),
      ...[-28, 28].map((x) => ({
        ...brush(
          [
            [0, -66],
            [x * 0.8, -40],
            [x, 2],
          ],
          2,
          'deep',
          [0.5, 0.6],
        ),
        a: 0.65,
        veil: true,
      })),
      {
        ...brush(
          [
            [-62, -24],
            [-42, -48],
            [-20, -58],
          ],
          4,
          'pale',
          [0.2, 0.2],
        ),
        a: 0.7,
        veil: true,
      },
      stick([0, -66], [0, -84], 3.4, 'accent'),
    ],
    { turn: 12 },
  );
const openBook = (): Mark[] => [
  blob(poly([-92, -34], [0, -26], [92, -34], [92, 54], [0, 64], [-92, 54]), 'main'),
  ...[-1, 1].flatMap((s) => {
    const f = (pts: P[]): P[] => pts.map(([x, y]) => [x * s, y]);
    return [
      blob(
        f(
          loop(
            [0, -26],
            [30, -44],
            [60, -46],
            [85, -40],
            [85, 0],
            [85, 44],
            [60, 40],
            [30, 44],
            [0, 56],
            [0, 14],
          ),
        ),
        'paper',
      ),
      {
        ...ring(
          f(
            loop(
              [0, -26],
              [30, -44],
              [60, -46],
              [85, -40],
              [85, 0],
              [85, 44],
              [60, 40],
              [30, 44],
              [0, 56],
              [0, 14],
            ),
          ),
          1.3,
          'gray',
        ),
      },
    ];
  }),
  ...[-24, -12, 0, 12, 24].map((y, i) => ({
    ...brush(
      [
        [14, y + 6],
        [42, y - 3],
        [i === 4 ? 52 : 74, y - 1],
      ],
      1.6,
      'gray',
      [0.6, 0.6],
    ),
    a: 0.8,
  })),
  ...place(FLOWERS.anemone.head(), { x: -44, y: 0, scale: 0.5 }),
  ...place([blob(blade(28, 11), 'leaf')], { x: -30, y: 14, turn: 128 }),
  brush(
    [
      [4, 54],
      [8, 74],
      [2, 92],
    ],
    5,
    'accent',
    [1, 1],
  ),
];
const wateringCan = (): Mark[] => [
  ...(
    [
      ['daisy', -30, -84, 0.42, -12],
      ['cosmos', 30, -80, 0.44, 14],
      ['anemone', 0, -98, 0.5, 2],
    ] as const
  ).flatMap(([id, x, y, scale, turn]) => [
    brush(
      [
        [x * 0.3, -14],
        [x * 0.7, -46],
        [x, y],
      ],
      2.6,
      'leaf',
    ),
    ...place(FLOWERS[id].head(), { x, y, scale, turn }),
  ]),
  ...place([blob(blade(40, 15, 6), 'leaf')], { x: -12, y: -20, turn: -46 }),
  ...place([blob(blade(40, 15, -6), 'leaf')], { x: 14, y: -20, turn: 44 }),
  brush(
    [
      [38, 44],
      [66, 22],
      [84, -22],
    ],
    13,
    'main',
    [1, 0.7],
  ),
  blob(poly([70, -26], [98, -14], [94, -4], [66, -16]), 'deep'),
  brush(
    [
      [-36, -14],
      [-82, -20],
      [-88, 30],
      [-40, 50],
    ],
    7,
    'main',
    [1, 1],
  ),
  blob(poly([-36, -22], [36, -22], [46, 66], [-46, 66]), 'main'),
  blob(oval(0, -22, 36, 8), 'deep'),
  {
    ...brush(
      [
        [-41, 14],
        [0, 19],
        [41, 14],
      ],
      3,
      'accent',
      [1, 1],
    ),
  },
  {
    ...brush(
      [
        [-45, 52],
        [0, 57],
        [45, 52],
      ],
      3,
      'accent',
      [1, 1],
    ),
  },
  {
    ...brush(
      [
        [-24, -6],
        [-27, 24],
        [-30, 46],
      ],
      4,
      'paper',
      [0.3, 0.3],
    ),
    a: 0.55,
    veil: true,
  },
];
const birdcage = (): Mark[] => [
  { ...ring(oval(0, -86, 8), 3.4, 'accent') },
  blob(oval(0, 62, 54, 10), 'accent'),
  brush(
    [
      [-28, 34],
      [0, 38],
      [28, 34],
    ],
    3,
    'ink',
  ),
  ...place(
    [
      blob(loop([-24, -2], [-8, -20], [10, -22], [20, -12], [16, 4], [2, 16], [-14, 14]), 'main'),
      blob(poly([18, -14], [29, -11], [18, -6]), 'accent'),
      blob(poly([-18, 4], [-46, 18], [-40, 24], [-12, 14]), 'deep'),
      veil(loop([-14, 0], [4, -8], [6, 6], [-10, 11]), 'deep', 0.6),
      dot(11, -13, 1.9),
    ],
    { x: 2, y: 18 },
  ),
  ...[-52, -30, -10, 10, 30, 52].map((x) =>
    brush(
      [
        [x * 0.12, -76],
        [x * 0.94, -44],
        [x, 0],
        [x, 60],
      ],
      2.6,
      'accent',
      [0.8, 1],
    ),
  ),
  brush(
    [
      [-51, -16],
      [0, -10],
      [51, -16],
    ],
    3.4,
    'accent',
    [1, 1],
  ),
  blob(round(-56, 62, 112, 13, 5), 'accent'),
  ...place(bowTie(), { y: -72, scale: 0.34 }),
];
const chair = (): Mark[] => [
  ...[-40, 40].map((x) =>
    brush(
      [
        [x, 54],
        [x * 1.12, 74],
        [x * 1.05, 94],
      ],
      7,
      'accent',
      [1, 0.5],
    ),
  ),
  blob(loop([-46, 22], [-52, -40], [-36, -74], [0, -90], [36, -74], [52, -40], [46, 22]), 'accent'),
  blob(loop([-37, 20], [-42, -36], [-29, -64], [0, -77], [29, -64], [42, -36], [37, 20]), 'main'),
  ...[
    [0, -50],
    [-19, -34],
    [19, -34],
    [0, -18],
    [-19, -2],
    [19, -2],
  ].map(([x, y]) => dot(x!, y!, 2.8, 'deep')),
  ...(
    [
      [
        [0, -50],
        [-19, -34],
      ],
      [
        [0, -50],
        [19, -34],
      ],
      [
        [-19, -34],
        [0, -18],
      ],
      [
        [19, -34],
        [0, -18],
      ],
      [
        [0, -18],
        [-19, -2],
      ],
      [
        [0, -18],
        [19, -2],
      ],
    ] as [P, P][]
  ).map(([a, b]) => ({ ...stick(a, b, 1.2, 'deep'), a: 0.5, veil: true })),
  blob(loop([-44, 24], [0, 14], [44, 24], [42, 42], [0, 48], [-42, 42]), 'main'),
  {
    ...brush(
      [
        [-34, 24],
        [0, 19],
        [32, 24],
      ],
      3,
      'pale',
      [0.2, 0.2],
    ),
    a: 0.7,
    veil: true,
  },
  ...[-1, 1].map((s) =>
    brush(
      [
        [s * 45, -8],
        [s * 66, -10],
        [s * 64, 16],
        [s * 58, 48],
      ],
      11,
      'accent',
      [0.8, 0.8],
    ),
  ),
  blob(loop([-56, 42], [0, 50], [56, 42], [54, 57], [0, 64], [-54, 57]), 'accent'),
];
const door = (): Mark[] => [
  blob(
    [
      ...arc(0, -26, 56, 62, 180, 360),
      ...poly([56, -26], [56, 88], [-56, 88], [-56, -26]).slice(0, 58),
    ],
    'accent',
  ),
  blob([...arc(0, -26, 45, 51, 180, 360), [45, 82], [-45, 82]], 'main'),
  { ...stick([0, -76], [0, 82], 2, 'deep', [1, 1]) },
  blob([...arc(0, -26, 34, 38, 188, 262), [-6, -20]], 'pale'),
  blob([...arc(0, -26, 34, 38, 278, 352), [6, -20]], 'pale'),
  ...[-1, 1].map((s) => ({ ...ring(box(s * 22 - 13, -2, 26, 70), 1.8, 'deep'), a: 0.8 })),
  dot(-8, 26, 4, 'accent'),
  dot(8, 26, 4, 'accent'),
  ...[
    [-52, 70, 0.3],
    [-62, 40, 0.24],
    [-56, 4, 0.26],
    [54, 74, 0.26],
  ].flatMap(([x, y, k], i) => [
    ...place([blob(petal(26, 13), 'leaf')], { x: x!, y: y!, turn: 40 + i * 80 }),
    ...place([blob(petal(24, 12), 'leaf')], { x: x!, y: y!, turn: -60 + i * 50 }),
    ...place(FLOWERS[i % 2 ? 'daisy' : 'rose'].head(), { x: x!, y: y!, scale: k! }),
  ]),
  blob(round(-68, 84, 136, 10, 3), 'gray'),
];
const bear = (): Mark[] => [
  ...[-1, 1].flatMap((s) => [dot(s * 30, -66, 15, 'accent'), dot(s * 30, -65, 8, 'pale')]),
  ...[-1, 1].map((s) => blob(oval(s * 44, 18, 14, 25, s * -32), 'accent')),
  blob(oval(0, 26, 38, 40), 'accent'),
  ...[-1, 1].flatMap((s) => [
    blob(oval(s * 30, 64, 21, 18), 'accent'),
    blob(oval(s * 32, 66, 11, 10), 'pale'),
  ]),
  blob(oval(0, -38, 42, 36), 'accent'),
  blob(oval(0, -26, 17, 13), 'paper'),
  blob(oval(0, -32, 5.4, 4), 'ink'),
  brush(
    [
      [0, -29],
      [0, -23],
      [-6, -19],
    ],
    1.6,
  ),
  brush(
    [
      [0, -23],
      [6, -19],
    ],
    1.6,
  ),
  dot(-16, -42, 3.4),
  dot(16, -42, 3.4),
  ...place(bowTie(), { y: 4, scale: 0.44 }),
  ...[
    [10, 32],
    [16, 40],
    [8, 44],
  ].map(([x, y]) => ({ ...stick([x! - 4, y!], [x! + 4, y! + 2], 1.4), a: 0.6 })),
];
const lens = (): Mark[] =>
  place(
    [
      blob(round(-7, 42, 14, 56, 6), 'ink'),
      blob(round(-6, 34, 12, 12, 3), 'accent'),
      blob(oval(0, -16, 52), 'accent'),
      blob(oval(0, -16, 42), 'pale'),
      {
        ...brush(
          [
            [-26, -20],
            [-20, -40],
            [-2, -48],
          ],
          6,
          'paper',
          [0.3, 0.3],
        ),
        a: 0.9,
        veil: true,
      },
    ],
    { turn: -38 },
  );
const die = (): Mark[] => {
  const hex = Array.from({ length: 6 }, (_, i) => polar(80, i * 60 - 90));
  const tri = [polar(46, -90), polar(46, 30), polar(46, 150)];
  return [
    blob(poly(...hex), 'main'),
    veil(poly(hex[1]!, hex[2]!, tri[1]!, hex[1]!), 'deep', 0.5),
    veil(poly(hex[2]!, hex[3]!, tri[1]!), 'deep', 0.35),
    veil(poly(hex[3]!, tri[1]!, tri[2]!), 'deep', 0.55),
    veil(poly(...tri), 'pale', 0.7),
    ...(
      [
        [tri[0]!, tri[1]!],
        [tri[1]!, tri[2]!],
        [tri[2]!, tri[0]!],
        [hex[0]!, tri[0]!],
        [hex[1]!, tri[0]!],
        [hex[1]!, tri[1]!],
        [hex[2]!, tri[1]!],
        [hex[3]!, tri[1]!],
        [hex[3]!, tri[2]!],
        [hex[4]!, tri[2]!],
        [hex[5]!, tri[2]!],
        [hex[5]!, tri[0]!],
      ] as [P, P][]
    ).map(([a, b]) => ({ ...stick(a, b, 1.7, 'deep', [0.9, 0.9]), a: 0.9 })),
    brush(
      [
        [-15, -7],
        [-8, -14],
        [-3, -6],
        [-14, 11],
        [-2, 11],
      ],
      3.6,
      'ink',
      [0.7, 0.8],
    ),
    { ...ring(oval(11, 0, 7, 12), 3.4, 'ink') },
  ];
};
const queen = (): Mark[] => [
  dot(0, -86, 7, 'main'),
  blob(
    poly(
      [-26, -72],
      [-15, -62],
      [-8, -78],
      [0, -64],
      [8, -78],
      [15, -62],
      [26, -72],
      [16, -42],
      [-16, -42],
    ),
    'main',
  ),
  blob(round(-20, -44, 40, 9, 4), 'main'),
  blob(mirrored([0, -36], [12, -34], [11, 8], [20, 44], [0, 48]), 'main'),
  {
    ...brush(
      [
        [-5, -30],
        [-5, 8],
        [-11, 40],
      ],
      3.4,
      'paper',
      [0.3, 0.3],
    ),
    a: 0.5,
    veil: true,
  },
  blob(round(-30, 44, 60, 12, 5), 'main'),
  blob(loop([-32, 58], [32, 58], [42, 80], [-42, 80]), 'main'),
  blob(round(-46, 76, 92, 11, 5), 'deep'),
];

export const ANTIQUES = {
  key: { name: '鑰匙', marks: key },
  candles: { name: '燭台', marks: candles },
  watch: { name: '懷錶', marks: watch },
  mirror: { name: '手鏡', marks: mirrorHand },
  letter: { name: '封蠟信封', marks: envelope },
  inkwell: { name: '羽毛筆與墨水', marks: inkwell },
  hourglass: { name: '沙漏', marks: hourglass },
  lantern: { name: '提燈', marks: lantern },
  umbrella: { name: '洋傘', marks: umbrella },
  openbook: { name: '打開的書', marks: openBook },
  wateringcan: { name: '插花的澆水壺', marks: wateringCan },
  birdcage: { name: '鳥籠', marks: birdcage },
  chair: { name: '天鵝絨椅', marks: chair },
  door: { name: '爬滿花的門', marks: door },
  bear: { name: '玩偶熊', marks: bear },
  lens: { name: '放大鏡', marks: lens },
  die: { name: '二十面骰', marks: die },
  queen: { name: '西洋棋皇后', marks: queen },
} satisfies Record<string, Green>;
