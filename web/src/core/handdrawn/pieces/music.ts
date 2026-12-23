/** 手繪的樂器、音符與唱片 */
import {
  along,
  arc,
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
  poly,
  ring,
  round,
  spin,
  stick,
  type Tone,
} from '../marks';
import { FLOWERS } from './flowers';
import type { Green } from './greens';

type P = readonly [number, number];
const note = (tone: Tone = 'ink'): Mark[] => [
  blob(oval(-14, 40, 17, 12.5, -20), tone),
  { ...blob(oval(-14, 40, 7, 4.4, -20), 'paper'), a: 0.85 },
  stick([1, 38], [3, -44], 4.6, tone, [1, 1]),
  brush(
    [
      [3, -44],
      [12, -26],
      [34, -16],
      [33, 6],
      [25, 16],
    ],
    8,
    tone,
    [0.9, 0.1],
  ),
];
const beam = (): Mark[] => [
  blob(poly([-26, -36], [38, -50], [38, -34], [-26, -20]), 'ink'),
  stick([-26, -28], [-28, 42], 4.4, 'ink', [1, 1]),
  stick([36, -40], [34, 30], 4.4, 'ink', [1, 1]),
  blob(oval(-41, 44, 16, 11.5, -18), 'main'),
  blob(oval(21, 32, 16, 11.5, -18), 'main'),
];
const treble = (): Mark[] => [
  brush(
    [
      [4, 18],
      [-12, 14],
      [-10, -6],
      [10, -8],
      [22, 12],
      [12, 34],
      [-14, 34],
      [-30, 10],
      [-18, -22],
      [8, -48],
      [16, -78],
      [6, -92],
      [-6, -74],
      [-2, -30],
      [8, 40],
      [10, 66],
      [-4, 80],
      [-18, 72],
    ],
    7,
    'ink',
    [0.5, 0.8],
  ),
  dot(-15, 68, 8, 'ink'),
];
const bass = (): Mark[] => [
  brush(
    [
      [-28, -14],
      [-20, -36],
      [8, -42],
      [28, -20],
      [22, 16],
      [-4, 44],
      [-34, 58],
    ],
    9,
    'ink',
    [0.8, 0.1],
  ),
  dot(-22, -14, 9, 'ink'),
  dot(44, -26, 5, 'main'),
  dot(44, -2, 5, 'main'),
];
const signs = (): Mark[] => [
  ...place(
    [
      stick([-9, -34], [-11, 38], 3.6),
      stick([9, -40], [7, 32], 3.6),
      stick([-22, -6], [21, -18], 7),
      stick([-23, 18], [20, 6], 7),
    ],
    { x: -44, y: -6 },
  ),
  ...place(
    [
      stick([-9, -44], [-11, 32], 3.6, 'main'),
      brush(
        [
          [-10, 6],
          [6, -8],
          [15, 4],
          [6, 20],
          [-11, 33],
        ],
        5,
        'main',
        [0.5, 0.3],
      ),
    ],
    { x: 14, y: -10 },
  ),
  ...place(
    [
      stick([-9, -36], [-10, 20], 3.4),
      stick([9, -20], [8, 38], 3.4),
      stick([-10, -12], [9, -21], 6),
      stick([-10, 20], [9, 11], 6),
    ],
    { x: 62, y: 0 },
  ),
];
const keys = (): Mark[] => [
  blob(round(-92, -36, 184, 78, 5), 'ink'),
  ...Array.from({ length: 10 }, (_, i) => blob(round(-86 + i * 17.3, -20, 16.2, 58, 2), 'paper')),
  ...[0, 1, 3, 4, 5, 7, 8].map((i) => blob(round(-74.6 + i * 17.3, -21, 10, 34, 1.5), 'ink')),
  blob(box(-86, -30, 172, 7), 'main'),
];
const vinyl = (): Mark[] => [
  blob(oval(0, 0, 90), 'ink'),
  ...[80, 71, 62, 53, 44].map((r) => ({ ...ring(oval(0, 0, r), 0.9, 'gray'), a: 0.5, veil: true })),
  {
    ...blob([...arc(0, 0, 86, 86, -62, -38), ...arc(0, 0, 34, 34, -38, -62)], 'paper'),
    a: 0.18,
    veil: true,
  },
  {
    ...blob([...arc(0, 0, 86, 86, 118, 142), ...arc(0, 0, 34, 34, 142, 118)], 'paper'),
    a: 0.14,
    veil: true,
  },
  blob(oval(0, 0, 29), 'main'),
  { ...ring(oval(0, 0, 21), 1.2, 'deep'), a: 0.6, veil: true },
  dot(0, 0, 5.5, 'paper'),
];
const gramophone = (): Mark[] => {
  const cx = 26;
  const cy = -48;
  return [
    brush(
      [
        [-34, 38],
        [-44, 6],
        [-30, -18],
        [2, -34],
      ],
      13,
      'accent',
      [0.8, 1],
    ),
    ...spin(
      8,
      () => [
        blob(
          loop(
            [0, 0],
            [14, -18],
            [23, -44],
            [12, -54],
            [0, -50],
            [-12, -54],
            [-23, -44],
            [-14, -18],
          ),
          'main',
        ),
        {
          ...brush(
            [
              [0, -10],
              [0, -44],
            ],
            1.8,
            'deep',
            [0.4, 0.2],
          ),
          a: 0.5,
          veil: true,
        },
      ],
      12,
    ).map((m) => ({
      ...m,
      pts: m.pts.map(([x, y]): P => [cx + x * 0.98 + y * 0.08, cy + y * 0.86]),
    })),
    blob(oval(cx, cy, 14, 12), 'deep'),
    dot(cx - 2, cy + 1, 7, 'ink'),
    blob(poly([-66, 58], [58, 58], [68, 96], [-76, 96]), 'ink'),
    blob(round(-82, 92, 156, 11, 4), 'ink'),
    blob(round(-70, 50, 132, 11, 4), 'accent'),
    blob(oval(6, 47, 48, 8), 'ink'),
    blob(oval(6, 46, 15, 3.4), 'main'),
    brush(
      [
        [-34, 38],
        [-26, 44],
        [-12, 45],
      ],
      4,
      'accent',
      [1, 0.8],
    ),
    brush(
      [
        [64, 76],
        [82, 74],
        [84, 60],
      ],
      4,
      'accent',
      [1, 1],
    ),
    dot(84, 57, 5, 'accent'),
    ...place(FLOWERS.daisy.head(), { x: -46, y: 78, scale: 0.26 }),
  ];
};
const violin = (): Mark[] =>
  place(
    [
      blob(
        mirrored(
          [0, -22],
          [18, -20],
          [27, -8],
          [22, 10],
          [17, 19],
          [22, 30],
          [33, 44],
          [32, 66],
          [18, 80],
          [0, 82],
        ),
        'main',
      ),
      {
        ...ring(
          mirrored(
            [0, -17],
            [15, -15],
            [22, -6],
            [18, 9],
            [12, 19],
            [18, 32],
            [28, 46],
            [27, 63],
            [15, 75],
            [0, 77],
          ),
          1,
          'deep',
        ),
        a: 0.6,
        veil: true,
      },
      ...[-1, 1].map((s) =>
        brush(
          [
            [s * 9, 20],
            [s * 13, 24],
            [s * 9, 32],
            [s * 12, 42],
            [s * 15, 45],
          ],
          2,
          'ink',
          [0.8, 0.8],
        ),
      ),
      blob(poly([-5, -92], [5, -92], [6, 26], [-6, 26]), 'ink'),
      blob(poly([-6, 58], [6, 58], [9, 74], [-9, 74]), 'ink'),
      blob(poly([-13, 40], [13, 40], [11, 45], [-11, 45]), 'accent'),
      ...[-3, -1, 1, 3].map((x) => stick([x, -90], [x * 1.4, 60], 0.55, 'paper', [1, 1])),
      brush(
        [
          [0, -90],
          [0, -104],
          [9, -110],
          [12, -101],
          [5, -98],
        ],
        5,
        'deep',
        [1, 0.6],
      ),
      ...[-1, 1].flatMap((s) => [
        stick([0, -98], [s * 14, -100], 2.4, 'ink'),
        stick([0, -92], [s * 14, -93], 2.4, 'ink'),
      ]),
      ...place(
        [
          brush(
            [
              [0, -96],
              [5, 0],
              [0, 96],
            ],
            3,
            'accent',
            [0.7, 1],
          ),
          stick([-4, -90], [-5, 86], 1.4, 'gray', [1, 1]),
          blob(poly([-7, 80], [3, 80], [3, 94], [-7, 94]), 'ink'),
        ],
        { x: 44, y: 10, turn: 17 },
      ),
    ],
    { turn: 14 },
  );
const harp = (): Mark[] => {
  const top: P[] = [
    [-52, -62],
    [-34, -84],
    [-8, -66],
    [20, -56],
    [52, -82],
  ];
  const base: P[] = [
    [52, -82],
    [34, 10],
    [-22, 88],
  ];
  const [t, b] = [curve(top), curve(base)];
  return [
    ...Array.from({ length: 12 }, (_, i) => {
      const u = 0.08 + i * 0.074;
      const p = along(t, u);
      const q = along(b, 1 - u * 0.94);
      return stick([p.x, p.y], [q.x, q.y], 0.9, 'gray', [1, 1]);
    }),
    brush(
      [
        [-52, -66],
        [-58, 0],
        [-46, 86],
      ],
      9,
      'main',
      [1, 1],
    ),
    brush(top, 11, 'main', [0.8, 0.9]),
    brush(
      [
        [-26, 90],
        [36, 12],
        [54, -84],
      ],
      15,
      'main',
      [1, 0.7],
    ),
    {
      ...brush(
        [
          [-20, 80],
          [34, 8],
          [51, -78],
        ],
        2,
        'pale',
        [0.3, 0.3],
      ),
      a: 0.7,
      veil: true,
    },
    brush(
      [
        [-54, -64],
        [-70, -78],
        [-60, -92],
        [-48, -84],
        [-54, -76],
      ],
      5,
      'main',
      [1, 0.6],
    ),
    blob(round(-60, 82, 52, 14, 5), 'deep'),
    ...place(FLOWERS.rose.head(), { x: -44, y: -40, scale: 0.34 }),
    ...place([blob(petal(22, 11), 'leaf')], { x: -32, y: -30, turn: 120 }),
    ...place([blob(petal(22, 11), 'leaf')], { x: -54, y: -54, turn: -60 }),
  ];
};
const sax = (): Mark[] => [
  brush(
    [
      [-46, -84],
      [-30, -92],
      [-16, -82],
      [-10, -50],
      [2, 20],
      [8, 62],
      [28, 78],
      [46, 60],
      [50, 26],
    ],
    15,
    'accent',
    [0.3, 1],
  ),
  blob(
    loop([38, 34], [40, 12], [30, -6], [52, -12], [74, -4], [64, 16], [60, 38], [48, 44]),
    'accent',
  ),
  blob(oval(52, -7, 22, 6, 4), 'deep'),
  stick([-52, -80], [-42, -86], 8, 'ink'),
  ...[
    [-9, -40],
    [-5, -20],
    [-1, 0],
    [3, 20],
    [7, 40],
  ].flatMap(([x, y]) => [
    dot(x!, y!, 5.4, 'paper'),
    { ...ring(oval(x!, y!, 5.4), 1, 'ink'), a: 0.8 },
  ]),
  brush(
    [
      [4, -46],
      [14, -6],
      [20, 34],
    ],
    2,
    'ink',
    [0.8, 0.8],
  ),
  ...[
    [13, -12],
    [16, 8],
    [19, 28],
  ].map(([x, y]) => dot(x!, y!, 3.2, 'ink')),
];
const mic = (): Mark[] =>
  place(
    [
      blob(poly([-9, -14], [9, -14], [6, 80], [-6, 80]), 'ink'),
      { ...stick([-3, -4], [-2.4, 70], 2, 'paper'), a: 0.35, veil: true },
      blob(oval(0, -42, 25, 28), 'main'),
      ...[-14, -5, 5, 14].map((x) => ({
        ...brush(
          [
            [x * 0.8, -68],
            [x * 1.4, -42],
            [x * 0.8, -17],
          ],
          1.3,
          'deep',
          [0.5, 0.5],
        ),
        a: 0.55,
        veil: true,
      })),
      ...[-56, -44, -32].map((y) => ({
        ...brush(
          [
            [-22, y],
            [0, y + 4],
            [22, y],
          ],
          1.3,
          'deep',
          [0.4, 0.4],
        ),
        a: 0.55,
        veil: true,
      })),
      blob(round(-20, -21, 40, 10, 4), 'accent'),
    ],
    { turn: 24 },
  );
const headphone = (): Mark[] => [
  brush(
    [
      [-54, 20],
      [-58, -34],
      [-24, -70],
      [24, -70],
      [58, -34],
      [54, 20],
    ],
    9,
    'ink',
    [1, 1],
  ),
  brush(
    [
      [-40, -56],
      [0, -76],
      [40, -56],
    ],
    13,
    'main',
    [0.4, 0.4],
  ),
  ...[-1, 1].flatMap((s) => [
    blob(round(s * 50 - 13, 2, 26, 54, 11), 'main'),
    blob(round(s * 38 - 8, 6, 16, 46, 7), 'ink'),
    { ...ring(oval(s * 54, 29, 6, 14), 1.4, 'deep'), a: 0.6, veil: true },
  ]),
];
const cassette = (): Mark[] => [
  blob(round(-82, -52, 164, 106, 8), 'ink'),
  blob(round(-70, -42, 140, 66, 5), 'main'),
  blob(box(-62, -36, 124, 15), 'paper'),
  { ...stick([-54, -28], [46, -29], 1.3, 'ink'), a: 0.6 },
  blob(round(-48, -14, 96, 30, 14), 'ink'),
  ...[-30, 30].flatMap((x) => [
    dot(x, 1, 11, 'paper'),
    ...place(
      spin(6, () => [stick([0, -4], [0, -10], 2.4)]),
      { x, y: 1 },
    ),
  ]),
  blob(box(-14, -7, 28, 16), 'gray'),
  blob(poly([-46, 54], [-40, 32], [40, 32], [46, 54]), 'gray'),
  ...[-26, 26].map((x) => dot(x, 44, 3.4, 'ink')),
];
const metronome = (): Mark[] => [
  blob(poly([-20, -84], [20, -84], [46, 74], [-46, 74]), 'main'),
  blob(poly([-13, -68], [13, -68], [27, 34], [-27, 34]), 'paper'),
  ...[-50, -36, -22, -8, 6, 20].map((y, i) => ({ ...stick([-7 - i, y], [7 + i, y], 1.2), a: 0.6 })),
  blob(round(-54, 70, 108, 16, 5), 'deep'),
  stick([0, 34], [26, -78], 3, 'accent', [1, 1]),
  ...place([blob(poly([-8, -7], [8, -7], [6, 8], [-6, 8]), 'accent')], { x: 17, y: -40, turn: 13 }),
  dot(0, 52, 5, 'accent'),
];
const musicbox = (): Mark[] => [
  blob(round(-66, 14, 132, 62, 5), 'main'),
  blob(poly([-66, 14], [66, 14], [58, -46], [-58, -46]), 'deep'),
  blob(poly([-54, 10], [54, 10], [48, -38], [-48, -38]), 'pale'),
  blob(round(-70, 8, 140, 11, 4), 'accent'),
  blob(round(-72, 72, 144, 10, 4), 'accent'),
  ...place(
    [
      blob(
        loop([0, -20], [4, -10], [2, 2], [15, 16], [0, 21], [-15, 16], [-2, 2], [-4, -10]),
        'paper',
      ),
      dot(0, -25, 5, 'paper'),
      brush(
        [
          [-3, -9],
          [-13, -20],
          [-2, -36],
        ],
        2.4,
        'paper',
      ),
      brush(
        [
          [3, -9],
          [13, -20],
          [2, -36],
        ],
        2.4,
        'paper',
      ),
      stick([0, 20], [0, 32], 2.4, 'paper'),
    ],
    { x: 0, y: -24 },
  ),
  ...place(FLOWERS.rose.head(), { x: 0, y: 46, scale: 0.4 }),
  brush(
    [
      [70, 46],
      [84, 46],
      [84, 34],
    ],
    4,
    'accent',
    [1, 1],
  ),
  dot(84, 31, 5, 'accent'),
  brush(
    [
      [-46, 46],
      [-34, 36],
      [-26, 46],
      [-36, 52],
    ],
    2.4,
    'pale',
  ),
  brush(
    [
      [46, 46],
      [34, 36],
      [26, 46],
      [36, 52],
    ],
    2.4,
    'pale',
  ),
];
const staff = (): Mark[] => {
  const mid: P[] = [
    [-96, 26],
    [-50, -14],
    [0, 14],
    [48, 30],
    [98, -12],
  ];
  const line = curve(mid);
  const at = (t: number, up: number): P => {
    const p = along(line, t);
    return [p.x, p.y - up];
  };
  const put = (t: number, up: number, tone: Tone): Mark[] => {
    const [x, y] = at(t, up);
    return [
      blob(oval(x, y, 7, 5, -18), tone),
      stick([x + 6, y - 1], [x + 6, y - 32], 2, tone, [1, 1]),
    ];
  };
  return [
    ...[-18, -9, 0, 9, 18].map((d) =>
      brush(
        mid.map(([x, y]): P => [x, y + d]),
        1.6,
        'ink',
        [0.6, 0.6],
      ),
    ),
    ...place(treble(), { x: -76, y: 6, scale: 0.44 }),
    ...put(0.36, 4, 'main'),
    ...put(0.48, -6, 'ink'),
    ...put(0.6, 10, 'main'),
    ...put(0.76, 0, 'ink'),
    blob(
      poly(
        [at(0.76, 0)[0] + 5, at(0.76, 0)[1] - 34],
        [at(0.87, 8)[0] + 7, at(0.87, 8)[1] - 34],
        [at(0.87, 8)[0] + 7, at(0.87, 8)[1] - 27],
        [at(0.76, 0)[0] + 5, at(0.76, 0)[1] - 27],
      ),
      'ink',
    ),
    ...put(0.87, 8, 'ink'),
  ];
};
const handbell = (): Mark[] =>
  place(
    [
      blob(round(-5, -86, 10, 44, 4), 'ink'),
      dot(0, -88, 7, 'accent'),
      blob(mirrored([0, -44], [15, -40], [20, -10], [27, 22], [42, 44], [0, 48]), 'accent'),
      {
        ...brush(
          [
            [-9, -32],
            [-14, 0],
            [-26, 34],
          ],
          4,
          'paper',
          [0.4, 0.2],
        ),
        a: 0.5,
        veil: true,
      },
      dot(4, 52, 8, 'ink'),
      { ...ring(poly([-25, 21], [25, 21], [27, 27], [-27, 27]), 1, 'ink'), a: 0.4, veil: true },
      ...place(
        [
          blob(loop([0, 0], [-20, -12], [-27, 4], [-14, 11]), 'main'),
          blob(loop([0, 0], [20, -12], [27, 4], [14, 11]), 'main'),
          brush(
            [
              [0, 2],
              [-8, 20],
              [-16, 30],
            ],
            5,
            'main',
            [0.6, 1],
          ),
          brush(
            [
              [0, 2],
              [8, 20],
              [16, 30],
            ],
            5,
            'main',
            [0.6, 1],
          ),
          dot(0, 0, 5, 'deep'),
        ],
        { x: 0, y: -44 },
      ),
    ],
    { turn: 18 },
  );

const skip = (s: 1 | -1): Mark[] =>
  [34, 55].map((x) => {
    const pts = loop([x, -18], [x + 14, -9], [x + 23, 0], [x + 14, 9], [x, 18], [x + 1, 0]);
    return blob(
      pts.map(([a, b]): P => [a * s, b]),
      'ink',
    );
  });
export const transport = (): Mark[] => [
  ...skip(-1),
  ...skip(1),
  blob(loop([-10, -26], [8, -14], [24, 0], [8, 14], [-10, 26], [-11, 0]), 'main'),
];

export const MUSIC = {
  note: { name: '音符', marks: () => note() },
  beam: { name: '連音符', marks: beam },
  treble: { name: '高音譜號', marks: treble },
  bass: { name: '低音譜號', marks: bass },
  signs: { name: '升降記號', marks: signs },
  staff: { name: '飄動的五線譜', marks: staff },
  vinyl: { name: '黑膠唱片', marks: vinyl },
  gramophone: { name: '留聲機', marks: gramophone },
  violin: { name: '小提琴', marks: violin },
  harp: { name: '豎琴', marks: harp },
  sax: { name: '薩克斯風', marks: sax },
  keys: { name: '琴鍵', marks: keys },
  mic: { name: '麥克風', marks: mic },
  headphone: { name: '耳機', marks: headphone },
  cassette: { name: '錄音帶', marks: cassette },
  metronome: { name: '節拍器', marks: metronome },
  musicbox: { name: '音樂盒', marks: musicbox },
  handbell: { name: '手搖鈴', marks: handbell },
  transport: { name: '播放鍵', marks: transport },
} satisfies Record<string, Green>;
