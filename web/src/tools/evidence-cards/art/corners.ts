/**
 * 角落的花飾：每一種畫在 100 × 100 的框裡，(0, 0) 是卡片的左上角，沿著上邊與左邊長；其他三個角鏡像過去。
 * 加一種：在 RAW 加一行 `[名字, 大小, 畫法]`；大小是佔短邊的幾 %。
 */
import type { Shape } from '@/core/vector';
import { num, path, type Random } from '@/core/vector/kit';
import { type IconId, iconShapes } from './icons';
import { diamond, disc, group, leaf, type Pen, petal, polar, spark, spiral } from './pen';

export interface CornerCtx {
  pen: Pen;
  rand: Random;
  /** 花飾多不多：0 只有主體，1 滿滿的枝葉 */
  rich: number;
  icon: IconId;
}
type Draw = (c: CornerCtx) => Shape[];
/** 對著對角線再畫一次 */
const twin = (items: readonly Shape[]): Shape[] => [
  ...items,
  /* (x, y) → (y, x)：先左右相反再轉 90 度 */
  { type: 'group', items, rotate: -90, mirror: true },
];

/** 沿著上邊往右長的枝葉：n 對葉子 */
function sprig(p: Pen, x: number, y: number, len: number, n: number, size: number): Shape[] {
  const out: Shape[] = [
    ...p.line(
      `M${num(x)} ${num(y)}C${num(x + len * 0.4)} ${num(y - 7)} ${num(x + len * 0.7)} ${num(y + 6)} ${num(x + len)} ${num(y - 1)}`,
      1.6,
    ),
  ];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.7) / n;
    const s = size * (1.05 - t * 0.45);
    const px = x + len * t;
    const py = y + Math.sin(t * 5 + 3.6) * 3;
    out.push(group((i % 3 === 1 ? p.gem : p.body)(leaf(s, s * 0.52)), px, py, 1, i % 2 ? 38 : -38));
  }
  out.push(group(p.body(leaf(size * 0.62, size * 0.32)), x + len, y - 1, 1, -6));
  return out;
}
/** 花：外圈 n 瓣、裡面再一圈，中間是寶石 */
function bloom(
  p: Pen,
  x: number,
  y: number,
  r: number,
  n: number,
  tip: 'round' | 'point' | 'heart',
  layers = 1,
): Shape[] {
  const w = (2.3 * Math.PI * r) / n / (tip === 'point' ? 1.7 : 1.55);
  const out: Shape[] = [];
  for (let k = 0; k < layers; k++) {
    const s = 1 - k * 0.36;
    for (let i = 0; i < n; i++)
      out.push(
        group(
          [
            ...p.body(petal(r * s, w * s, tip), [-w / 2, -r, w / 2, 0]),
            ...(k ? [] : p.cut(`M0 ${num(-r * 0.36)}V${num(-r * 0.74)}`, 1.3)),
          ],
          x,
          y,
          1,
          (360 / n) * (i + k * 0.5),
        ),
      );
  }
  out.push(...p.gem(disc(x, y, r * 0.27)));
  const dots = Array.from({ length: 6 }, (_, i) => polar(x, y, r * 0.15, i * 60));
  out.push(...p.body(dots.map(([a, b]) => disc(a, b, r * 0.035)).join('') + disc(x, y, r * 0.05)));
  return out;
}
const leaves = (c: CornerCtx, most: number) => Math.round(most * c.rich);

const RAW = {
  none: ['沒有', 0, () => []],
  blossom: [
    '大花與枝葉',
    30,
    (c) => [
      ...(c.rich > 0.05 ? twin(sprig(c.pen, 34, 14, 26 + 38 * c.rich, 2 + leaves(c, 6), 15)) : []),
      ...bloom(c.pen, 21, 21, 23, 8, 'point', 2),
    ],
  ],
  cherry: [
    '櫻花',
    27,
    (c) => [
      ...(c.rich > 0.05 ? twin(sprig(c.pen, 32, 12, 20 + 30 * c.rich, 1 + leaves(c, 4), 13)) : []),
      ...bloom(c.pen, 20, 20, 21, 5, 'heart'),
      ...(c.rich > 0.3 ? twin(bloom(c.pen, 58, 14, 9, 5, 'heart')) : []),
    ],
  ],
  rose: [
    '玫瑰',
    25,
    (c) => [
      ...(c.rich > 0.05 ? twin(sprig(c.pen, 34, 12, 18 + 36 * c.rich, 2 + leaves(c, 5), 14)) : []),
      group(c.pen.gem(leaf(28, 16)), 30, 30, 1, 45),
      group(c.pen.gem(leaf(26, 15)), 32, 18, 1, 8),
      group(c.pen.gem(leaf(26, 15)), 18, 32, 1, 82),
      ...c.pen.body(
        'M22 3C32 2 40 9 40 18C45 26 40 37 30 39C22 44 11 41 8 33C0 28 1 17 8 12C10 6 15 3 22 3Z',
        [4, 2, 40, 42],
      ),
      ...c.pen.cut(
        'M9 13C16 6 30 7 35 16M8 32C4 22 11 14 20 14C29 14 33 22 30 28C27 34 17 34 15 28C14 23 19 19 23 22C25 24 23 27 21 26M39 19C38 29 31 36 22 36M13 38C20 40 27 38 30 34',
        1.6,
      ),
    ],
  ],
  lily: [
    '百合',
    28,
    (c) => [
      ...(c.rich > 0.05 ? twin(sprig(c.pen, 36, 10, 14 + 38 * c.rich, 1 + leaves(c, 4), 14)) : []),
      ...[-58, -22, 22, 58].map((a) =>
        group(c.pen.body(petal(44, 17, 'point'), [-9, -44, 9, 0]), 9, 9, 1, 135 + a),
      ),
      group(
        [...c.pen.body(petal(50, 19, 'point'), [-10, -50, 10, 0]), ...c.pen.cut('M0 -8V-40', 1.3)],
        9,
        9,
        1,
        135,
      ),
      ...[-11, 11, 0].map((a) =>
        group([...c.pen.line('M0 -6V-30', 1), ...c.pen.gem(disc(0, -32, 2.6))], 9, 9, 1, 135 + a),
      ),
    ],
  ],
  acanthus: [
    '莨苕葉',
    30,
    (c) => [
      ...twin([
        ...c.pen.line(`M8 8C26 4 40 10 48 20M${spiral(56, 18, 13, 1.3, 170, 1)}`, 3.4),
        group(c.pen.body(leaf(34, 18)), 14, 8, 1, 6),
        group(c.pen.body(leaf(24, 14)), 34, 10, 1, -14),
        ...(c.rich > 0.35
          ? [
              ...c.pen.line('M64 28C74 32 84 22 94 10', 2.4),
              group(c.pen.body(leaf(16, 9)), 78, 23, 1, -76),
            ]
          : []),
      ]),
      ...[-34, 0, 34].map((a) =>
        group(c.pen.body(petal(42, 20, 'point'), [-10, -42, 10, 0]), 8, 8, 1, 135 + a),
      ),
      ...c.pen.gem(disc(11, 11, 6.4)),
    ],
  ],
  flourish: [
    '花體捲線',
    26,
    (c) => [
      ...twin([
        ...c.pen.line('M6 6C30 2 50 10 62 24C70 34 62 44 54 38C48 32 58 24 66 28', 2.4),
        ...c.pen.line('M24 6C48 0 74 2 96 8', 1.8),
        ...c.pen.body(disc(97, 8, 2.8)),
        ...(c.rich > 0.4
          ? [
              group(c.pen.body(leaf(18, 9)), 46, 13, 1, -26),
              group(c.pen.body(leaf(14, 7)), 74, 3, 1, 24),
            ]
          : []),
      ]),
      ...c.pen.gem(diamond(10, 10, 7)),
    ],
  ],
  fan: [
    '裝飾藝術扇',
    24,
    (c) => [
      ...c.pen.body('M0 0H88A88 88 0 0 1 0 88Z', [0, 0, 80, 80]),
      ...c.pen.sink('M10 10H66A60 60 0 0 1 10 66Z'),
      ...c.pen.line('M0 0L82 22M0 0L62 62M0 0L22 82M0 0L74 43M0 0L43 74', 2),
      ...c.pen.body('M0 0H34A34 34 0 0 1 0 34Z', [0, 0, 34, 34]),
      ...c.pen.gem('M0 0H15A15 15 0 0 1 0 15Z'),
    ],
  ],
  rays: [
    '放射光',
    27,
    (c) => [
      ...Array.from({ length: 9 }, (_, i) => {
        const a = 4 + i * 10.25;
        const r = i % 2 ? 62 : 96;
        const [p, q, s] = [polar(0, 0, 22, a - 3), polar(0, 0, r, a), polar(0, 0, 22, a + 3)];
        return c.pen.body(
          `M${num(p[0])} ${num(p[1])}L${num(q[0])} ${num(q[1])}L${num(s[0])} ${num(s[1])}Z`,
        );
      }).flat(),
      ...c.pen.line('M28 0A28 28 0 0 1 0 28', 3),
      ...c.pen.gem('M0 0H18A18 18 0 0 1 0 18Z'),
    ],
  ],
  steps: [
    '階梯線',
    22,
    (c) => [
      ...twin(c.pen.line('M8 96V40H24V24', 2.4)),
      ...twin(c.pen.line('M16 82V48H32V32', 1.6)),
      ...c.pen.body(diamond(16, 16, 11)),
      ...c.pen.gem(diamond(16, 16, 5)),
    ],
  ],
  star: [
    '星芒',
    20,
    (c) => [
      ...c.pen.line('M96 8H54A46 46 0 0 1 8 54V96', 1.8),
      ...c.pen.body(spark(24, 24, 24, 0.12)),
      ...c.pen.gem(disc(24, 24, 3.6)),
      ...(c.rich > 0.4 ? twin(c.pen.body(spark(62, 20, 8))) : []),
    ],
  ],
  moon: [
    '新月與星',
    24,
    (c) => [
      ...c.pen.line('M92 7H58M7 92V58', 1.8),
      ...c.pen.body('M30 4A25 25 0 1 0 47 34A20 20 0 1 1 30 4Z', [6, 4, 48, 50]),
      ...c.pen.gem(spark(38, 18, 9)),
      ...(c.rich > 0.3
        ? twin([
            ...c.pen.body(spark(62, 16, 6)),
            ...c.pen.body(disc(76, 11, 1.8)),
            ...c.pen.body(disc(86, 15, 1.3)),
          ])
        : []),
    ],
  ],
  gear: [
    '齒輪',
    26,
    (c) => {
      const cog = (x: number, y: number, r: number, n: number): string => {
        let d = '';
        for (let i = 0; i < n; i++)
          for (const [k, t] of [
            [0.82, -0.32],
            [1, -0.18],
            [1, 0.18],
            [0.82, 0.32],
          ] as const) {
            const p = polar(x, y, r * k, (360 / n) * (i + t));
            d += `${d ? 'L' : 'M'}${num(p[0])} ${num(p[1])}`;
          }
        return `${d}Z`;
      };
      return [
        ...twin([...c.pen.body(cog(64, 14, 15, 10)), ...c.pen.sink(disc(64, 14, 6))]),
        ...c.pen.body(cog(24, 24, 28, 14), [2, 2, 50, 50]),
        ...c.pen.sink(disc(24, 24, 17)),
        ...c.pen.line('M24 8V40M8 24H40', 2.6),
        ...c.pen.gem(disc(24, 24, 6)),
      ];
    },
  ],
  web: [
    '蛛網',
    30,
    (c) => {
      const at = [2, 20, 38, 52, 70, 88];
      const threads = at.map((a) => {
        const p = polar(0, 0, a % 88 === 2 || a === 88 ? 98 : 84, a);
        return `M0 0L${num(p[0])} ${num(p[1])}`;
      });
      const rings = [20, 36, 52, 70].map((r) =>
        at
          .slice(1)
          .map((a, i) => {
            const [p, q] = [polar(0, 0, r, at[i]!), polar(0, 0, r, a)];
            const m = polar(0, 0, r * 0.84, (a + at[i]!) / 2);
            return `M${num(p[0])} ${num(p[1])}Q${num(m[0])} ${num(m[1])} ${num(q[0])} ${num(q[1])}`;
          })
          .join(''),
      );
      return [
        ...c.pen.line(threads.join('') + rings.join(''), 1),
        ...(c.rich > 0.4
          ? [
              ...c.pen.line('M54 20V50', 0.8),
              group(iconShapes('spider', c.pen.tones.metal), 54, 57, 0.17),
            ]
          : []),
      ];
    },
  ],
  thorn: [
    '荊棘玫瑰',
    29,
    (c) => [
      ...twin([
        ...c.pen.line('M10 20C28 2 50 26 68 10C78 2 88 8 96 4', 2.6),
        group(c.pen.body('M-3 0L0 -10L3 0Z'), 34, 11, 1, 16),
        group(c.pen.body('M-3 0L0 10L3 0Z'), 52, 19, 1, -8),
        group(c.pen.body('M-3 0L0 -10L3 0Z'), 76, 6, 1, 20),
        ...(c.rich > 0.3
          ? [
              group(c.pen.gem(leaf(17, 11)), 44, 17, 1, 52),
              group(c.pen.gem(leaf(14, 9)), 64, 13, 1, 64),
            ]
          : []),
      ]),
      ...bloom(c.pen, 17, 17, 17, 6, 'heart', 3),
    ],
  ],
  wing: [
    '羽翼',
    28,
    (c) => [
      ...twin(
        Array.from({ length: 6 }, (_, i) =>
          group(c.pen.body(leaf(72 - i * 9, 13), [0, -6, 60, 6]), 10, 10, 1, 4 + i * 7.6),
        ),
      ),
      ...c.pen.gem(disc(12, 12, 8)),
    ],
  ],
  crystal: [
    '水晶',
    24,
    (c) => {
      const shard = (len: number, w: number) => [
        ...c.pen.body(
          `M0 0L${num(-w)} ${num(-len * 0.72)}L0 ${num(-len)}L${num(w)} ${num(-len * 0.72)}Z`,
          [-w, -len, w, 0],
        ),
        ...c.pen.cut(
          `M0 0V${num(-len)}M${num(-w)} ${num(-len * 0.72)}L0 ${num(-len * 0.62)}L${num(w)} ${num(-len * 0.72)}`,
          1,
        ),
      ];
      return [
        group(shard(66, 8), 4, 4, 1, 102),
        group(shard(66, 8), 4, 4, 1, 168),
        group(shard(48, 8), 4, 4, 1, 118),
        group(shard(48, 8), 4, 4, 1, 152),
        group(shard(58, 11), 4, 4, 1, 135),
      ];
    },
  ],
  bracket: [
    '角鐵',
    17,
    (c) => [
      ...c.pen.body('M0 0H96V8L84 24H24V84L8 96H0Z', [0, 0, 90, 90]),
      ...c.pen.gem(disc(13, 13, 5)),
      ...twin(c.pen.gem(disc(72, 12, 4))),
    ],
  ],
  photo: [
    '相簿貼角',
    16,
    (c) => [...c.pen.body('M0 0H100L0 100Z', [0, 0, 60, 60]), ...c.pen.cut('M8 8H78L8 78Z', 1.6)],
  ],
  tape: [
    '膠帶',
    20,
    (c) => [
      group(
        [
          path('M-46 -13H46L43 -8L46 -3L43 3L46 8L43 13H-43L-46 8L-43 3L-46 -3L-43 -8Z', {
            fill: c.pen.tones.metal,
            opacity: 0.72,
          }),
          path('M-40 -6H40M-40 5H40', { stroke: '#ffffff', width: 1, opacity: 0.28 }),
        ],
        24,
        24,
        1,
        -45,
      ),
    ],
  ],
  badge: [
    '圓徽',
    11,
    (c) => [
      ...c.pen.body(disc(46, 46, 44), [4, 4, 90, 90]),
      ...c.pen.sink(disc(46, 46, 35)),
      group(iconShapes(c.icon, c.pen.tones.metal, c.pen.tones.panel), 46, 46, 0.5),
    ],
  ],
  plain: [
    '只有圖案',
    12,
    (c) => [group(iconShapes(c.icon, c.pen.tones.metal, c.pen.tones.ground), 50, 50, 0.9)],
  ],
  wreath: [
    '圖案與枝葉',
    26,
    (c) => [
      ...(c.rich > 0.05 ? twin(sprig(c.pen, 34, 11, 20 + 40 * c.rich, 2 + leaves(c, 5), 13)) : []),
      ...c.pen.body(disc(20, 20, 19), [2, 2, 38, 38]),
      ...c.pen.sink(disc(20, 20, 15.4)),
      group(iconShapes(c.icon, c.pen.tones.metal, c.pen.tones.panel), 20, 20, 0.215),
    ],
  ],
  atom: [
    '軌道',
    24,
    (c) => [
      ...[45, -20, 110].map((a) =>
        group(c.pen.line('M-26 0A26 9 0 1 0 26 0A26 9 0 1 0 -26 0Z', 1.4), 26, 26, 1, a),
      ),
      ...c.pen.gem(disc(26, 26, 9)),
      ...c.pen.body(spark(26, 26, 7, 0.24)),
      ...twin([
        ...c.pen.line('M52 14C66 8 78 12 94 24', 1.2),
        ...c.pen.body(disc(95, 25, 2.6)),
        ...c.pen.body(disc(70, 10, 1.8)),
      ]),
    ],
  ],
  cloud: [
    '祥雲',
    27,
    (c) =>
      twin([
        ...c.pen.line(
          `M4 10H34M${spiral(38, 22, 12, 1.4, -90, 1)}M46 10C54 4 64 6 66 14M${spiral(68, 22, 8, 1.3, -90, 1)}M72 13H96`,
          2.4,
        ),
      ]),
  ],
  bow: [
    '蝴蝶結',
    22,
    (c) => [
      group(
        [
          ...c.pen.body(
            'M-4 6C-14 24 -24 32 -34 46L-22 44L-18 54C-8 38 0 22 2 8ZM4 6C14 24 24 32 34 46L22 44L18 54C8 38 0 22 -2 8Z',
            [-30, 0, 30, 50],
          ),
          ...c.pen.body(
            'M0 0C-14 -24 -46 -26 -44 -4C-46 20 -14 18 0 0ZM0 0C14 -24 46 -26 44 -4C46 20 14 18 0 0Z',
            [-44, -24, 44, 20],
          ),
          ...c.pen.cut('M-6 -2C-16 -10 -26 -12 -34 -8M6 -2C16 -10 26 -12 34 -8', 1.6),
          ...c.pen.gem(disc(0, 0, 8)),
        ],
        32,
        32,
        0.82,
        -45,
      ),
    ],
  ],
} satisfies Record<string, readonly [string, number, Draw]>;

export type CornerId = keyof typeof RAW;
export const CORNER_IDS = Object.keys(RAW) as CornerId[];
export const cornerName = (id: CornerId): string => RAW[id][0];
export const cornerSize = (id: CornerId): number => RAW[id][1];
export const cornerShapes = (id: CornerId, c: CornerCtx): Shape[] => (RAW[id][2] as Draw)(c);
/** 會用到小圖示的 */
export const ICON_CORNERS: readonly CornerId[] = ['badge', 'plain', 'wreath'];
