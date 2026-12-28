/**
 * 外框：沿著四邊排的花紋。每一種只畫「一格」（高 100、寬自己定），四邊各排整數格，左右、上下對稱。
 * 加一種：在 RAW 加一行 `[名字, 帶寬, 畫法]`；帶寬以卡片短邊的 1% 為單位。
 */
import type { Shape } from '@/core/vector';
import { linear, mix, num, type Pt, path, polygon, type Random, smooth } from '@/core/vector/kit';
import {
  box,
  boxHole,
  diamond,
  disc,
  group,
  hole,
  leaf,
  type Pen,
  petal,
  polar,
  spark,
  spiral,
} from './pen';

export interface FrameCtx {
  w: number;
  h: number;
  /** 短邊的 1% */
  u: number;
  /** 花紋帶的寬度 */
  b: number;
  /** 離卡片邊緣多遠 */
  m: number;
  pen: Pen;
  rand: Random;
  /** 細緻度：越大格子越小 */
  fine: number;
}
type Corner = 'square' | 'round' | 'cut' | 'notch' | 'step';

/** 離邊 at 的一圈；角落可以是直角、圓角、切角、內凹、階梯 */
export function outline(
  c: Pick<FrameCtx, 'w' | 'h'>,
  at: number,
  corner: Corner = 'square',
  r = 0,
): string {
  const [x0, y0, x1, y1] = [at, at, c.w - at, c.h - at];
  if (corner === 'square' || r <= 0) return box(x0, y0, x1 - x0, y1 - y0);
  const arc = (x: number, y: number, sweep: 0 | 1) =>
    `A${num(r)} ${num(r)} 0 0 ${sweep} ${num(x)} ${num(y)}`;
  const ways: Record<Exclude<Corner, 'square'>, (from: Pt, mid: Pt, to: Pt) => string> = {
    round: (_, __, to) => arc(to[0], to[1], 1),
    notch: (_, __, to) => arc(to[0], to[1], 0),
    cut: (_, __, to) => `L${num(to[0])} ${num(to[1])}`,
    step: (from, mid, to) => {
      const inner: Pt = [from[0] + to[0] - mid[0], from[1] + to[1] - mid[1]];
      const half = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const [p, q, s] = [half(from, inner), half(from, to), half(to, inner)];
      return [p, q, s, to].map(([x, y]) => `L${num(x)} ${num(y)}`).join('');
    },
  };
  const go = ways[corner];
  return (
    `M${num(x0 + r)} ${num(y0)}H${num(x1 - r)}${go([x1 - r, y0], [x1, y0], [x1, y0 + r])}` +
    `V${num(y1 - r)}${go([x1, y1 - r], [x1, y1], [x1 - r, y1])}` +
    `H${num(x0 + r)}${go([x0 + r, y1], [x0, y1], [x0, y1 - r])}` +
    `V${num(y0 + r)}${go([x0, y0 + r], [x0, y0], [x0 + r, y0])}Z`
  );
}
/** 兩圈之間填滿 */
const ring = (c: FrameCtx, a: number, b: number, fill: string, opacity = 1): Shape =>
  path(box(a, a, c.w - 2 * a, c.h - 2 * a) + boxHole(b, b, c.w - 2 * b, c.h - 2 * b), {
    fill,
    opacity,
  });
/** 四邊各自的座標：x 沿著邊、y 往卡片裡面 */
function sides(c: FrameCtx, at: number, draw: (length: number, side: number) => Shape[]): Shape[] {
  const W = c.w - 2 * at;
  const H = c.h - 2 * at;
  return [
    group(draw(W, 0), at, at),
    group(draw(H, 1), c.w - at, at, 1, 90),
    group(draw(W, 2), c.w - at, c.h - at, 1, 180),
    group(draw(H, 3), at, c.h - at, 1, 270),
  ];
}
interface Run {
  /** 花紋帶從哪裡開始、多寬 */
  at?: number;
  band?: number;
  /** 一格的寬（高是 100） */
  wide: number;
  /** 四個角各空多長（px） */
  corner?: number;
  unit: (i: number, n: number) => Shape[];
  /** 右半邊左右相反（預設會） */
  mirror?: boolean;
}
function run(c: FrameCtx, r: Run): Shape[] {
  const band = r.band ?? c.b;
  const at = r.at ?? c.m;
  const corner = r.corner ?? band;
  return sides(c, at, (length) => {
    const room = length - 2 * corner;
    const n = Math.max(2, 2 * Math.round(room / (((band * r.wide) / 100) * (1 / c.fine)) / 2));
    const step = room / n;
    const k = step / r.wide;
    return Array.from({ length: n }, (_, i) => {
      const flip = r.mirror !== false && i >= n / 2;
      const items = r.unit(flip ? n - 1 - i : i, n);
      return group(items, corner + step * (flip ? i + 1 : i), 0, k, 0, {
        mirror: flip,
        stretch: band / 100 / k,
      });
    });
  });
}
/** 四個角各放一塊（100 的框，左上角的樣子） */
const corners = (c: FrameCtx, items: readonly Shape[], at = c.m, size = c.b): Shape[] => [
  group(items, at, at, size / 100),
  group(items, c.w - at, at, size / 100, 90),
  group(items, c.w - at, c.h - at, size / 100, 180),
  group(items, at, c.h - at, size / 100, 270),
];
/** 直接畫在卡片上的線 */
const rule = (c: FrameCtx, at: number, width: number, corner: Corner = 'square', r = 0): Shape[] =>
  c.pen.line(outline(c, at, corner, r), width * c.u);
/** 上下兩條邊線夾著的帶子 */
const banded = (c: FrameCtx, fill: string, inner: Shape[], width = 0.32): Shape[] => [
  ring(c, c.m, c.m + c.b, fill),
  ...inner,
  ...rule(c, c.m, width),
  ...rule(c, c.m + c.b, width),
];
/** 種子決定的彎彎曲曲：從邊往裡面長的裂痕、樹根 */
function creep(c: FrameCtx, n: number, reach: number, jag: number): string[] {
  const { rand: q } = c;
  const thick: string[] = [];
  const grow = (x: number, y: number, a: number, len: number, depth: number, out: string[]) => {
    const pts: Pt[] = [[x, y]];
    let t = a;
    const steps = q.int(4, 7);
    for (let i = 0; i < steps; i++) {
      t += q.signed() * jag;
      const p = polar(pts.at(-1)![0], pts.at(-1)![1], (len / steps) * q.range(0.6, 1.4), t);
      pts.push(p);
      if (depth < 2 && q.next() < 0.45)
        grow(p[0], p[1], t + q.signed() * 70, len * q.range(0.3, 0.55), depth + 1, out);
    }
    const w = (c.u * (depth ? 0.24 : 0.52) * reach) / 12;
    const left: Pt[] = [];
    const right: Pt[] = [];
    pts.forEach((p, i) => {
      const o = pts[i + 1] ?? pts[i - 1]!;
      const s = Math.atan2(o[1] - p[1], o[0] - p[0]) + (pts[i + 1] ? 0 : Math.PI) + Math.PI / 2;
      const k = w * (1 - i / pts.length);
      left.push([p[0] + Math.cos(s) * k, p[1] + Math.sin(s) * k]);
      right.push([p[0] - Math.cos(s) * k, p[1] - Math.sin(s) * k]);
    });
    out.push(polygon([...left, ...right.reverse()]));
  };
  const around = 2 * (c.w + c.h);
  for (let i = 0; i < n; i++) {
    const s = ((i + q.next()) / n) * around;
    const [x, y, a] =
      s < c.w
        ? [s, 0, 90]
        : s < c.w + c.h
          ? [c.w, s - c.w, 180]
          : s < 2 * c.w + c.h
            ? [s - c.w - c.h, c.h, 270]
            : [0, s - 2 * c.w - c.h, 0];
    /* 靠近角落的長一點 */
    const edge = Math.min(
      Math.hypot(x, y),
      Math.hypot(c.w - x, y),
      Math.hypot(x, c.h - y),
      Math.hypot(c.w - x, c.h - y),
    );
    const far = 1.5 - Math.min(1, edge / (c.u * 42)) * 0.8;
    grow(x, y, a + q.signed() * 26, c.u * reach * far * q.range(0.6, 1.15), 0, thick);
  }
  return thick;
}
/** 邊緣不整齊的一圈：由外面往裡面吃 */
function ragged(c: FrameCtx, depth: number, step: number): string {
  const { rand: q } = c;
  const pts: Pt[] = [];
  const side = (n: number, at: (t: number, d: number) => Pt) => {
    for (let i = 0; i < n; i++) pts.push(at((i + 0.5) / n, q.range(0.25, 1) * depth));
  };
  const nx = Math.round(c.w / step);
  const ny = Math.round(c.h / step);
  side(nx, (t, d) => [t * c.w, d]);
  side(ny, (t, d) => [c.w - d, t * c.h]);
  side(nx, (t, d) => [(1 - t) * c.w, c.h - d]);
  side(ny, (t, d) => [d, (1 - t) * c.h]);
  return box(0, 0, c.w, c.h) + smooth([...pts].reverse(), true);
}

type Draw = (c: FrameCtx) => Shape[];
const bead = (pen: Pen, r = 36): Shape[] => pen.body(disc(50, 50, r), [20, 10, 80, 95]);

const RAW = {
  none: ['沒有', 0, () => []],
  thin: ['細線', 1.4, (c) => rule(c, c.m + c.b / 2, 0.34)],
  double: ['雙線', 2.6, (c) => [...rule(c, c.m, 0.5), ...rule(c, c.m + c.b, 0.2)]],
  triple: [
    '三重線',
    4.2,
    (c) => [...rule(c, c.m, 0.2), ...rule(c, c.m + c.b * 0.45, 0.62), ...rule(c, c.m + c.b, 0.2)],
  ],
  roundLine: [
    '圓角雙線',
    3,
    (c) => [...rule(c, c.m, 0.46, 'round', 7 * c.u), ...rule(c, c.m + c.b, 0.2, 'round', 5 * c.u)],
  ],
  cut: [
    '切角',
    3.4,
    (c) => [
      ...rule(c, c.m, 0.5, 'cut', 9 * c.u),
      ...rule(c, c.m + c.b, 0.2, 'cut', 8 * c.u),
      ...corners(c, c.pen.gem(diamond(46, 46, 26)), c.m, 5 * c.u),
    ],
  ],
  notch: [
    '內凹角',
    3.4,
    (c) => [
      ...rule(c, c.m, 0.5, 'notch', 8 * c.u),
      ...rule(c, c.m + c.b, 0.2, 'notch', 8 * c.u),
      ...corners(c, c.pen.gem(disc(38, 38, 22)), c.m, 5 * c.u),
    ],
  ],
  step: [
    '階梯角',
    4,
    (c) => [
      ...rule(c, c.m, 0.44, 'step', 9 * c.u),
      ...rule(c, c.m + c.b * 0.5, 0.2, 'step', 9 * c.u),
      ...rule(c, c.m + c.b, 0.3, 'step', 9 * c.u),
    ],
  ],
  deco: [
    '裝飾藝術',
    7,
    (c) => [
      ring(c, c.m, c.m + c.b, c.pen.tones.panel),
      ...run(c, {
        wide: 150,
        unit: () => [
          ...c.pen.body('M0 100L75 14L150 100Z', [0, 10, 0, 100]),
          ...c.pen.cut('M24 100L75 42L126 100M50 100L75 70L100 100M75 14V100', 3),
          ...c.pen.line('M0 12L0 74', 3),
        ],
      }),
      ...corners(c, [
        ...c.pen.body('M100 100L100 8A92 92 0 0 0 8 100Z'),
        ...c.pen.cut(
          'M100 100L68 14M100 100L36 34M100 100L14 68M100 40A60 60 0 0 0 40 100M100 70A30 30 0 0 0 70 100',
          3,
        ),
      ]),
      ...rule(c, c.m, 0.42),
      ...rule(c, c.m + c.b, 0.42),
    ],
  ],
  fan: [
    '扇貝',
    6,
    (c) =>
      banded(c, c.pen.tones.panel, [
        ...run(c, {
          wide: 120,
          unit: () => [
            ...c.pen.body('M4 100A56 78 0 0 1 116 100Z', [0, 20, 40, 110]),
            ...c.pen.cut('M60 100V24M60 100L26 40M60 100L94 40M60 100L10 68M60 100L110 68', 3),
          ],
        }),
        ...corners(c, [
          ...c.pen.body('M100 100L100 12A88 88 0 0 0 12 100Z'),
          ...c.pen.cut('M100 100L66 20M100 100L38 38M100 100L20 66', 3),
        ]),
      ]),
  ],
  pearl: [
    '珠鏈',
    3.2,
    (c) => [
      ring(c, c.m, c.m + c.b, c.pen.tones.panel),
      ...run(c, { wide: 100, unit: () => bead(c.pen, 34) }),
      ...corners(c, bead(c.pen, 46)),
      ...rule(c, c.m + c.b + 0.9 * c.u, 0.2),
    ],
  ],
  reel: [
    '珠與棗',
    3.6,
    (c) => [
      ring(c, c.m, c.m + c.b, c.pen.tones.panel),
      ...run(c, {
        wide: 220,
        unit: () => [
          ...c.pen.body('M14 50C40 8 100 8 126 50C100 92 40 92 14 50Z', [40, 10, 90, 95]),
          ...c.pen.body(disc(150, 50, 16)),
          ...c.pen.body(disc(192, 50, 16)),
        ],
      }),
      ...corners(c, bead(c.pen, 42)),
      ...rule(c, c.m - 0.4 * c.u, 0.24),
      ...rule(c, c.m + c.b + 0.4 * c.u, 0.24),
    ],
  ],
  rope: [
    '繩索',
    3.4,
    (c) => [
      ring(c, c.m + c.b * 0.14, c.m + c.b * 0.86, c.pen.tones.panel),
      ...run(c, {
        wide: 66,
        corner: c.b * 0.8,
        unit: () =>
          c.pen.body(
            'M-14 84C2 96 26 92 40 62C52 36 62 12 84 16C96 18 96 34 84 40C66 46 60 70 48 84C34 102 4 104 -14 84Z',
            [0, 0, 60, 100],
          ),
      }),
      ...corners(c, [...c.pen.body(disc(52, 52, 40)), ...c.pen.cut(spiral(52, 52, 28, 1.6, 0), 5)]),
    ],
  ],
  chain: [
    '鎖鏈',
    4,
    (c) => [
      ...run(c, {
        wide: 190,
        corner: c.b * 0.9,
        unit: () => [
          ...c.pen.body(
            `M34 18H92A32 32 0 0 1 92 82H34A32 32 0 0 1 34 18Z${'M38 36A14 14 0 0 0 38 64H88A14 14 0 0 0 88 36Z'}`,
            [20, 10, 60, 90],
          ),
          ...c.pen.body(
            'M112 40H178A10 10 0 0 1 178 60H112A10 10 0 0 1 112 40Z',
            [110, 36, 120, 62],
          ),
        ],
      }),
      ...corners(c, c.pen.body(disc(50, 50, 42) + hole(50, 50, 20))),
    ],
  ],
  greek: [
    '回紋',
    5,
    (c) =>
      banded(c, c.pen.tones.panel, [
        ...run(c, {
          wide: 116,
          mirror: true,
          unit: () => c.pen.line('M0 82H96V22H36V60H68', 9),
        }),
        ...corners(c, c.pen.line('M84 84H18V18H84V60H50V50', 9)),
      ]),
  ],
  thunder: [
    '雷紋',
    5.4,
    (c) =>
      banded(c, c.pen.tones.panel, [
        ...run(c, {
          wide: 200,
          unit: () => c.pen.line('M10 84H88V16H22V62H64V40H44M112 16H190V84H124V38H166V60H146', 7),
        }),
        ...corners(c, c.pen.line('M88 88H14V14H88V66H38V38H64', 7)),
      ]),
  ],
  scroll: [
    '卷草',
    7.6,
    (c) =>
      banded(c, c.pen.tones.panel, [
        ...run(c, {
          wide: 190,
          unit: () => [
            ...c.pen.line('M0 92C40 92 56 78 70 60C92 30 128 20 190 92', 7),
            ...c.pen.line(`M${spiral(64, 46, 30, 1.25, 60, -1)}`, 7),
            ...c.pen.line(`M${spiral(134, 52, 25, 1.2, 130, 1)}`, 6),
            ...[
              group(c.pen.body(leaf(50, 28)), 92, 40, 1, -62),
              group(c.pen.body(leaf(40, 24)), 28, 88, 1, -78),
              group(c.pen.body(leaf(38, 22)), 168, 74, 1, -108),
            ],
            ...c.pen.body(disc(64, 46, 7)),
            ...c.pen.body(disc(134, 52, 6)),
          ],
        }),
        ...corners(c, [
          ...Array.from({ length: 6 }, (_, i) =>
            group(c.pen.body(petal(44, 26, 'point')), 50, 50, 1, i * 60),
          ),
          ...c.pen.gem(disc(50, 50, 12)),
        ]),
      ]),
  ],
  vine: [
    '藤蔓',
    6,
    (c) => [
      ...run(c, {
        wide: 220,
        unit: () => [
          ...c.pen.line('M0 50C36 6 74 6 110 50C146 94 184 94 220 50', 5),
          group(c.pen.body(leaf(52, 30)), 52, 20, 1, 58),
          group(c.pen.body(leaf(44, 26)), 88, 28, 1, -48),
          group(c.pen.body(leaf(52, 30)), 162, 80, 1, -122),
          group(c.pen.body(leaf(44, 26)), 200, 72, 1, 48),
          ...c.pen.gem(disc(26, 60, 8)),
          ...c.pen.gem(disc(138, 38, 8)),
        ],
      }),
      ...corners(c, [
        ...Array.from({ length: 5 }, (_, i) => group(c.pen.body(petal(46, 36)), 50, 50, 1, i * 72)),
        ...c.pen.gem(disc(50, 50, 12)),
      ]),
    ],
  ],
  laurel: [
    '月桂',
    5,
    (c) => [
      ...run(c, {
        wide: 80,
        unit: () => [
          ...c.pen.line('M0 50H80', 3.4),
          group(c.pen.body(leaf(64, 26)), 12, 48, 1, -34),
          group(c.pen.body(leaf(64, 26)), 12, 52, 1, 34),
        ],
      }),
      ...corners(c, [...c.pen.body(disc(50, 50, 40)), ...c.pen.gem(disc(50, 50, 18))]),
    ],
  ],
  lace: [
    '蕾絲',
    8,
    (c) => [
      ring(c, 0, c.m + c.b * 0.34, c.pen.tones.metal, 0.9),
      ...run(c, {
        wide: 100,
        corner: c.b * 0.5,
        unit: () => [
          path(
            `M0 20H100V44A50 50 0 0 1 0 44Z${hole(50, 58, 13)}${hole(24, 44, 6)}${hole(76, 44, 6)}${hole(50, 34, 5)}`,
            { fill: c.pen.tones.metal, opacity: 0.94 },
          ),
          path(`M0 44A50 50 0 0 0 100 44`, { stroke: c.pen.tones.second, width: 3 }),
          path(disc(50, 97, 5) + disc(14, 82, 5) + disc(86, 82, 5), { fill: c.pen.tones.metal }),
        ],
      }),
      ...rule(c, c.m * 0.6, 0.26),
    ],
  ],
  zigzag: [
    '鋸齒',
    4.6,
    (c) =>
      banded(c, c.pen.tones.panel, [
        ...run(c, {
          wide: 80,
          corner: 0,
          unit: () => c.pen.body('M0 100L40 14L80 100Z', [0, 10, 0, 100]),
        }),
      ]),
  ],
  lozenge: [
    '菱格',
    5,
    (c) =>
      banded(c, c.pen.tones.panel, [
        ...run(c, {
          wide: 130,
          unit: () => [
            ...c.pen.body(diamond(65, 50, 50, 36), [10, 10, 100, 90]),
            ...c.pen.gem(diamond(65, 50, 22, 16)),
            ...c.pen.body(disc(0, 50, 8)),
          ],
        }),
        ...corners(c, [...c.pen.body(box(14, 14, 72, 72)), ...c.pen.gem(diamond(50, 50, 24))]),
      ]),
  ],
  rail: [
    '鐵軌',
    4.6,
    (c) => [
      ring(c, c.m, c.m + c.b, c.pen.tones.panel),
      ...run(c, {
        wide: 56,
        corner: c.b * 0.6,
        unit: () => c.pen.body(box(18, 4, 20, 92), [0, 0, 60, 100]),
      }),
      ...rule(c, c.m + c.b * 0.24, 0.5),
      ...rule(c, c.m + c.b * 0.76, 0.5),
    ],
  ],
  scale: [
    '刻度',
    4.4,
    (c) => [
      ...run(c, {
        wide: 40,
        unit: (i) =>
          c.pen.line(`M20 0V${i % 5 === 0 ? 84 : i % 5 === 2 ? 34 : 44}`, i % 5 === 0 ? 7 : 4),
      }),
      ...rule(c, c.m, 0.44),
      ...corners(c, c.pen.gem(diamond(48, 48, 30))),
    ],
  ],
  cog: [
    '齒輪',
    6.4,
    (c) => [
      ring(c, c.m, c.m + c.b * 0.55, c.pen.tones.panel),
      ...run(c, {
        wide: 84,
        corner: c.b * 0.55,
        unit: () => [
          ...c.pen.body('M0 30H16L24 84H60L68 30H84V56H70V56H0Z', [0, 20, 10, 90]),
          ...c.pen.cut(disc(42, 46, 8), 4),
        ],
      }),
      ...rule(c, c.m, 0.5),
      ...rule(c, c.m + c.b * 0.3, 0.3),
    ],
  ],
  film: [
    '底片',
    6,
    (c) => [
      ring(c, 0, c.m + c.b, c.pen.tones.panel),
      ...run(c, {
        wide: 92,
        corner: c.b * 0.5,
        unit: () => [
          path('M20 26H72Q78 26 78 32V68Q78 74 72 74H20Q14 74 14 68V32Q14 26 20 26Z', {
            fill: c.pen.tones.metal,
          }),
        ],
      }),
      ...rule(c, c.m + c.b, 0.3),
    ],
  ],
  stitch: [
    '縫線',
    4,
    (c) => [
      ring(c, 0, c.m + c.b, c.pen.tones.panel),
      ...run(c, {
        wide: 120,
        corner: c.b * 0.6,
        unit: () => [path('M26 50H94', { stroke: c.pen.tones.metal, width: 15, cap: 'round' })],
      }),
      path(outline(c, c.m + c.b), { stroke: c.pen.tones.second, width: 0.34 * c.u }),
    ],
  ],
  cross: [
    '十字繡',
    4.4,
    (c) => [
      ring(c, 0, c.m + c.b, c.pen.tones.panel),
      ...run(c, {
        wide: 100,
        corner: c.b * 0.3,
        unit: (i) => [
          path('M22 22L78 78M78 22L22 78', {
            stroke: i % 2 ? c.pen.tones.second : c.pen.tones.metal,
            width: 14,
            cap: 'round',
          }),
        ],
      }),
      ...rule(c, c.m + c.b, 0.24),
    ],
  ],
  stamp: [
    '郵票齒孔',
    4,
    (c) => [
      ...run(c, {
        at: 0,
        wide: 100,
        corner: c.b * 0.5,
        unit: () => [path(disc(50, 4, 34), { fill: c.pen.tones.panel })],
      }),
      ...rule(c, c.m + c.b, 0.3),
      ...rule(c, c.m + c.b + 0.9 * c.u, 0.16),
    ],
  ],
  seigaiha: [
    '青海波',
    6.4,
    (c) =>
      banded(c, c.pen.tones.panel, [
        ...run(c, {
          wide: 104,
          corner: c.b * 0.9,
          unit: () => [
            ...c.pen.line(
              'M0 100A52 52 0 0 1 104 100M18 100A34 34 0 0 1 86 100M36 100A16 16 0 0 1 68 100',
              5,
            ),
            ...c.pen.line('M0 48A52 52 0 0 0 52 14M104 48A52 52 0 0 1 52 14', 4),
          ],
        }),
        ...corners(c, [
          ...c.pen.body(disc(50, 50, 38)),
          ...c.pen.cut(disc(50, 50, 24) + disc(50, 50, 10), 4),
        ]),
      ]),
  ],
  hemp: [
    '麻葉',
    6,
    (c) =>
      banded(c, c.pen.tones.panel, [
        ...run(c, {
          wide: 116,
          corner: c.b * 0.9,
          unit: () =>
            c.pen.line(
              'M0 50H116M58 0V100M0 50L58 0L116 50L58 100ZM58 50L29 25M58 50L87 25M58 50L29 75M58 50L87 75M0 0H116M0 100H116',
              3.6,
            ),
        }),
        ...corners(c, c.pen.gem(diamond(48, 48, 34))),
      ]),
  ],
  circuit: [
    '電路',
    7,
    (c) => [
      ...run(c, {
        wide: 220,
        unit: (i) => [
          ...c.pen.line(i % 2 ? 'M0 20H70L96 56H160L184 20H220' : 'M0 20H220M40 20L70 60H120', 5),
          ...c.pen.line('M150 84H200', 4),
          ...c.pen.body(i % 2 ? disc(128, 56, 9) : disc(128, 60, 9)),
        ],
      }),
      ...corners(c, c.pen.line('M100 20H54L20 54V100M100 48H70L48 70V100', 5)),
      ...rule(c, c.m * 0.5, 0.16),
    ],
  ],
  hud: [
    '科技角框',
    5,
    (c) => {
      const L = 17 * c.u;
      const e = c.m;
      const arm = `M0 ${num(L)}V${num(3 * c.u)}L${num(3 * c.u)} 0H${num(L)}`;
      return [
        ...corners(c, c.pen.line(arm, 0.8 * c.u), e, 100),
        ...corners(
          c,
          [
            path(
              `M${num(2 * c.u)} ${num(L * 0.7)}V${num(4 * c.u)}L${num(4 * c.u)} ${num(2 * c.u)}H${num(L * 0.7)}`,
              { stroke: c.pen.tones.metal, width: 0.2 * c.u },
            ),
          ],
          e,
          100,
        ),
        ...rule(c, c.m + c.b, 0.12),
        ...sides(c, c.m, (n) => [
          path(
            `M${num(n / 2 - 9 * c.u)} 0H${num(n / 2 + 9 * c.u)}L${num(n / 2 + 7.4 * c.u)} ${num(1.5 * c.u)}H${num(n / 2 - 7.4 * c.u)}Z`,
            { fill: c.pen.tones.metal, opacity: 0.85 },
          ),
        ]),
      ];
    },
  ],
  tube: [
    '燈管',
    4,
    (c) => [
      ...rule(c, c.m + c.b * 0.2, 0.62, 'round', 6 * c.u),
      path(outline(c, c.m + c.b, 'round', 4 * c.u), {
        stroke: c.pen.tones.second,
        width: 0.34 * c.u,
        opacity: 0.8,
      }),
    ],
  ],
  baroque: [
    '巴洛克',
    8.4,
    (c) => [
      ring(c, c.m, c.m + c.b, c.pen.tones.panel),
      ...run(c, {
        wide: 250,
        unit: () => [
          ...c.pen.line(`M${spiral(70, 46, 36, 1.5, 90, 1)}`, 8),
          ...c.pen.line(`M${spiral(180, 46, 36, 1.5, 90, -1)}`, 8),
          ...c.pen.line('M0 90C22 90 44 86 70 82M250 90C228 90 206 86 180 82', 7),
          group(c.pen.body(petal(66, 40, 'point')), 125, 88),
          group(c.pen.body(petal(50, 24, 'point')), 125, 90, 1, -48),
          group(c.pen.body(petal(50, 24, 'point')), 125, 90, 1, 48),
          ...c.pen.gem(disc(125, 86, 9)),
          group(c.pen.body(petal(36, 20, 'point')), 0, 80),
        ],
      }),
      ...corners(c, [
        ...Array.from({ length: 8 }, (_, i) =>
          group(c.pen.body(petal(48, 28, i % 2 ? 'point' : 'round')), 52, 52, 1, i * 45),
        ),
        ...c.pen.gem(disc(52, 52, 13)),
      ]),
      ...rule(c, c.m, 0.6),
      ...rule(c, c.m + c.b, 0.44),
    ],
  ],
  mould: [
    '木雕線板',
    6.4,
    (c) => {
      const { metal } = c.pen.tones;
      const dark = mix(metal, '#120804', 0.6);
      const light = mix(metal, '#ffffff', 0.5);
      const lit = sides(c, c.m, (n) => [
        path(
          polygon([
            [0, 0],
            [n, 0],
            [n - c.b, c.b],
            [c.b, c.b],
          ]),
          {
            fill: linear(
              0,
              0,
              0,
              c.b,
              [0, dark],
              [0.12, light],
              [0.3, metal],
              [0.42, dark],
              [0.52, metal],
              [0.72, light],
              [0.9, metal],
              [1, dark],
            ),
          },
        ),
      ]);
      return [
        ...lit,
        ...run(c, {
          at: c.m + c.b * 0.34,
          band: c.b * 0.26,
          wide: 110,
          unit: () => [
            path('M10 50C30 14 80 14 100 50C80 86 30 86 10 50Z', {
              fill: light,
              stroke: dark,
              width: 8,
            }),
          ],
        }),
        path(outline(c, c.m), { stroke: dark, width: 0.3 * c.u }),
        path(outline(c, c.m + c.b), { stroke: dark, width: 0.3 * c.u }),
      ];
    },
  ],
  egg: [
    '卵箭',
    6,
    (c) =>
      banded(c, c.pen.tones.panel, [
        ...run(c, {
          wide: 120,
          unit: () => [
            ...c.pen.body('M22 0H98V44A38 50 0 0 1 22 44Z', [20, 0, 90, 100]),
            ...c.pen.sink('M34 0H86V42A26 36 0 0 1 34 42Z'),
            ...c.pen.gem('M42 0H78V40A18 26 0 0 1 42 40Z'),
            ...c.pen.body('M-6 0H6L4 70L10 66L0 96L-10 66L-4 70Z'),
          ],
        }),
        ...corners(c, c.pen.body(diamond(50, 50, 36))),
      ]),
  ],
  stone: [
    '磚石',
    6,
    (c) => {
      const { metal, panel } = c.pen.tones;
      const cell = (x: number, y: number, w: number, k: number) =>
        path(box(x + 3, y + 3, w - 6, 44), {
          fill: mix(panel, metal, k),
          stroke: mix(panel, '#000000', 0.4),
          width: 3,
        });
      return [
        ring(c, c.m, c.m + c.b, mix(panel, '#000000', 0.45)),
        ...run(c, {
          wide: 160,
          corner: 0,
          unit: (i) => [
            cell(0, 0, 80, 0.3 + ((i * 7) % 5) * 0.05),
            cell(80, 0, 80, 0.42),
            cell(-40 + 40, 50, 40, 0.4),
            cell(40, 50, 80, 0.32 + ((i * 3) % 4) * 0.05),
            cell(120, 50, 40, 0.4),
          ],
        }),
        ...corners(c, [
          path(box(3, 3, 94, 94), {
            fill: mix(panel, metal, 0.5),
            stroke: mix(panel, '#000000', 0.4),
            width: 4,
          }),
        ]),
      ];
    },
  ],
  thorn: [
    '荊棘',
    6.4,
    (c) => [
      ...run(c, {
        wide: 200,
        corner: c.b * 0.4,
        unit: () => [
          ...c.pen.line('M0 50C34 8 68 14 100 50C132 86 166 92 200 50', 6),
          ...c.pen.line('M0 50C34 92 68 86 100 50C132 14 166 8 200 50', 4),
          ...c.pen.body('M44 20L52 -8L62 24Z'),
          ...c.pen.body('M140 80L152 110L160 78Z'),
          ...c.pen.body('M30 74L18 100L46 80Z'),
          ...c.pen.body('M168 24L182 0L176 32Z'),
        ],
      }),
    ],
  ],
  crack: [
    '裂痕',
    7,
    (c) => {
      const parts = creep(c, Math.round(38 * c.fine), 15, 46);
      return [path(parts.join(''), { fill: c.pen.tones.metal })];
    },
  ],
  root: [
    '枯枝',
    7,
    (c) => {
      const parts = creep(c, Math.round(26 * c.fine), 22, 24);
      return [
        path(parts.join(''), {
          fill: c.pen.tones.panel,
          stroke: c.pen.tones.metal,
          width: 0.16 * c.u,
        }),
      ];
    },
  ],
  blood: [
    '血跡',
    7,
    (c) => {
      const { rand: q, u } = c;
      const { metal } = c.pen.tones;
      let drops = '';
      let pale = '';
      const splat = (x: number, y: number, r: number): string => {
        const n = q.int(14, 22);
        return smooth(
          Array.from({ length: n }, (_, i) =>
            polar(x, y, r * (i % 2 ? q.range(0.62, 0.86) : q.range(0.9, 1.7)), (360 / n) * i),
          ),
          true,
        );
      };
      for (const [x, y] of [
        [0, 0],
        [c.w, 0],
        [c.w, c.h],
        [0, c.h],
      ] as const) {
        const near = (k: number): Pt => [
          x + (x ? -1 : 1) * q.range(0, k) * u,
          y + (y ? -1 : 1) * q.range(0, k) * u,
        ];
        for (let i = 0; i < 5; i++) drops += splat(...near(13), q.range(2.2, 5.6) * u);
        for (let i = 0; i < 34; i++) {
          const p = near(34);
          const r = q.range(0.15, 1.1) * u;
          if (q.next() < 0.7) drops += disc(p[0], p[1], r);
          else pale += disc(p[0], p[1], r * 1.4);
        }
      }
      return [
        path(pale, { fill: metal, opacity: 0.45 }),
        path(drops, { fill: metal }),
        path(creep(c, 22, 9, 30).join(''), { fill: metal }),
      ];
    },
  ],
  torn: [
    '破邊',
    4,
    (c) => [
      path(ragged(c, c.m + c.b, 2.2 * c.u), { fill: c.pen.tones.panel }),
      path(ragged(c, (c.m + c.b) * 0.7, 1.8 * c.u), {
        fill: mix(c.pen.tones.panel, c.pen.tones.metal, 0.55),
      }),
    ],
  ],
  burnt: [
    '燒焦的邊',
    6,
    (c) => [
      ...[1.5, 1.2, 0.95].map((k, i) =>
        path(ragged(c, (c.m + c.b) * k, 4 * c.u), {
          fill: c.pen.tones.metal,
          opacity: 0.2 + i * 0.12,
        }),
      ),
      path(ragged(c, (c.m + c.b) * 0.62, 2.4 * c.u), { fill: c.pen.tones.panel }),
    ],
  ],
  ice: [
    '冰晶',
    8,
    (c) => {
      const { rand: q, u } = c;
      const { metal } = c.pen.tones;
      const out: Shape[] = [];
      const shards = (n: number, k: number, fill: string, opacity: number) => {
        let d = '';
        const around = 2 * (c.w + c.h);
        for (let i = 0; i < n; i++) {
          const s = ((i + q.next() * 0.7) / n) * around;
          const [x, y, a]: [number, number, number] =
            s < c.w
              ? [s, 0, 90]
              : s < c.w + c.h
                ? [c.w, s - c.w, 180]
                : s < 2 * c.w + c.h
                  ? [s - c.w - c.h, c.h, 270]
                  : [0, s - 2 * c.w - c.h, 0];
          const len = u * k * q.range(0.4, 1.2);
          const wide = u * q.range(1, 2.6);
          const t = a + q.signed() * 24;
          const [p, r] = [polar(x, y, wide, t + 90), polar(x, y, wide, t - 90)];
          d += polygon([p, polar(x, y, len, t), r]);
        }
        out.push(path(d, { fill, opacity, stroke: '#ffffff', width: 0.12 * u }));
      };
      shards(Math.round(90 * c.fine), 9, mix(metal, '#ffffff', 0.5), 0.5);
      shards(Math.round(70 * c.fine), 6.4, metal, 0.75);
      return out;
    },
  ],
  braid: [
    '編結',
    6,
    (c) =>
      banded(c, c.pen.tones.panel, [
        ...run(c, {
          wide: 160,
          corner: c.b * 0.9,
          mirror: false,
          unit: () => [
            ...c.pen.line('M0 22C40 22 40 78 80 78C120 78 120 22 160 22', 13),
            ...c.pen.line(
              'M0 78C14 78 23 71 31 62M49 38C57 29 66 22 80 22C94 22 103 29 111 38M129 62C137 71 146 78 160 78',
              13,
            ),
          ],
        }),
        ...corners(c, [
          ...c.pen.body(disc(50, 50, 36) + hole(50, 50, 18)),
          ...c.pen.gem(disc(50, 50, 9)),
        ]),
      ]),
  ],
  bamboo: [
    '竹節',
    3.6,
    (c) => {
      return sides(c, c.m, (n) => {
        const k = c.b / 100;
        const count = Math.max(3, Math.round(n / (18 * c.u)));
        const step = n / count;
        return Array.from({ length: count }, (_, i) =>
          group(
            [
              ...c.pen.body(
                `M3 14H${num(step / k - 3)}Q${num(step / k + 4)} 50 ${num(step / k - 3)} 86H3Q-4 50 3 14Z`,
                [0, 10, 0, 90],
              ),
              ...c.pen.cut('M9 14V86', 3),
            ],
            i * step,
            0,
            k,
          ),
        );
      });
    },
  ],
  tape: [
    '警戒線',
    4.6,
    (c) => [
      ring(c, 0, c.m + c.b, c.pen.tones.metal),
      ...run(c, {
        at: 0,
        band: c.m + c.b,
        wide: 130,
        corner: 0,
        mirror: false,
        unit: () => [path('M0 100L60 0H120L60 100Z', { fill: c.pen.tones.panel })],
      }),
      ...rule(c, c.m + c.b, 0.2),
    ],
  ],
  ribbon: [
    '緞帶邊',
    5.4,
    (c) => [
      ring(c, c.m, c.m + c.b, c.pen.tones.second, 0.9),
      ...run(c, {
        wide: 170,
        corner: c.b,
        unit: () => [
          ...c.pen.body(
            'M85 50C62 14 24 12 20 34V66C24 88 62 86 85 50ZM85 50C108 14 146 12 150 34V66C146 88 108 86 85 50Z',
            [20, 10, 150, 90],
          ),
          ...c.pen.body(disc(85, 50, 13)),
        ],
      }),
      ...corners(
        c,
        c.pen
          .body(petal(70, 70, 'heart'), [-40, -70, 40, 0])
          .map((s) => group([s], 78, 78, 1, -45)),
      ),
      ...rule(c, c.m, 0.26),
      ...rule(c, c.m + c.b, 0.26),
    ],
  ],
  starry: [
    '星屑',
    5.4,
    (c) => [
      ...run(c, {
        wide: 210,
        unit: () => [
          ...c.pen.body(spark(52, 50, 44)),
          ...c.pen.body(disc(105, 50, 6)),
          ...c.pen.gem(spark(158, 50, 26)),
          ...c.pen.body(disc(0, 50, 6)),
        ],
      }),
      ...corners(c, c.pen.body(spark(50, 50, 60))),
      ...rule(c, c.m + c.b + 0.4 * c.u, 0.16),
    ],
  ],
  gothic: [
    '尖拱',
    7.4,
    (c) =>
      banded(c, c.pen.tones.panel, [
        ...run(c, {
          wide: 110,
          unit: () => [
            ...c.pen.line('M8 0V52Q14 84 55 100Q96 84 102 52V0', 7),
            ...c.pen.line('M55 100V60M30 0V44Q34 60 55 62Q76 60 80 44V0', 5),
            ...c.pen.gem(disc(55, 34, 9)),
          ],
        }),
        ...corners(c, [
          ...Array.from({ length: 4 }, (_, i) =>
            group(c.pen.body(disc(0, -20, 19)), 50, 50, 1, i * 90),
          ),
          ...c.pen.gem(disc(50, 50, 13)),
        ]),
      ]),
  ],
  wave: [
    '波浪',
    4.4,
    (c) => [
      ...run(c, {
        wide: 150,
        corner: c.b * 0.7,
        unit: () =>
          c.pen.line(
            'M0 84C36 84 46 14 88 14C122 14 122 62 94 62C80 62 76 46 88 40M88 84C116 84 134 84 150 84',
            8,
          ),
      }),
      ...rule(c, c.m, 0.3),
    ],
  ],
} satisfies Record<string, readonly [string, number, Draw]>;

export type FrameId = keyof typeof RAW;
export const FRAME_IDS = Object.keys(RAW) as FrameId[];
export const frameName = (id: FrameId): string => RAW[id][0];
/** 帶寬（短邊的 1%） */
export const frameBand = (id: FrameId): number => RAW[id][1];
export const frameShapes = (id: FrameId, c: FrameCtx): Shape[] => (RAW[id][2] as Draw)(c);
