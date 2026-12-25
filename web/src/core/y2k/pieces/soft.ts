/** 液態的形狀、花 */
import { cut, joined, melted, offset, shared, softened } from '@/core/path/clip';
import {
  around,
  blob,
  box,
  curve,
  disc,
  draw,
  hoop,
  pol,
  put,
  range,
  ribbon,
  spin,
  star,
  tail,
  wire,
} from '../pen';
import type { PieceMap } from './catalog';

const dots = (...p: readonly (readonly [number, number, number])[]) =>
  joined(...p.map(([x, y, r]) => disc(x, y, r)));
/** 往外變胖的花瓣 */
const petal = (len: number, w: number, from = 0) =>
  draw(
    `M0 ${-from}C${-w * 0.2} ${-len * 0.4} ${-w} ${-len * 0.62} ${-w * 0.8} ${-len * 0.84}C${-w * 0.6} ${-len * 1.04} ${w * 0.6} ${-len * 1.04} ${w * 0.8} ${-len * 0.84}C${w} ${-len * 0.62} ${w * 0.2} ${-len * 0.4} 0 ${-from}Z`,
  );

export const BLOBS: PieceMap = {
  'blob-puddle': [
    '水窪',
    () =>
      blob(
        [-92, -8],
        [-58, -58],
        [-8, -40],
        [36, -76],
        [88, -34],
        [66, 16],
        [94, 56],
        [38, 74],
        [-6, 48],
        [-52, 78],
        [-72, 34],
      ),
  ],
  'blob-chain': [
    '黏在一起的水滴',
    () => melted(dots([-66, 34, 30], [-22, -8, 21], [24, -44, 34], [70, 0, 18], [30, 40, 24]), 17),
  ],
  'blob-lava': [
    '熔岩燈',
    () =>
      joined(
        melted(joined(disc(0, 62, 48, 34), disc(-8, -4, 27), disc(12, -46, 17)), 13),
        disc(-22, -78, 13, 15),
        disc(40, 0, 8),
      ),
  ],
  'blob-drip': [
    '往下滴',
    () =>
      softened(
        joined(
          box(-98, -70, 196, 46, 20),
          ...(
            [
              [-78, 40, 15],
              [-44, 96, 20],
              [-8, 24, 13],
              [24, 74, 18],
              [58, 8, 12],
              [82, 48, 15],
            ] as const
          ).map(([x, h, w]) => box(x - w / 2, -50, w, 36 + h, w / 2)),
        ),
        5,
      ),
  ],
  'blob-ring': [
    '水珠圈',
    () =>
      melted(
        around(9, (i) => disc(0, -66, [24, 15, 19][i % 3]!)),
        14,
      ),
  ],
  'blob-cross': [
    '融合十字',
    () => melted(dots([0, -66, 32], [66, 0, 32], [0, 66, 32], [-66, 0, 32], [0, 0, 22]), 26),
  ],
  'blob-peanut': [
    '雙圈',
    () => {
      const p = spin(melted(dots([-46, 0, 46], [50, 0, 36]), 30), -32);
      return joined(cut(p, offset(p, -7)), offset(p, -17, 'round'));
    },
  ],
  'blob-hole': [
    '起司洞',
    () =>
      cut(
        blob([-90, 10], [-62, -62], [6, -78], [72, -60], [92, 4], [54, 72], [-20, 80], [-74, 62]),
        dots([-32, -24, 25], [36, -30, 15], [28, 30, 26], [-34, 40, 14], [66, 6, 8]),
      ),
  ],
  'blob-molecule': [
    '分子',
    () =>
      joined(
        ...(
          [
            [0, 0, -62, -44],
            [0, 0, 64, -34],
            [0, 0, 8, 70],
            [64, -34, 88, 22],
          ] as const
        ).map(([a, b, c, d]) =>
          wire(
            [
              [a, b],
              [c, d],
            ],
            9,
          ),
        ),
        dots([0, 0, 27], [-62, -44, 21], [64, -34, 18], [8, 70, 15], [88, 22, 10]),
      ),
  ],
  'blob-contour': [
    '等高線',
    () => {
      const p = blob(
        [-94, 0],
        [-50, -72],
        [10, -50],
        [62, -80],
        [92, -14],
        [54, 30],
        [66, 76],
        [0, 62],
        [-60, 80],
      );
      return joined(
        ...range(5, (i) => {
          const a = offset(p, -i * 13, 'round');
          return cut(a, offset(a, -5, 'round'));
        }),
      );
    },
  ],
  'blob-worm': [
    '毛毛蟲線',
    () =>
      wire(
        curve([
          [-82, 30],
          [-56, -46],
          [-20, 34],
          [14, -46],
          [48, 34],
          [82, -30],
        ]),
        27,
      ),
  ],
  'blob-splash': [
    '濺開',
    () =>
      joined(
        softened(
          joined(
            disc(0, 0, 44),
            around(11, (i) =>
              ribbon(
                [
                  [0, -20],
                  [0, -[92, 66, 80, 58, 96, 70, 62, 88, 60, 84, 68][i]!],
                ],
                (t) => 21 * (1 - t) + 7,
              ),
            ),
          ),
          4,
        ),
        around(11, (i) => (i % 3 ? [] : disc(4, -102, 5)), 6),
      ),
  ],
};

export const FLOWERS: PieceMap = {
  'flower-five': [
    '泡泡花',
    () =>
      cut(
        melted(
          joined(
            around(5, () => disc(0, -58, 35)),
            disc(0, 0, 40),
          ),
          5,
        ),
        disc(0, 0, 21),
      ),
  ],
  'flower-eight': [
    '八瓣雛菊',
    () =>
      joined(
        around(8, () => petal(100, 21, 24)),
        disc(0, 0, 19),
      ),
  ],
  'flower-gerbera': [
    '疊瓣花',
    () => {
      const a = around(12, () => petal(100, 14, 20));
      const b = around(12, () => petal(64, 11, 14), 15);
      return joined(cut(a, offset(b, 4)), cut(b, disc(0, 0, 24)), disc(0, 0, 16));
    },
  ],
  'flower-smile': [
    '笑臉花',
    () =>
      cut(
        melted(
          joined(
            around(8, () => disc(0, -68, 29)),
            disc(0, 0, 62),
          ),
          3,
        ),
        disc(-17, -12, 6.5, 11),
        disc(17, -12, 6.5, 11),
        wire('M-28 14Q0 44 28 14', 7),
      ),
  ],
  'flower-clover': [
    '四葉',
    () =>
      around(
        4,
        () =>
          put(
            draw(
              'M0 0C-10 -20 -50 -34 -42 -70C-36 -94 -8 -92 0 -72C8 -92 36 -94 42 -70C50 -34 10 -20 0 0Z',
            ),
            0,
            -3,
          ),
        45,
      ),
  ],
  'flower-drop': [
    '水滴花',
    () =>
      around(6, () =>
        draw('M0 -22C-10 -44 -24 -62 -20 -82C-16 -102 16 -102 20 -82C24 -62 10 -44 0 -22Z'),
      ),
  ],
  'flower-spin': [
    '風車花',
    () =>
      cut(
        around(7, () => draw('M0 0C-34 -28 -30 -82 14 -98C30 -72 26 -30 0 0Z')),
        disc(0, 0, 13),
      ),
  ],
  'flower-rim': [
    '空心花',
    () => {
      const f = softened(
        melted(
          joined(
            around(6, () => disc(0, -60, 34)),
            disc(0, 0, 44),
          ),
          7,
        ),
        4,
      );
      return joined(cut(f, offset(f, -10, 'round')), hoop(0, 0, 26, 9));
    },
  ],
  'flower-tulip': [
    '圖形鬱金香',
    () =>
      joined(
        draw(
          'M-34 -84C-20 -78 -8 -66 0 -96C8 -66 20 -78 34 -84C46 -40 36 -8 0 -8C-36 -8 -46 -40 -34 -84Z',
        ),
        box(-4, -12, 8, 108),
        draw('M-3 84C-14 40 -44 34 -62 20C-60 62 -34 84 -3 90Z'),
        draw('M3 70C12 34 38 26 58 10C58 50 34 72 3 78Z'),
      ),
  ],
  'flower-star': [
    '花與星',
    () =>
      cut(
        melted(
          joined(
            around(5, () => disc(0, -62, 34), 36),
            disc(0, 0, 50),
          ),
          4,
        ),
        star(46, 0.44),
      ),
  ],
  'flower-aster': [
    '米字花',
    () =>
      softened(
        around(8, () => box(-9, -100, 18, 100, 9)),
        2,
      ),
  ],
  'flower-orb': [
    '蒲公英球',
    () =>
      joined(
        around(16, (i) =>
          joined(
            box(-1.5, i % 2 ? -66 : -92, 3, i % 2 ? 60 : 86),
            disc(0, i % 2 ? -68 : -92, i % 2 ? 5.5 : 8),
          ),
        ),
        disc(0, 0, 14),
      ),
  ],
  'flower-vine': [
    '捲藤花',
    () =>
      joined(
        ribbon(
          curve([
            [-88, 66],
            [-50, 78],
            [-4, 50],
            [10, 4],
            [34, -20],
          ]),
          (t) => 5 + t * 4,
        ),
        ribbon(
          range(40, (i) => {
            const [x, y] = pol(22 - i * 0.46, 130 - i * 13);
            return [-34 + x, 44 + y] as const;
          }),
          tail(7, 0.6),
        ),
        put(
          joined(
            cut(
              melted(
                joined(
                  around(5, () => disc(0, -30, 19)),
                  disc(0, 0, 22),
                ),
                3,
              ),
              disc(0, 0, 11),
            ),
          ),
          48,
          -44,
        ),
        shared(
          draw('M-60 74C-88 60 -96 32 -92 14C-66 22 -52 46 -60 74Z'),
          box(-120, -120, 240, 240),
        ),
      ),
  ],
};
