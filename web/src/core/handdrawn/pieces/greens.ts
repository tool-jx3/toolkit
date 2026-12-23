/** 手繪的葉、枝、果實：從 (0, 90) 往上長到 (0, -90) 左右；花束裡當配角。 */
import {
  along,
  blade,
  blob,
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
  spin,
  stick,
  type Tone,
  veil,
} from '../marks';
import { leaf, leafyStem } from './flowers';

export interface Green {
  name: string;
  marks: () => Mark[];
}
type P = readonly [number, number];
const S: readonly P[] = [
  [-6, 92],
  [8, 30],
  [-4, -30],
  [10, -90],
];
/** 莖的兩側、頂端各擺一樣東西 */
const row = (
  mid: readonly P[],
  ts: readonly number[],
  draw: (i: number, side: number) => Mark[],
  open: number,
): Mark[] => {
  const line = curve(mid);
  return ts.flatMap((t, i) => {
    const p = along(line, t);
    const s = i % 2 ? 1 : -1;
    return place(draw(i, s), { ...p, turn: p.turn + s * open });
  });
};
const steps = (n: number, a: number, b: number) =>
  Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));

const olive = () => [
  ...leafyStem(S, { n: 13, len: 46, w: 13, open: 40 }),
  ...place(leaf(34, 10), { x: 10, y: -88, turn: 10 }),
  ...[
    [22, 34],
    [-20, -4],
    [20, -36],
  ].map(([x, y]) => blob(oval(x!, y!, 6, 8), 'main')),
];
const eucalyptus = (): Mark[] => [
  brush(S, 3.4, 'leaf', [1, 0.4]),
  ...row(
    S,
    steps(13, 0.12, 0.98),
    (i) => [
      blob(oval(0, -17 + i * 0.5, 13 - i * 0.55, 15 - i * 0.6), 'leaf'),
      {
        ...brush(
          [
            [0, -2],
            [0, -22],
          ],
          1,
          'paper',
          [1, 0.2],
        ),
        a: 0.5,
        veil: true,
      },
    ],
    62,
  ),
];
const fern = (): Mark[] => {
  const bent: P[] = [
    [-20, 92],
    [-10, 30],
    [6, -34],
    [34, -84],
  ];
  return [
    ...row(
      bent,
      steps(26, 0.12, 0.96),
      (i) => [
        blob(blade(40 * Math.sin(Math.PI * (0.22 + (i / 26) * 0.74)) ** 0.9 + 5, 9, 4), 'leaf'),
      ],
      62,
    ),
    brush(bent, 3, 'leaf', [1, 0.3]),
  ];
};
const berries = (): Mark[] => {
  const twig = (from: P, to: P, r: number): Mark[] => {
    const m: P = [(from[0] + to[0]) / 2 + 4, (from[1] + to[1]) / 2 - 3];
    return [
      brush([from, m, to], 2.2, 'leaf', [1, 0.6]),
      dot(to[0], to[1], r, 'main'),
      { ...dot(to[0] - r * 0.3, to[1] - r * 0.35, r * 0.25, 'paper'), a: 0.8, veil: true },
    ];
  };
  return [
    brush(S, 3.4, 'leaf', [1, 0.5]),
    ...twig([2, 40], [34, 12], 8),
    ...twig([4, 22], [-28, 2], 7.4),
    ...twig([0, -6], [32, -30], 8.4),
    ...twig([-3, -26], [-34, -44], 7.6),
    ...twig([0, -50], [30, -68], 6.8),
    ...twig([4, -66], [-16, -86], 6.4),
    dot(10, -92, 7, 'main'),
    ...place(leaf(44, 17, 8), { x: 4, y: 56, turn: -62 }),
    ...place(leaf(40, 15, -8), { x: 5, y: 60, turn: 66 }),
  ];
};
const ivy = (): Mark[] => {
  const vine: P[] = [
    [-30, -92],
    [16, -62],
    [-20, -20],
    [22, 22],
    [-12, 58],
    [14, 92],
  ];
  const line = curve(vine);
  const one = (k: number): Mark[] => [
    ...place(
      [
        blob(
          loop(
            [0, 0],
            [10, 4],
            [19, -4],
            [13, -13],
            [17, -24],
            [6, -23],
            [0, -34],
            [-6, -23],
            [-17, -24],
            [-13, -13],
            [-19, -4],
            [-10, 4],
          ),
          'leaf',
        ),
        {
          ...brush(
            [
              [0, 0],
              [0, -26],
            ],
            1.3,
            'paper',
            [1, 0.2],
          ),
          a: 0.55,
          veil: true,
        },
        {
          ...brush(
            [
              [0, -6],
              [10, -10],
            ],
            1,
            'paper',
            [1, 0.2],
          ),
          a: 0.5,
          veil: true,
        },
        {
          ...brush(
            [
              [0, -6],
              [-10, -10],
            ],
            1,
            'paper',
            [1, 0.2],
          ),
          a: 0.5,
          veil: true,
        },
      ],
      { scale: k },
    ),
  ];
  return [
    brush(vine, 2.8, 'leaf', [0.8, 0.3]),
    ...steps(9, 0.05, 0.97).flatMap((t, i) => {
      const p = along(line, t);
      const s = i % 2 ? 1 : -1;
      const [x, y] = [p.x + s * 12, p.y + 5];
      return [
        stick([p.x, p.y], [x, y], 1.6, 'leaf'),
        ...place(one(1.05 - (i % 3) * 0.12), { x, y, turn: s * 76 + 20 }),
      ];
    }),
  ];
};
const ginkgo = (): Mark[] => {
  const one = (): Mark[] => [
    brush(
      [
        [0, 34],
        [3, 14],
        [0, -2],
      ],
      2.6,
      'main',
      [1, 0.8],
    ),
    blob(
      loop(
        [0, 2],
        [20, -10],
        [42, -20],
        [38, -36],
        [24, -45],
        [8, -44],
        [1, -28],
        [-7, -45],
        [-24, -44],
        [-39, -34],
        [-42, -19],
        [-20, -9],
      ),
      'main',
    ),
    ...[-58, -40, -22, 22, 40, 58].map((a) => {
      const [x, y] = polar(39, a - 90);
      return {
        ...brush(
          [
            [x * 0.16, y * 0.16],
            [x * 0.9, y * 0.9],
          ],
          1.1,
          'deep',
          [0.8, 0.2],
        ),
        a: 0.4,
        veil: true,
      } as Mark;
    }),
  ];
  return [
    ...place(one(), { x: -26, y: 22, turn: -24, scale: 1.05 }),
    ...place(one(), { x: 34, y: -12, turn: 22, scale: 0.86 }),
    ...place(one(), { x: 30, y: 58, turn: 60, scale: 0.6 }),
  ];
};
const maple = (): Mark[] => {
  const half: P[] = [
    [0, -52],
    [6, -36],
    [14, -40],
    [12, -24],
    [28, -36],
    [27, -28],
    [48, -30],
    [38, -14],
    [44, -8],
    [24, 2],
    [28, 12],
    [12, 9],
    [0, 14],
  ];
  const pts = [
    ...half,
    ...half
      .slice(1, -1)
      .map(([x, y]): P => [-x, y])
      .reverse(),
  ];
  const one: Mark[] = [
    brush(
      [
        [0, 8],
        [3, 24],
        [-1, 42],
      ],
      2.8,
      'main',
      [1, 0.7],
    ),
    blob(pts, 'main'),
    ...[
      [0, -44],
      [36, -26],
      [-36, -26],
      [24, 6],
      [-24, 6],
    ].map(
      ([x, y]) =>
        ({
          ...brush(
            [
              [0, 8],
              [x! * 0.5, y! * 0.5 + 3],
              [x! * 0.9, y! * 0.9],
            ],
            1.5,
            'deep',
            [1, 0.2],
          ),
          a: 0.45,
          veil: true,
        }) as Mark,
    ),
  ];
  return [
    ...place(one, { x: -20, y: 14, turn: -14, scale: 1.15 }),
    ...place(one, { x: 44, y: -40, turn: 26, scale: 0.66 }),
    ...place(one, { x: 42, y: 48, turn: 74, scale: 0.5 }),
  ];
};
const wheat = (): Mark[] => [
  brush(
    [
      [-4, 96],
      [2, 20],
      [0, -80],
    ],
    2.8,
    'accent',
    [1, 0.5],
  ),
  ...Array.from({ length: 7 }, (_, i) => i).flatMap((i) =>
    [-1, 1].flatMap((s) => [
      ...place(
        [blob(petal(25, 11), 'accent'), stick([0, -22], [s * 2, -46], 0.9, 'accent', [1, 0.2])],
        { x: s * 2, y: -2 - i * 12.5, turn: s * 27 },
      ),
    ]),
  ),
  ...place([blob(petal(24, 10), 'accent')], { x: 0, y: -84 }),
  ...place(leaf(64, 11, 26, 'accent'), { x: 1, y: 44, turn: 30 }),
];
const clover = (): Mark[] => {
  const one = (n: number): Mark[] => [
    brush(
      [
        [0, 0],
        [5, 30],
        [-2, 62],
      ],
      3,
      'leaf',
      [0.9, 1],
    ),
    ...spin(
      n,
      () => [
        blob(
          loop([0, 0], [15, -9], [20, -25], [10, -33], [0, -26], [-10, -33], [-20, -25], [-15, -9]),
          'main',
        ),
        {
          ...brush(
            [
              [-11, -17],
              [0, -12],
              [11, -17],
            ],
            2,
            'pale',
            [0.3, 0.3],
          ),
          a: 0.7,
          veil: true,
        },
      ],
      n === 4 ? 45 : 0,
    ),
  ];
  return [
    ...place(one(3), { x: -36, y: 18, scale: 0.8, turn: -10 }),
    ...place(one(4), { x: 14, y: -24, scale: 1.25, turn: 6 }),
    ...place(one(3), { x: 48, y: 28, scale: 0.68, turn: 16 }),
  ];
};
const willow = (): Mark[] =>
  (
    [
      [-30, 0.86],
      [2, 1.05],
      [34, 0.8],
    ] as const
  ).flatMap(([x, k]) => {
    const mid: P[] = [
      [x * 0.3, -92],
      [x * 0.9, -40 * k],
      [x, 20 * k],
      [x * 1.1, 90 * k],
    ];
    return [
      brush(mid, 2, 'leaf', [1, 0.3]),
      ...row(mid, steps(13, 0.12, 0.97), () => [blob(blade(26, 6.4, 3), 'leaf')], 28),
    ];
  });
const branch = (): Mark[] => [
  brush(
    [
      [-80, 40],
      [-30, 14],
      [20, 6],
      [84, -34],
    ],
    6,
    'ink',
    [0.9, 0.3],
  ),
  brush(
    [
      [-22, 12],
      [2, -22],
      [34, -44],
    ],
    3.4,
    'ink',
    [0.9, 0.3],
  ),
  brush(
    [
      [30, 2],
      [54, 14],
      [78, 12],
    ],
    2.8,
    'ink',
    [0.9, 0.3],
  ),
  ...[
    [-50, 22, -34],
    [-2, -24, -16],
    [36, -48, 30],
    [16, -34, -60],
    [84, -38, 40],
    [60, -22, -8],
    [80, 8, 80],
    [48, 8, 150],
  ].flatMap(([x, y, t]) =>
    place(
      [blob(petal(19, 12, 0.6), 'main'), blob(loop([-4, 1], [0, -7], [4, 1], [0, 4]), 'deep')],
      { x: x!, y: y!, turn: t! },
    ),
  ),
];
const reeds = (): Mark[] => [
  ...(
    [
      [-26, -14, 0.9],
      [2, 0, 1.08],
      [28, 14, 0.82],
    ] as const
  ).flatMap(([x, b, k]) => [
    brush(
      [
        [x * 0.3, 94],
        [x * 0.7, 10],
        [x + b, -60 * k],
      ],
      2.4,
      'leaf',
      [1, 0.6],
    ),
    ...place(
      [
        blob(mirrored([0, -26], [6, -20], [6.4, 18], [0, 26]), 'main'),
        stick([0, -26], [0, -40], 1.6, 'leaf'),
      ],
      { x: x + b * 1.05, y: -58 * k, turn: b * 0.5 },
    ),
  ]),
  ...place(leaf(120, 11, -34), { x: 0, y: 94, turn: -12 }),
  ...place(leaf(104, 10, 30), { x: 2, y: 94, turn: 14 }),
];
const mushroom = (): Mark[] => {
  const one = (spots: boolean): Mark[] => [
    blob(loop([-9, 0], [-7, 26], [-13, 52], [0, 57], [14, 51], [8, 26], [10, 0]), 'paper'),
    veil(loop([2, 4], [4, 30], [6, 52], [14, 50], [8, 26], [10, 2]), 'gray', 0.4),
    blob(loop([-12, 4], [0, 10], [14, 4], [8, 16], [-7, 16]), 'pale'),
    blob(
      loop([-44, 2], [-38, -24], [-14, -44], [12, -44], [37, -25], [45, 2], [22, 9], [-22, 9]),
      'main',
    ),
    ...(spots
      ? [
          [-22, -14, 7],
          [2, -30, 6],
          [18, -10, 8],
          [-4, -6, 4.6],
          [31, -14, 3.6],
          [-32, -2, 3.4],
        ]
      : [
          [-12, -26, 5],
          [14, -20, 6],
        ]
    ).map(([x, y, r]) => ({ ...dot(x!, y!, r!, 'paper'), veil: true })),
  ];
  return [
    ...place(one(false), { x: 48, y: 34, scale: 0.6, turn: 10 }),
    ...place(one(true), { x: -8, y: -10, scale: 1.2, turn: -3 }),
    ...[-66, -52, -36, 26, 62, 76].map((x, i) =>
      brush(
        [
          [x, 62],
          [x + 2, 48],
          [x + (i % 2 ? 9 : -6), 34 + (i % 3) * 5],
        ],
        2.6,
        'leaf',
        [1, 0.1],
      ),
    ),
  ];
};
const cotton = (): Mark[] => [
  brush(
    [
      [-10, 94],
      [0, 20],
      [12, -56],
    ],
    4,
    'ink',
    [1, 0.5],
  ),
  brush(
    [
      [-2, 32],
      [-26, 8],
      [-32, -14],
    ],
    3,
    'ink',
    [1, 0.5],
  ),
  brush(
    [
      [2, 10],
      [30, -4],
      [42, -20],
    ],
    2.8,
    'ink',
    [1, 0.5],
  ),
  ...(
    [
      [12, -66, 1],
      [-34, -26, 0.86],
      [46, -32, 0.74],
    ] as const
  ).flatMap(([x, y, k]) =>
    place(
      [
        ...spin(4, () => [blob(blade(27, 12), 'leaf')], 45),
        blob(
          loop([-22, 0], [-18, -18], [0, -23], [18, -18], [23, 0], [16, 17], [0, 21], [-17, 17]),
          'paper',
        ),
        {
          ...brush(
            [
              [0, -21],
              [-3, -4],
              [0, 19],
            ],
            1.6,
            'gray',
            [0.3, 0.3],
          ),
          a: 0.6,
          veil: true,
        },
        {
          ...brush(
            [
              [-20, 2],
              [-4, -2],
              [20, 1],
            ],
            1.6,
            'gray',
            [0.3, 0.3],
          ),
          a: 0.6,
          veil: true,
        },
      ],
      { x, y, scale: k },
    ),
  ),
];
const thorns = (): Mark[] => {
  const mid: P[] = [
    [-76, 60],
    [-50, -10],
    [-6, 20],
    [22, -40],
    [76, -58],
  ];
  const line = curve(mid);
  return [
    brush(mid, 5.4, 'ink', [0.8, 0.3]),
    ...steps(11, 0.06, 0.94).flatMap((t, i) => {
      const p = along(line, t);
      const s = i % 2 ? 1 : -1;
      return place(
        [
          blob(
            [
              [-4, 1],
              [4, 1],
              [2, -13],
            ],
            'ink',
          ),
        ],
        { ...p, turn: p.turn + s * 72 },
      );
    }),
    ...place(leaf(34, 18, 4), { x: -46, y: -8, turn: -40 }),
    ...place(leaf(30, 16, 4), { x: 24, y: -42, turn: -70 }),
    ...place(leaf(30, 16, -4), { x: 4, y: 12, turn: 120 }),
  ];
};

const T: Tone = 'leaf';
export const GREENS = {
  olive: { name: '橄欖枝', marks: olive },
  eucalyptus: { name: '尤加利', marks: eucalyptus },
  fern: { name: '蕨葉', marks: fern },
  berries: { name: '漿果枝', marks: berries },
  willow: { name: '垂柳', marks: willow },
  ivy: { name: '常春藤', marks: ivy },
  thorns: { name: '荊棘', marks: thorns },
  bud: { name: '花苞枝', marks: branch },
  cotton: { name: '棉花', marks: cotton },
  reeds: { name: '香蒲', marks: reeds },
  wheat: { name: '麥穗', marks: wheat },
  clover: { name: '幸運草', marks: clover },
  ginkgo: { name: '銀杏', marks: ginkgo },
  maple: { name: '楓葉', marks: maple },
  mushroom: { name: '蘑菇', marks: mushroom },
} satisfies Record<string, Green>;
export type GreenId = keyof typeof GREENS;
/** 花束裡當葉子的 */
export const FILLERS = ['olive', 'eucalyptus', 'fern', 'berries', 'willow', 'wheat'] as const;
export type FillerId = (typeof FILLERS)[number];
export const plainLeaf = (len: number, w: number, bend = 0) => leaf(len, w, bend, T);
