/** 手繪的花：每朵花頭大約 100 × 100，中心在 (0, 0)；整枝的樣子加上花莖與葉子。都是自己畫的形狀。 */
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
  veil,
} from '../marks';

export interface Flower {
  name: string;
  head: () => Mark[];
  /** 整枝的樣子（沒有就用一般的花莖） */
  whole?: () => Mark[];
  /** 花頭往下垂、側面的花：放進花束時不轉方向 */
  upright?: boolean;
  /** 花束裡的大小（預設 1） */
  size?: number;
}

/* ---------- 葉子與莖 ---------- */

/** 一片有葉脈的葉子，根在 (0, 0) 往上長 */
export const leaf = (len: number, w: number, bend = 0, tone: Mark['tone'] = 'leaf'): Mark[] => [
  blob(blade(len, w, bend), tone),
  {
    ...brush(
      [
        [0, -len * 0.06],
        [bend * 0.24, -len * 0.5],
        [bend * 0.74, -len * 0.86],
      ],
      Math.max(1, w * 0.07),
      'paper',
      [0.7, 0.2],
    ),
    a: 0.55,
    veil: true,
  },
];
/** 莖的兩側長葉子 */
export function leafyStem(
  mid: readonly (readonly [number, number])[],
  o: {
    n: number;
    len: number;
    w: number;
    from?: number;
    to?: number;
    open?: number;
    stem?: number;
  },
): Mark[] {
  const line = curve(mid);
  const { n, len, w, from = 0.1, to = 0.95, open = 48, stem = 3.4 } = o;
  const out: Mark[] = [];
  for (let i = 0; i < n; i++) {
    const t = from + ((to - from) * i) / Math.max(1, n - 1);
    const p = along(line, t);
    const s = i % 2 ? 1 : -1;
    const k = 1 - 0.42 * (i / n);
    out.push(...place(leaf(len * k, w * k, s * len * 0.12), { ...p, turn: p.turn + s * open }));
  }
  return [...out, brush(mid, stem, 'leaf', [0.9, 0.4])];
}
const stemmed = (head: Mark[], o: { bend?: number; leaves?: Mark[]; h?: number } = {}): Mark[] => {
  const { bend = 10, h = 130 } = o;
  return [
    brush(
      [
        [0, 20],
        [bend, h * 0.55],
        [bend * 0.3, h],
      ],
      5,
      'leaf',
      [0.7, 1],
    ),
    ...(o.leaves ?? [
      ...place(leaf(58, 21, 12), { x: bend * 0.9, y: h * 0.66, turn: 52 }),
      ...place(leaf(50, 18, -10), { x: bend * 0.7, y: h * 0.8, turn: -50 }),
    ]),
    ...head,
  ];
};

/* ---------- 花頭 ---------- */

/** 銀蓮花：六片圓花瓣、深色的花心與一圈花藥 */
const anemone = (): Mark[] => [
  ...spin(
    6,
    (i) => [
      blob(petal(50, 42, 0.64), 'main'),
      veil(petal(27, 13, 0.6), 'deep', 0.28),
      ...[-5, 5].map((x) => ({
        ...brush(
          [
            [x * 0.4, -16],
            [x * (1.2 + (i % 2) * 0.3), -38],
          ],
          1.3,
          'deep',
          [0.8, 0.1],
        ),
        a: 0.35,
        veil: true,
      })),
    ],
    8,
  ),
  blob(oval(0, 0, 9.5, 8.8), 'ink'),
  ...spin(15, (i) => [
    stick([0, -9], [0, -14 - (i % 3) * 2], 0.9),
    dot(0, -15.5 - (i % 3) * 2, 1.7),
  ]),
];
/** 罌粟：大而皺的花瓣，杯狀 */
const poppy = (): Mark[] => [
  blob(
    loop([-44, -6], [-38, -36], [-12, -46], [14, -45], [40, -34], [45, -4], [24, 12], [-22, 12]),
    'deep',
  ),
  blob(loop([-6, 6], [-34, 4], [-50, -14], [-46, 14], [-34, 34], [-8, 38], [4, 24]), 'main'),
  blob(loop([6, 6], [30, 0], [50, -16], [48, 12], [36, 32], [12, 40], [-3, 26]), 'main'),
  ...[
    [-30, 26, -10, 8],
    [-40, 10, -14, 4],
    [30, 24, 11, 8],
    [40, 8, 15, 3],
  ].map(([x, y, u, v]) => ({
    ...brush(
      [
        [x!, y!],
        [(x! + u!) / 2, (y! + v!) / 2 + 3],
        [u!, v!],
      ],
      1.5,
      'deep',
      [0.2, 0.8],
    ),
    a: 0.4,
    veil: true,
  })),
  blob(oval(0, -4, 11, 9), 'ink'),
  ...spin(12, () => [stick([0, -9], [0, -17], 1), dot(0, -18, 1.8)], 6).map((m) => ({
    ...m,
    pts: m.pts.map(([x, y]) => [x, y * 0.8 - 4] as const),
  })),
];
/** 玫瑰：由外往內一層層包起來 */
const rose = (): Mark[] => {
  const layer = (n: number, r: number, w: number, from: number, tone: Mark['tone']) =>
    spin(
      n,
      () => [
        blob(
          loop(
            [-w * 0.42, -r * 0.2],
            [-w / 2, -r * 0.72],
            [-w * 0.2, -r * 1.02],
            [w * 0.22, -r],
            [w / 2, -r * 0.66],
            [w * 0.4, -r * 0.18],
          ),
          tone,
        ),
        {
          ...brush(
            [
              [-w * 0.4, -r * 0.7],
              [-w * 0.05, -r * 0.93],
              [w * 0.38, -r * 0.7],
            ],
            2,
            'pale',
            [0.2, 0.2],
          ),
          a: 0.6,
          veil: true,
        },
      ],
      from,
    );
  return [
    ...layer(5, 50, 62, 10, 'main'),
    ...layer(5, 39, 48, 46, 'main'),
    ...layer(4, 29, 38, 20, 'main'),
    blob(oval(0, 0, 18, 17), 'main'),
    {
      ...brush(
        [
          [-14, 3],
          [-10, -11],
          [5, -14],
          [14, -3],
          [8, 10],
          [-4, 10],
          [-8, 1],
          [-1, -6],
          [6, -1],
          [2, 4],
        ],
        3,
        'deep',
        [0.4, 0.5],
      ),
      a: 0.85,
    },
    {
      ...brush(
        [
          [-24, 12],
          [-14, 24],
          [6, 26],
          [22, 15],
        ],
        2.6,
        'deep',
        [0.2, 0.2],
      ),
      a: 0.6,
    },
    {
      ...brush(
        [
          [25, -14],
          [30, 2],
          [24, 15],
        ],
        2.4,
        'deep',
        [0.2, 0.2],
      ),
      a: 0.55,
    },
    {
      ...brush(
        [
          [-29, -10],
          [-20, -25],
          [-4, -31],
        ],
        2.4,
        'deep',
        [0.2, 0.2],
      ),
      a: 0.55,
    },
  ];
};
/** 牡丹：很多層、邊緣有缺口的花瓣 */
const peony = (): Mark[] => {
  const p = (len: number, w: number) => petal(len, w, 0.7, 0.1);
  return [
    ...spin(8, () => [blob(p(52, 40), 'main')], 0),
    ...spin(7, () => [blob(p(42, 33), 'pale'), veil(petal(24, 15), 'main', 0.5)], 20),
    ...spin(6, () => [blob(p(31, 26), 'main'), veil(petal(18, 11), 'deep', 0.35)], 5),
    ...spin(5, () => [blob(p(20, 18), 'pale')], 30),
    ...spin(9, (i) => [
      stick([0, 0], [0, -9 - (i % 2) * 3], 1.4, 'accent'),
      dot(0, -10 - (i % 2) * 3, 2, 'accent'),
    ]),
  ];
};
/** 向日葵 */
const sunflower = (): Mark[] => [
  ...spin(15, (i) => [blob(blade(50 - (i % 3) * 3, 17, 3, 0.5), 'deep')], 12),
  ...spin(15, (i) => [
    blob(blade(48 - (i % 2) * 3, 16, -3, 0.5), 'main'),
    {
      ...brush(
        [
          [0, -20],
          [-2, -40],
        ],
        1.2,
        'deep',
        [0.8, 0.2],
      ),
      a: 0.4,
      veil: true,
    },
  ]),
  blob(oval(0, 0, 21), 'ink'),
  ...Array.from({ length: 34 }, (_, i) => {
    const [x, y] = polar(3.1 * Math.sqrt(i + 0.6), i * 137.5);
    return { ...dot(x, y, 1.25, 'accent'), a: 0.75, veil: true };
  }),
];
/** 雛菊 */
const daisy = (): Mark[] => [
  ...spin(14, (i) => [blob(petal(47 - (i % 3) * 3, 12.5, 0.7), 'main')], 4),
  ...spin(
    7,
    () => [
      {
        ...brush(
          [
            [0, -16],
            [0.6, -34],
          ],
          1.1,
          'deep',
          [0.8, 0.1],
        ),
        a: 0.35,
        veil: true,
      },
    ],
    14,
  ),
  blob(oval(0, 0, 13, 12.4), 'accent'),
  ...spin(9, () => [{ ...dot(0, -7.6, 1.3, 'ink'), a: 0.4, veil: true }]),
];
/** 櫻花 */
const sakura = (): Mark[] => [
  ...spin(5, () => [blob(petal(48, 42, 0.64, 0.15), 'main'), veil(petal(23, 12), 'deep', 0.3)]),
  ...spin(
    10,
    (i) => [
      stick([0, -3], [0, -17 - (i % 2) * 6], 1, 'deep', [0.9, 0.6]),
      dot(0, -19 - (i % 2) * 6, 1.8, 'accent'),
    ],
    18,
  ),
  blob(oval(0, 0, 4.4), 'deep'),
];
/** 波斯菊：花瓣尖端有齒 */
const cosmos = (): Mark[] => [
  ...spin(8, () => [
    blob(
      loop(
        [0, 0],
        [7, -20],
        [15, -42],
        [9, -49],
        [5, -45],
        [0, -51],
        [-5, -45],
        [-9, -49],
        [-15, -42],
        [-7, -20],
      ),
      'main',
    ),
    ...[-5, 0, 5].map((x) => ({
      ...brush(
        [
          [x * 0.5, -14],
          [x, -40],
        ],
        1.1,
        'deep',
        [0.8, 0.1],
      ),
      a: 0.32,
      veil: true,
    })),
  ]),
  blob(oval(0, 0, 9), 'accent'),
  ...spin(8, () => [dot(0, -9, 1.8, 'ink')]),
];
/** 山茶：圓而厚的花瓣、一束黃色的花蕊 */
const camellia = (): Mark[] => [
  ...spin(5, () => [blob(petal(51, 56, 0.6, 0.06), 'main'), veil(petal(32, 25), 'deep', 0.24)], 14),
  ...spin(
    3,
    () => [
      blob(petal(33, 40, 0.6), 'main'),
      {
        ...brush(
          [
            [-13, -22],
            [0, -32],
            [13, -22],
          ],
          1.8,
          'pale',
          [0.2, 0.2],
        ),
        a: 0.7,
        veil: true,
      },
    ],
    50,
  ),
  blob(oval(0, 0, 12, 11), 'paper'),
  ...spin(11, (i) => [
    stick([0, -2], [0, -11 - (i % 2) * 3], 1.5, 'accent'),
    dot(0, -12 - (i % 2) * 3, 2.3, 'accent'),
  ]),
];
/** 三色堇 */
const pansy = (): Mark[] => [
  blob(loop([0, -6], [-26, -12], [-34, -38], [-14, -50], [2, -40]), 'deep'),
  blob(loop([0, -6], [26, -12], [34, -38], [14, -50], [-2, -40]), 'deep'),
  blob(loop([0, 0], [-22, -14], [-48, -8], [-46, 16], [-22, 18]), 'main'),
  blob(loop([0, 0], [22, -14], [48, -8], [46, 16], [22, 18]), 'main'),
  blob(
    loop([0, -2], [-22, 10], [-28, 34], [-10, 48], [0, 43], [10, 48], [28, 34], [22, 10]),
    'main',
  ),
  veil(loop([0, -2], [-10, 10], [-15, 28], [0, 24], [15, 28], [10, 10]), 'ink', 0.8),
  veil(loop([-4, 0], [-18, -4], [-29, 4], [-17, 8]), 'ink', 0.7),
  veil(loop([4, 0], [18, -4], [29, 4], [17, 8]), 'ink', 0.7),
  blob(mirrored([0, -7], [7, -1], [5, 7], [0, 9]), 'accent'),
];
/** 百合：六片尖瓣、長花蕊 */
const lily = (): Mark[] => {
  const p = (w: number) => [
    blob(blade(54, w, 5, 0.5), 'main'),
    {
      ...brush(
        [
          [0, -6],
          [1.5, -28],
          [4.5, -50],
        ],
        1.9,
        'deep',
        [0.8, 0.1],
      ),
      a: 0.4,
      veil: true,
    },
    ...[
      [-3, -16],
      [4, -20],
      [-2, -25],
      [3, -12],
    ].map(([x, y]) => ({ ...dot(x!, y!, 1, 'deep'), a: 0.6, veil: true })),
  ];
  return [
    ...spin(3, () => p(21), 60),
    ...spin(3, () => p(27)),
    ...spin(
      6,
      (i) => [
        brush(
          [
            [0, 0],
            [2, -15],
            [5, -27 - (i % 2) * 3],
          ],
          1.4,
          'pale',
          [1, 0.8],
        ),
        ...place([blob(oval(0, 0, 4.6, 1.9), 'ink')], { x: 5, y: -28 - (i % 2) * 3, turn: 14 }),
      ],
      28,
    ),
  ];
};
/** 彼岸花：往後捲的細花瓣、很長的花蕊 */
const lycoris = (): Mark[] => {
  const arm = (s: number, a: number, r: number): Mark[] => {
    const [x, y] = polar(r, a);
    return [
      brush(
        [
          [0, 0],
          [x * 0.55, y * 0.6 - 9],
          [x, y],
          [x * 1.12, y + 11],
          [x * 0.96, y + 15],
        ],
        5.6,
        'main',
        [0.5, 0.2],
      ),
      brush(
        [
          [0, 0],
          [x * 0.9, y * 0.75 - 16],
          [x * 1.62, y * 1.2 - 8 + s * 2],
        ],
        1.3,
        'deep',
        [0.8, 0.6],
      ),
      dot(x * 1.63, y * 1.2 - 9 + s * 2, 2, 'accent'),
    ];
  };
  return [
    ...[-172, -150, -128, -106, -84, -62, -40, -18, -4].flatMap((a, i) =>
      arm(i % 2, a, 29 + (i % 3) * 3),
    ),
    blob(oval(0, 1, 6, 5), 'deep'),
  ];
};
/** 繡球：一團四瓣的小花 */
const hydrangea = (): Mark[] => {
  const four = (tone: Mark['tone']) => [
    ...spin(4, () => [blob(petal(11.5, 11.5, 0.62), tone)], 45),
    dot(0, 0, 1.7, 'accent'),
  ];
  const seats: [number, number][] = [];
  for (const [r, n, off] of [
    [40, 13, 0],
    [27, 9, 14],
    [13, 5, 30],
    [0, 1, 0],
  ] as const)
    for (let i = 0; i < n; i++) {
      const [x, y] = polar(r, off + (360 * i) / n);
      seats.push([x, y * 0.86]);
    }
  return [
    blob(oval(0, 0, 45, 39), 'deep'),
    ...seats.flatMap(([x, y], i) =>
      place(four(i % 3 === 0 ? 'pale' : 'main'), {
        x,
        y,
        turn: (i * 47) % 90,
        scale: 0.92 + (i % 4) * 0.06,
      }),
    ),
  ];
};
/** 風鈴草：垂下來的一朵，根在上面 */
export const bell = (s = 1): Mark[] =>
  place(
    [
      blob(
        loop(
          [0, -30],
          [13, -24],
          [17, 0],
          [27, 19],
          [17, 17],
          [10, 27],
          [0, 18],
          [-10, 27],
          [-17, 17],
          [-27, 19],
          [-17, 0],
          [-13, -24],
        ),
        'main',
      ),
      ...[-7, 0, 7].map((x) => ({
        ...brush(
          [
            [x * 0.6, -24],
            [x, -2],
            [x * 1.5, 16],
          ],
          1.5,
          'deep',
          [0.4, 0.3],
        ),
        a: 0.42,
        veil: true,
      })),
      blob(loop([-13, -26], [-4, -38], [4, -38], [13, -26], [6, -21], [0, -26], [-6, -21]), 'leaf'),
    ],
    { scale: s },
  );
const bellflower = (): Mark[] => [
  brush(
    [
      [-26, 60],
      [-24, 8],
      [-4, -38],
      [22, -42],
      [30, -24],
    ],
    4,
    'leaf',
    [1, 0.6],
  ),
  ...place(bell(1.02), { x: 32, y: 4, turn: -6 }),
  brush(
    [
      [-24, 6],
      [-34, -8],
      [-31, -20],
    ],
    2.6,
    'leaf',
    [1, 0.6],
  ),
  ...place(bell(0.62), { x: -32, y: 2, turn: 8 }),
];
/** 鬱金香（側面） */
const tulip = (): Mark[] => [
  blob(
    loop(
      [-22, 26],
      [-34, 0],
      [-27, -34],
      [-14, -18],
      [-4, -42],
      [6, -20],
      [20, -40],
      [33, -8],
      [24, 26],
      [0, 34],
    ),
    'deep',
  ),
  blob(loop([-6, 34], [-34, 22], [-37, -10], [-27, -36], [-8, -8], [2, 18]), 'main'),
  blob(loop([6, 34], [34, 20], [38, -12], [28, -36], [10, -8], [-3, 18]), 'main'),
  blob(mirrored([0, -38], [14, -12], [16, 14], [8, 32], [0, 35]), 'main'),
  ...[-6, 4].map((x) => ({
    ...brush(
      [
        [x, 24],
        [x * 1.3, 2],
        [x * 0.6, -20],
      ],
      1.6,
      'pale',
      [0.3, 0.1],
    ),
    a: 0.6,
    veil: true,
  })),
];
/** 薰衣草 */
const lavender = (): Mark[] => {
  const out: Mark[] = [
    brush(
      [
        [0, 64],
        [3, 10],
        [0, -56],
      ],
      2.6,
      'leaf',
      [1, 0.4],
    ),
  ];
  for (let i = 0; i < 9; i++) {
    const y = 26 - i * 9.4;
    const k = 1 - i * 0.062;
    for (const s of [-1, 1])
      out.push(
        ...place([blob(petal(16 * k, 10 * k), i % 2 ? 'main' : 'deep')], {
          x: s * 2,
          y,
          turn: s * 58,
        }),
      );
    out.push(blob(oval(0, y - 4, 5.4 * k, 6 * k), 'main'));
  }
  out.push(
    blob(
      petal(12, 7).map(([x, y]) => [x, y - 56] as const),
      'main',
    ),
  );
  return out;
};
/** 鈴蘭 */
const muguet = (): Mark[] => {
  const stem = [
    [-20, 62],
    [-14, 4],
    [12, -40],
    [42, -44],
  ] as const;
  const mid = curve(stem);
  const one = [
    blob(
      loop(
        [0, -9],
        [9, -6],
        [11, 5],
        [14, 11],
        [7, 9],
        [4, 13],
        [0, 10],
        [-4, 13],
        [-7, 9],
        [-14, 11],
        [-11, 5],
        [-9, -6],
      ),
      'main',
    ),
    {
      ...brush(
        [
          [-4, -5],
          [-5, 5],
        ],
        1.2,
        'deep',
        [0.3, 0.3],
      ),
      a: 0.35,
      veil: true,
    },
  ];
  return [
    brush(stem, 3.2, 'leaf', [1, 0.4]),
    ...[0.42, 0.55, 0.67, 0.78, 0.89, 0.99].flatMap((t, i) => {
      const p = along(mid, t);
      const s = i % 2 ? 1 : -1;
      const [x, y] = [p.x + (s > 0 ? 7 : -5) + 3, p.y + 13 + (s > 0 ? 3 : 0)];
      return [
        brush(
          [
            [p.x, p.y],
            [x, y - 14],
            [x, y - 8],
          ],
          1.4,
          'leaf',
          [1, 0.8],
        ),
        ...place(one, { x, y, scale: 1.02 - i * 0.07 }),
      ];
    }),
  ];
};
/** 蒲公英 */
const dandelion = (): Mark[] => [
  ...spin(26, (i) => {
    const r = 30 + (i % 3) * 8;
    return [
      stick([0, -5], [0, -r], 0.8, 'main', [0.8, 0.8]),
      ...[-46, -20, 0, 20, 46].map((a) => {
        const [x, y] = polar(9, a - 90, 0, -r);
        return stick([0, -r], [x, y], 0.8, 'main', [1, 0.3]);
      }),
      dot(0, -r + 1, 1.3, 'deep'),
    ];
  }),
  blob(oval(0, 0, 6), 'leaf'),
];
/** 薊：一束往上的細絲 */
const thistle = (): Mark[] => [
  ...Array.from({ length: 17 }, (_, i) => {
    const a = -90 + (i - 8) * 8.4;
    const [x, y] = polar(47 - Math.abs(i - 8) * 1.3, a, 0, 6);
    return brush(
      [
        [(i - 8) * 1.2, 8],
        [x * 0.6, y * 0.62],
        [x, y],
      ],
      3.6,
      i % 2 ? 'main' : 'deep',
      [0.8, 0.3],
    );
  }),
  blob(mirrored([0, 0], [16, 4], [21, 20], [13, 34], [0, 38]), 'leaf'),
  ...[
    [-8, 12],
    [2, 11],
    [11, 13],
    [-12, 22],
    [-2, 21],
    [8, 22],
    [-6, 30],
    [4, 30],
  ].map(([x, y]) => ({
    ...brush(
      [
        [x! - 3, y!],
        [x!, y! + 4],
        [x! + 3, y!],
      ],
      1.1,
      'paper',
      [0.5, 0.5],
    ),
    a: 0.6,
    veil: true,
  })),
];
/** 牽牛花 */
const glory = (): Mark[] => [
  blob(
    loop(
      [0, -48],
      [28, -39],
      [46, -14],
      [44, 16],
      [27, 40],
      [0, 48],
      [-29, 39],
      [-46, 14],
      [-44, -16],
      [-27, -40],
    ),
    'main',
  ),
  ...spin(5, () => [veil(petal(46, 13, 0.8), 'pale', 0.85)], 0),
  veil(oval(0, 0, 13), 'paper', 0.8),
  ...spin(5, () => [stick([0, 0], [0, -7], 1.2, 'accent'), dot(0, -8, 1.6, 'accent')], 30),
];

const bellWhole = (): Mark[] => [
  brush(
    [
      [-6, 104],
      [-14, 20],
      [-2, -62],
      [26, -92],
      [44, -78],
    ],
    4.6,
    'leaf',
    [1, 0.6],
  ),
  ...place(bell(1.05), { x: 48, y: -44, turn: -6 }),
  brush(
    [
      [-12, -8],
      [-34, -36],
      [-40, -20],
    ],
    3,
    'leaf',
    [1, 0.6],
  ),
  ...place(bell(0.9), { x: -43, y: 14, turn: 8 }),
  brush(
    [
      [-13, 26],
      [18, 4],
      [28, 16],
    ],
    2.8,
    'leaf',
    [1, 0.6],
  ),
  ...place(bell(0.72), { x: 31, y: 40, turn: -8 }),
  ...place(leaf(70, 20, -14), { x: -8, y: 98, turn: -28 }),
  ...place(leaf(58, 17, 12), { x: -7, y: 100, turn: 34 }),
];

export const FLOWERS = {
  anemone: { name: '銀蓮花', head: anemone },
  poppy: { name: '罌粟', head: poppy },
  rose: { name: '玫瑰', head: rose },
  peony: { name: '牡丹', head: peony, size: 1.1 },
  camellia: { name: '山茶花', head: camellia },
  sunflower: { name: '向日葵', head: sunflower, size: 1.1 },
  daisy: { name: '雛菊', head: daisy, size: 0.82 },
  cosmos: { name: '波斯菊', head: cosmos, size: 0.9 },
  sakura: { name: '櫻花', head: sakura, size: 0.72 },
  pansy: { name: '三色堇', head: pansy, size: 0.86 },
  lily: { name: '百合', head: lily, size: 1.15 },
  glory: { name: '牽牛花', head: glory, size: 0.86 },
  hydrangea: { name: '繡球花', head: hydrangea, size: 1.15 },
  lycoris: { name: '彼岸花', head: lycoris, size: 1.05 },
  bellflower: { name: '風鈴草', head: bellflower, whole: bellWhole, upright: true, size: 0.95 },
  tulip: { name: '鬱金香', head: tulip, upright: true, size: 0.86 },
  lavender: { name: '薰衣草', head: lavender, upright: true, size: 1.1 },
  muguet: {
    name: '鈴蘭',
    head: muguet,
    whole: () => [
      ...place(leaf(122, 36, -18), { x: -20, y: 66, turn: -14 }),
      ...place(leaf(104, 32, 20), { x: -18, y: 66, turn: 22 }),
      ...muguet(),
    ],
    upright: true,
  },
  thistle: { name: '薊花', head: thistle, upright: true, size: 0.8 },
  dandelion: { name: '蒲公英', head: dandelion, size: 0.8 },
} satisfies Record<string, Flower>;
export type FlowerId = keyof typeof FLOWERS;
export const FLOWER_IDS = Object.keys(FLOWERS) as FlowerId[];

/** 整枝的花 */
export function wholeFlower(id: FlowerId): Mark[] {
  const f: Flower = FLOWERS[id];
  if (f.whole) return f.whole();
  if (id === 'lavender')
    return [
      ...place(lavender(), { turn: -8, x: -14, scale: 1.3 }),
      ...place(lavender(), { turn: 9, x: 14, y: 8, scale: 1.15 }),
    ];
  if (id === 'tulip')
    return stemmed(tulip(), {
      bend: 4,
      leaves: [
        ...place(leaf(106, 28, -20), { x: 2, y: 128, turn: -16 }),
        ...place(leaf(88, 25, 20), { x: 2, y: 128, turn: 20 }),
      ],
    });
  if (id === 'lycoris') return stemmed(lycoris(), { bend: 6, h: 118, leaves: [] });
  if (id === 'dandelion')
    return stemmed(dandelion(), {
      bend: 9,
      leaves: [-1, 1].flatMap((s) =>
        place(
          [
            blob(
              loop(
                [0, 0],
                [6, -14],
                [15, -18],
                [9, -30],
                [19, -38],
                [10, -48],
                [12, -62],
                [0, -74],
                [-10, -60],
                [-7, -48],
                [-17, -38],
                [-8, -28],
                [-13, -16],
                [-5, -12],
              ),
              'leaf',
            ),
          ],
          { x: 3, y: 128, turn: s * 56, scale: 0.86 },
        ),
      ),
    });
  return stemmed(f.head());
}
