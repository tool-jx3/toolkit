/**
 * 標題的樣式：墊在字後面的牌子、字兩旁與上下的線。大小跟著字走。
 * 有底牌的回傳 plate（牌面的顏色），外面照它選看得清楚的字色。
 */
import type { Shape } from '@/core/vector';
import { mix, num, path, polygon, type Random } from '@/core/vector/kit';
import { type IconId, iconShapes } from './icons';
import { diamond, disc, group, leaf, type Pen, spark, spiral } from './pen';

export interface HeadCtx {
  pen: Pen;
  /** 字的中心 */
  x: number;
  y: number;
  /** 字的寬高 */
  tw: number;
  th: number;
  /** 短邊的 1% */
  u: number;
  /** 最寬可以畫到多寬 */
  max: number;
  icon: IconId;
  rand: Random;
}
export interface HeadArt {
  items: Shape[];
  plate?: string;
}
type Draw = (c: HeadCtx) => HeadArt;
const n = num;
/** 左右對稱：畫右半，再鏡像一份 */
const both = (c: HeadCtx, items: readonly Shape[]): Shape[] => [
  group(items, c.x, c.y),
  group(items, c.x, c.y, 1, 0, { mirror: true }),
];
/** 群組裡用 px 畫花飾時，線的粗細跟著短邊 */
const scaled = (
  c: HeadCtx,
  items: readonly Shape[],
  x: number,
  y: number,
  size: number,
  rotate = 0,
  mirror = false,
): Shape => group(items, x, y, (size * c.u) / 100, rotate, { mirror });
/** 牌子：底色、兩道框線 */
const plate = (c: HeadCtx, d: string, inner?: string): HeadArt => {
  const { pen, u } = c;
  const { panel, metal } = pen.tones;
  const w = 0.5 * u;
  if (pen.finish === 'flat') {
    return {
      plate: metal,
      items: [
        path(d, { fill: metal }),
        ...(inner
          ? [path(inner, { stroke: panel, width: 0.22 * u, opacity: 0.8, join: 'round' })]
          : []),
      ],
    };
  }
  return {
    plate: panel,
    items: [
      ...(pen.finish === 'metal'
        ? [group([path(d, { fill: '#000000', opacity: 0.16 })], 0, 0.6 * u)]
        : []),
      path(d, { fill: panel }),
      ...(pen.finish === 'neon'
        ? pen.line(d, w)
        : [
            path(d, {
              stroke: pen.finish === 'metal' ? mix(metal, '#140a08', 0.62) : metal,
              width: w * 1.7,
              join: 'round',
            }),
            path(d, { stroke: metal, width: w, join: 'round' }),
          ]),
      ...(inner
        ? [path(inner, { stroke: metal, width: 0.22 * u, opacity: 0.8, join: 'round' })]
        : []),
    ],
  };
};
const half = (c: HeadCtx, pad: number): number => Math.min(c.max / 2, c.tw / 2 + pad * c.u);
const cutBox = (x0: number, y0: number, x1: number, y1: number, k: number): string =>
  polygon([
    [x0 + k, y0],
    [x1 - k, y0],
    [x1, y0 + k],
    [x1, y1 - k],
    [x1 - k, y1],
    [x0 + k, y1],
    [x0, y1 - k],
    [x0, y0 + k],
  ]);

const RAW = {
  none: ['只有字', () => ({ items: [] })],
  under: [
    '底線',
    (c) => {
      const w = half(c, 4);
      const y = c.y + c.th * 0.5 + 1.6 * c.u;
      return { items: c.pen.line(`M${n(c.x - w)} ${n(y)}H${n(c.x + w)}`, 0.4 * c.u) };
    },
  ],
  double: [
    '粗細底線',
    (c) => {
      const w = half(c, 4);
      const y = c.y + c.th * 0.5 + 1.4 * c.u;
      const m = c.pen.tones.metal;
      return {
        items: [
          path(`M${n(c.x - w)} ${n(y)}H${n(c.x + w)}`, { stroke: m, width: 0.8 * c.u }),
          path(`M${n(c.x - w)} ${n(y + 1.2 * c.u)}H${n(c.x + w)}`, {
            stroke: m,
            width: 0.24 * c.u,
          }),
        ],
      };
    },
  ],
  rules: [
    '上下兩條線',
    (c) => {
      const w = half(c, 5);
      const h = c.th * 0.5 + 1.6 * c.u;
      return {
        items: [-h, h].flatMap((y) => [
          path(`M${n(c.x - w)} ${n(c.y + y)}H${n(c.x + w)}`, {
            stroke: c.pen.tones.metal,
            width: 0.3 * c.u,
          }),
          ...[-w, w].map((x) =>
            path(diamond(c.x + x, c.y + y, 0.8 * c.u), { fill: c.pen.tones.metal }),
          ),
        ]),
      };
    },
  ],
  divider: [
    '分隔線與圖案',
    (c) => {
      const w = half(c, 8);
      const y = c.y + c.th * 0.5 + 2.8 * c.u;
      const m = c.pen.tones.metal;
      const s = 4.4;
      return {
        items: [
          path(
            `M${n(c.x - w)} ${n(y)}H${n(c.x - s * c.u * 0.7)}M${n(c.x + s * c.u * 0.7)} ${n(y)}H${n(c.x + w)}`,
            { stroke: m, width: 0.3 * c.u, cap: 'round' },
          ),
          scaled(c, iconShapes(c.icon, m), c.x, y, s),
          path(disc(c.x - w, y, 0.55 * c.u) + disc(c.x + w, y, 0.55 * c.u), { fill: m }),
        ],
      };
    },
  ],
  flourish: [
    '花體分隔線',
    (c) => {
      const y = c.th * 0.5 + 5.4 * c.u;
      const k = Math.min(0.62, (c.max / 2 / c.u - 2) / 46) * c.u;
      const curl = [
        ...c.pen.line(
          `M6 0C20 -9 30 9 46 0C56 -6 66 -4 66 ${n(3)}M${spiral(61, 3, 5, 0.9, 0)}`,
          1.6,
        ),
        ...[16, 30].map((x, i) => group(c.pen.gem(leaf(11, 5)), x, i ? 3 : -4, 1, i ? 34 : -34)),
      ];
      const set = [
        group(curl, 0, 0),
        group(curl, 0, 0, 1, 0, { mirror: true }),
        ...c.pen.gem(diamond(0, 0, 4, 5)),
      ];
      return { items: [group(set, c.x, c.y + y, k * 0.6)] };
    },
  ],
  flank: [
    '兩旁的線',
    (c) => {
      const from = c.tw / 2 + 2 * c.u;
      const to = Math.max(from + 4 * c.u, Math.min(c.max / 2, from + 22 * c.u));
      const m = c.pen.tones.metal;
      return {
        items: both(c, [
          path(`M${n(from + 2.4 * c.u)} 0H${n(to)}`, { stroke: m, width: 0.3 * c.u }),
          path(diamond(from + c.u, 0, 1.1 * c.u, 1.5 * c.u) + disc(to, 0, 0.5 * c.u), { fill: m }),
        ]),
      };
    },
  ],
  leaves: [
    '兩旁的枝葉',
    (c) => {
      const twig = [
        ...c.pen.line('M0 0C20 -4 44 -4 76 -22', 2),
        ...[14, 32, 50].flatMap((x, i) => [
          group(c.pen.gem(leaf(20, 9)), x, -2 - i * 2.4, 1, -44),
          group(c.pen.gem(leaf(20, 9)), x + 4, -1 - i * 2.4, 1, 26),
        ]),
        group(c.pen.gem(leaf(16, 7)), 74, -21, 1, -30),
      ];
      return { items: both(c, [group(twig, c.tw / 2 + 2 * c.u, 0.6 * c.u, (15 * c.u) / 100)]) };
    },
  ],
  stars: [
    '兩旁的星星',
    (c) => {
      const at = c.tw / 2 + 4 * c.u;
      const m = c.pen.tones.metal;
      return {
        items: both(c, [
          path(
            spark(at, 0, 2.4 * c.u) +
              spark(at + 3.4 * c.u, -1.4 * c.u, 1.2 * c.u) +
              spark(at + 4 * c.u, 1.6 * c.u, 0.8 * c.u),
            { fill: m },
          ),
        ]),
      };
    },
  ],
  brackets: [
    '括號',
    (c) => {
      const w = half(c, 5);
      const h = c.th * 0.5 + 1.8 * c.u;
      const k = 3 * c.u;
      return {
        items: both(c, c.pen.line(`M${n(w - k)} ${n(-h)}H${n(w)}V${n(h)}H${n(w - k)}`, 0.5 * c.u)),
      };
    },
  ],
  ribbon: [
    '緞帶',
    (c) => {
      const w = Math.min(c.max / 2 - 5 * c.u, c.tw / 2 + 4 * c.u);
      const h = c.th * 0.5 + 1.8 * c.u;
      const { pen, u } = c;
      const base =
        pen.finish === 'flat' || pen.finish === 'metal' ? pen.tones.metal : pen.tones.panel;
      const dark = mix(base, '#000000', 0.3);
      const tail = path(
        polygon([
          [w - 3 * u, -h + 1.6 * u],
          [w + 5.5 * u, -h + 1.6 * u],
          [w + 3.4 * u, 1.6 * u],
          [w + 5.5 * u, h + 1.6 * u],
          [w - 3 * u, h + 1.6 * u],
        ]),
        {
          fill: mix(base, '#000000', 0.16),
          ...(pen.finish === 'line' || pen.finish === 'neon'
            ? { stroke: pen.tones.metal, width: 0.3 * u }
            : {}),
        },
      );
      const fold = path(
        polygon([
          [w - 3 * u, h],
          [w, h],
          [w - 3 * u, h + 1.6 * u],
        ]),
        { fill: dark },
      );
      const body = cutBox(c.x - w, c.y - h, c.x + w, c.y + h, 0);
      return {
        plate: base,
        items: [
          ...both(c, [tail, fold]),
          path(body, {
            fill: base,
            ...(pen.finish === 'line' || pen.finish === 'neon'
              ? { stroke: pen.tones.metal, width: 0.4 * u }
              : {}),
          }),
          path(
            `M${n(c.x - w)} ${n(c.y - h + 0.8 * u)}H${n(c.x + w)}M${n(c.x - w)} ${n(c.y + h - 0.8 * u)}H${n(c.x + w)}`,
            {
              stroke:
                pen.finish === 'line' || pen.finish === 'neon'
                  ? pen.tones.metal
                  : mix(base, '#ffffff', 0.6),
              width: 0.2 * u,
            },
          ),
        ],
      };
    },
  ],
  plaque: [
    '切角牌',
    (c) => {
      const w = half(c, 5);
      const h = c.th * 0.5 + 2 * c.u;
      const k = 2 * c.u;
      const g = 0.9 * c.u;
      return plate(
        c,
        cutBox(c.x - w, c.y - h, c.x + w, c.y + h, k),
        cutBox(c.x - w + g, c.y - h + g, c.x + w - g, c.y + h - g, k * 0.8),
      );
    },
  ],
  concave: [
    '內凹牌',
    (c) => {
      const w = half(c, 6);
      const h = c.th * 0.5 + 2 * c.u;
      const shape = (g: number) => {
        const [a, b, k] = [w - g, h - g, 1.8 * c.u];
        return `M${n(c.x - a + k)} ${n(c.y - b)}H${n(c.x + a - k)}A${n(k)} ${n(k)} 0 0 0 ${n(c.x + a)} ${n(c.y - b + k)}V${n(c.y + b - k)}A${n(k)} ${n(k)} 0 0 0 ${n(c.x + a - k)} ${n(c.y + b)}H${n(c.x - a + k)}A${n(k)} ${n(k)} 0 0 0 ${n(c.x - a)} ${n(c.y + b - k)}V${n(c.y - b + k)}A${n(k)} ${n(k)} 0 0 0 ${n(c.x - a + k)} ${n(c.y - b)}Z`;
      };
      return plate(c, shape(0), shape(0.8 * c.u));
    },
  ],
  arrow: [
    '尖頭牌',
    (c) => {
      const w = half(c, 7);
      const h = c.th * 0.5 + 1.8 * c.u;
      const s = (g: number) =>
        polygon([
          [c.x - w + 4 * c.u, c.y - h + g],
          [c.x + w - 4 * c.u, c.y - h + g],
          [c.x + w - g * 1.4, c.y],
          [c.x + w - 4 * c.u, c.y + h - g],
          [c.x - w + 4 * c.u, c.y + h - g],
          [c.x - w + g * 1.4, c.y],
        ]);
      return plate(c, s(0), s(0.8 * c.u));
    },
  ],
  pill: [
    '圓角牌',
    (c) => {
      const w = half(c, 5);
      const h = c.th * 0.5 + 1.6 * c.u;
      const s = (g: number) => {
        const [a, r] = [w - g, h - g];
        return `M${n(c.x - a + r)} ${n(c.y - r)}H${n(c.x + a - r)}A${n(r)} ${n(r)} 0 0 1 ${n(c.x + a - r)} ${n(c.y + r)}H${n(c.x - a + r)}A${n(r)} ${n(r)} 0 0 1 ${n(c.x - a + r)} ${n(c.y - r)}Z`;
      };
      return plate(c, s(0), s(0.7 * c.u));
    },
  ],
  cartouche: [
    '渦卷牌',
    (c) => {
      const w = half(c, 4);
      const h = c.th * 0.5 + 1.8 * c.u;
      const base = plate(c, cutBox(c.x - w, c.y - h, c.x + w, c.y + h, 0.6 * c.u));
      const curl = c.pen.line(
        `M${spiral(20, -22, 16, 1.2, 180)}M4 -22C2 -6 2 6 4 22M${spiral(20, 22, 16, 1.2, 180, -1)}`,
        5,
      );
      const k = (h * 1.05) / 40;
      return {
        ...base,
        items: [
          ...base.items,
          ...both(c, [group([...curl, ...c.pen.gem(diamond(2, 0, 6, 9))], w - 1.2 * c.u, 0, k)]),
        ],
      };
    },
  ],
  tag: [
    '吊牌',
    (c) => {
      const w = half(c, 6);
      const h = c.th * 0.5 + 1.8 * c.u;
      const k = 3 * c.u;
      const base = plate(
        c,
        polygon([
          [c.x - w + k, c.y - h],
          [c.x + w, c.y - h],
          [c.x + w, c.y + h],
          [c.x - w + k, c.y + h],
          [c.x - w, c.y + h - k],
          [c.x - w, c.y - h + k],
        ]),
      );
      return {
        ...base,
        items: [
          ...base.items,
          path(disc(c.x - w + 2.4 * c.u, c.y, 1 * c.u), {
            fill: c.pen.tones.ground,
            stroke: c.pen.tones.metal,
            width: 0.3 * c.u,
          }),
          path(
            `M${n(c.x - w + 2.4 * c.u)} ${n(c.y)}C${n(c.x - w - 2 * c.u)} ${n(c.y - 4 * c.u)} ${n(c.x - w - 4 * c.u)} ${n(c.y + 1 * c.u)} ${n(c.x - w - 6 * c.u)} ${n(c.y - 3 * c.u)}`,
            { stroke: c.pen.tones.second, width: 0.36 * c.u, cap: 'round' },
          ),
        ],
      };
    },
  ],
  box: [
    '實心方塊',
    (c) => {
      const w = half(c, 3);
      const h = c.th * 0.5 + 1.4 * c.u;
      const m = c.pen.tones.metal;
      return {
        plate: m,
        items: [path(cutBox(c.x - w, c.y - h, c.x + w, c.y + h, 0), { fill: m })],
      };
    },
  ],
  band: [
    '整條橫幅',
    (c) => {
      const w = c.max / 2;
      const h = c.th * 0.5 + 1.6 * c.u;
      const m = c.pen.finish === 'flat' ? c.pen.tones.metal : c.pen.tones.panel;
      return {
        plate: m,
        items: [
          path(cutBox(c.x - w, c.y - h, c.x + w, c.y + h, 0), { fill: m }),
          path(
            `M${n(c.x - w)} ${n(c.y - h)}H${n(c.x + w)}M${n(c.x - w)} ${n(c.y + h)}H${n(c.x + w)}`,
            { stroke: c.pen.tones.metal, width: 0.36 * c.u },
          ),
        ],
      };
    },
  ],
  slant: [
    '斜切方塊',
    (c) => {
      const w = half(c, 6);
      const h = c.th * 0.5 + 1.4 * c.u;
      const k = 2.4 * c.u;
      const m = c.pen.tones.metal;
      const p = (x: number) =>
        polygon([
          [c.x - w + k + x, c.y - h],
          [c.x + w + x, c.y - h],
          [c.x + w - k + x, c.y + h],
          [c.x - w + x, c.y + h],
        ]);
      return {
        plate: m,
        items: [
          path(p(1.2 * c.u), { fill: c.pen.tones.second, opacity: 0.8 }),
          path(p(0), { fill: m }),
        ],
      };
    },
  ],
  strip: [
    '膠帶',
    (c) => {
      const w = half(c, 6);
      const h = c.th * 0.5 + 1.2 * c.u;
      const m = mix(c.pen.tones.metal, c.pen.tones.panel, 0.42);
      const teeth = 6;
      const right = Array.from(
        { length: teeth * 2 + 1 },
        (_, i) => [c.x + w - (i % 2 ? 1 * c.u : 0), c.y - h + (h * i) / teeth] as const,
      );
      const left = Array.from(
        { length: teeth * 2 + 1 },
        (_, i) => [c.x - w + (i % 2 ? 1 * c.u : 0), c.y + h - (h * i) / teeth] as const,
      );
      return { plate: m, items: [path(polygon([...right, ...left]), { fill: m, opacity: 0.92 })] };
    },
  ],
  brush: [
    '筆刷',
    (c) => {
      const w = half(c, 5);
      const h = c.th * 0.5 + 1 * c.u;
      const m = c.pen.tones.metal;
      const strokes = Array.from({ length: 9 }, (_, i) => {
        const y = c.y - h + ((i + 0.5) * 2 * h) / 9;
        const [a, b] = [c.x - w + c.rand.range(0, 4) * c.u, c.x + w - c.rand.range(0, 6) * c.u];
        return `M${n(a)} ${n(y + c.rand.signed() * 0.3 * c.u)}Q${n(c.x)} ${n(y + c.rand.signed() * 0.8 * c.u)} ${n(b)} ${n(y + c.rand.signed() * 0.4 * c.u)}`;
      }).join('');
      return {
        plate: m,
        items: [path(strokes, { stroke: m, width: (2.6 * h) / 9, cap: 'round' })],
      };
    },
  ],
  marker: [
    '螢光筆',
    (c) => {
      const w = half(c, 1.5);
      const m = mix(c.pen.tones.metal, c.pen.tones.ground, 0.45);
      const y = c.y + c.th * 0.28;
      return {
        items: [
          path(`M${n(c.x - w)} ${n(y)}L${n(c.x + w)} ${n(y - 0.4 * c.u)}`, {
            stroke: m,
            width: c.th * 0.42,
            opacity: 0.8,
          }),
        ],
      };
    },
  ],
  seal: [
    '上方的圓徽',
    (c) => {
      const y = c.y - c.th * 0.5 - 4.2 * c.u;
      const w = half(c, 4);
      const m = c.pen.tones.metal;
      return {
        items: [
          path(
            `M${n(c.x - w)} ${n(y)}H${n(c.x - 4.6 * c.u)}M${n(c.x + 4.6 * c.u)} ${n(y)}H${n(c.x + w)}`,
            { stroke: m, width: 0.3 * c.u },
          ),
          scaled(
            c,
            [
              ...c.pen.body(disc(0, 0, 48), [-48, -48, 48, 48]),
              path(disc(0, 0, 38), { fill: c.pen.tones.panel }),
              group(iconShapes(c.icon, m), 0, 0, 0.62),
            ],
            c.x,
            y,
            7.2,
          ),
        ],
      };
    },
  ],
} satisfies Record<string, readonly [string, Draw]>;

export type HeadId = keyof typeof RAW;
export const HEAD_IDS = Object.keys(RAW) as HeadId[];
export const headName = (id: HeadId): string => RAW[id][0];
export const headShapes = (id: HeadId, c: HeadCtx): HeadArt => (RAW[id][1] as Draw)(c);
/** 標題上下要多留的空間（短邊的 %）：[上, 下] */
const ROOM: Partial<Record<HeadId, readonly [number, number]>> = {
  none: [0, 0],
  under: [0, 2],
  double: [0, 3],
  rules: [2, 2],
  divider: [0, 5.4],
  flourish: [0, 8],
  seal: [8, 0],
  flank: [0, 0],
  leaves: [0.5, 0.5],
  stars: [0, 0],
  marker: [0, 0],
  ribbon: [2, 3.6],
};
export const headRoom = (id: HeadId): readonly [number, number] => ROOM[id] ?? [2.2, 2.2];
