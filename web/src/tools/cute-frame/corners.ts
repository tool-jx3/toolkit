/**
 * 四個角：以左上角畫，(0, 0) 是邊線的角、往右往下是框裡面。另外三個角：形狀整個翻過去（flip），
 * 愛心、蝴蝶結這種有上下的圖案只換位置、不倒過來（put）。
 */
import type { Shape } from '@/core/vector';
import { twinklePath } from '@/core/vector/charms';
import { circle, type Pt, path, polygon, smooth } from '@/core/vector/kit';
import { type Colors, deep, leaf, type MotifId, motif, pale, pearl } from '@/core/vector/motifs';
import { disc, hole } from './track';

/** 名稱、邊線要空多長（0＝邊線照樣連過去） */
export const CORNERS = {
  none: ['沒有', 0],
  ribbon: ['飄逸緞帶', 300],
  cluster: ['一叢', 190],
  single: ['一個大的', 96],
  trail: ['由大到小', 330],
  sprig: ['枝葉', 330],
  scroll: ['卷草', 270],
  fan: ['蕾絲扇', 196],
  drape: ['珠串', 0],
  bracket: ['花邊括號', 150],
} as const satisfies Record<string, readonly [name: string, reach: number]>;
export type CornerId = keyof typeof CORNERS;
export const CORNER_IDS = Object.keys(CORNERS) as CornerId[];

/** 兩邊對稱：同一筆畫一次，x 與 y 對調再畫一次 */
const both = (pts: readonly Pt[]): (readonly Pt[])[] => [pts, pts.map(([x, y]) => [y, x] as const)];

/** 飄帶：中線加寬度，扭轉的地方變細、正反面換色 */
function streamer(pts: readonly Pt[], wide: number, twists: number, color: string): Shape[] {
  const n = pts.length;
  const side = (i: number, k: number): Pt => {
    const a = pts[Math.max(0, i - 1)]!;
    const b = pts[Math.min(n - 1, i + 1)]!;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const half = (0.16 + 0.84 * Math.abs(Math.cos((i / (n - 1)) * Math.PI * twists))) * wide * k;
    return [pts[i]![0] - ((b[1] - a[1]) / len) * half, pts[i]![1] + ((b[0] - a[0]) / len) * half];
  };
  const face = (i: number) => Math.floor((i / (n - 1)) * twists + 0.5) % 2;
  const out: Shape[] = [];
  let from = 0;
  for (let i = 1; i < n; i++) {
    if (i < n - 1 && face(i) === face(i - 1)) continue;
    const idx = Array.from({ length: i - from + 1 }, (_, j) => from + j);
    const last = i === n - 1;
    /* 尾端剪成燕尾 */
    const cut: Pt[] = [];
    if (last) {
      const [p, q] = [pts[n - 1]!, pts[n - 2]!];
      const len = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1;
      cut.push([
        p[0] - ((p[0] - q[0]) / len) * wide * 1.1,
        p[1] - ((p[1] - q[1]) / len) * wide * 1.1,
      ]);
    }
    const back = face(i - 1) === 1;
    out.push(
      path(
        polygon([...idx.map((j) => side(j, 1)), ...cut, ...idx.reverse().map((j) => side(j, -1))]),
        {
          fill: back ? deep(color, 0.22) : color,
          stroke: deep(color, 0.3),
          width: 1.6,
          join: 'round',
        },
      ),
    );
    if (!back)
      out.push(
        path(smooth(idx.map((j) => side(j, -0.35))), {
          stroke: pale(color),
          width: wide * 0.22,
          cap: 'round',
          opacity: 0.7,
        }),
      );
    from = i;
  }
  return out;
}
/** 等距取樣一個函式 */
const sample = (n: number, f: (u: number) => Pt): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => f(i / n));
/** 捲進去的線：從 (x, y) 往 dir 度的方向捲，side 是捲的方向 */
const curl = (x: number, y: number, r: number, from: number, side: 1 | -1, turns = 1.35): Pt[] =>
  sample(26, (u) => {
    const a = ((from + side * u * 360 * turns) * Math.PI) / 180;
    const q = r * (1 - u * 0.86);
    const s = (from * Math.PI) / 180;
    return [x - Math.cos(s) * r + Math.cos(a) * q, y - Math.sin(s) * r + Math.sin(a) * q];
  });

export function cornerShapes(id: CornerId, m: MotifId, c: Colors, sx: 1 | -1, sy: 1 | -1): Shape[] {
  const flip = (items: readonly Shape[]): Shape => ({
    type: 'group',
    rotate: sy < 0 ? 180 : 0,
    mirror: sx * sy < 0,
    items,
  });
  const put = (x: number, y: number, size: number, rot = 0, which = m): Shape =>
    motif(which, c, sx * x, sy * y, size, rot * sx * sy, sx < 0);
  const dots = (list: readonly (readonly [number, number, number])[], color = c.accent): Shape =>
    flip([path(list.map(([x, y, r]) => disc(x, y, r)).join(''), { fill: color })]);
  const shiny = (list: readonly (readonly [number, number, number])[]): Shape =>
    flip([path(list.map(([x, y, r]) => twinklePath(x, y, r, 0.2)).join(''), { fill: c.accent })]);
  const lines = (list: readonly (readonly Pt[])[], width: number, color = c.main): Shape =>
    flip([path(list.map((p) => smooth(p)).join(''), { stroke: color, width, cap: 'round' })]);

  switch (id) {
    case 'none':
      return [];
    case 'ribbon': {
      const tail = sample(
        60,
        (u): Pt => [34 + u * 256, 30 + Math.sin(u * Math.PI * 2.1) * 24 - u * 22],
      );
      const inner = sample(
        40,
        (u): Pt => [36 + u * 92, 40 + u * 104 + Math.sin(u * Math.PI * 2) * 15],
      );
      return [
        flip([
          ...streamer(inner, 9, 2, c.main),
          ...both(tail).flatMap((p) => streamer(p, 12, 3, c.main)),
        ]),
        { ...(put(36, 38, 150, -45, 'bow') as Extract<Shape, { type: 'group' }>) },
        ...(m === 'bow' ? [] : [put(142, 88, 40, 12), put(88, 146, 28, -14)]),
        dots([
          [176, 62, 4.5],
          [62, 182, 4.5],
          [120, 128, 3.5],
        ]),
      ];
    }
    case 'cluster':
      return [
        put(118, 14, 62, 14),
        put(14, 122, 62, -14),
        put(42, 44, 118, -8),
        put(168, 26, 32, -10),
        put(26, 172, 32, 10),
        put(104, 96, 36, 18),
        dots([
          [150, 62, 5],
          [64, 150, 5],
          [140, 104, 3.5],
          [104, 142, 3.5],
          [196, 4, 4],
          [4, 200, 4],
        ]),
      ];
    case 'single':
      return [
        put(18, 18, 132, 0),
        shiny([
          [104, 74, 13],
          [74, 108, 9],
        ]),
      ];
    case 'trail':
      return [
        put(22, 24, 112, -6),
        ...(
          [
            [112, 2, 66, 10],
            [182, 20, 46, -8],
            [240, 0, 34, 8],
            [288, 12, 24, 0],
          ] as const
        ).flatMap(([x, y, s, a]) => [put(x, y, s, a), put(y, x, s, -a)]),
        dots([
          [150, 44, 4.5],
          [44, 150, 4.5],
          [214, 36, 3.5],
          [36, 214, 3.5],
          [98, 84, 5],
          [84, 98, 3],
          [322, 0, 3],
          [0, 322, 3],
        ]),
      ];
    case 'sprig': {
      const stem = (u: number): Pt => [
        40 + u * 270,
        16 + Math.sin(u * Math.PI * 1.6) * 20 - u * 14,
      ];
      const leaves: Shape[] = [];
      for (let i = 0; i < 9; i++) {
        const [x, y] = stem((i + 0.8) / 9.6);
        const a = (i % 2 ? 42 : -42) + (i > 6 ? 0 : 6);
        const s = 46 - i * 2.6;
        leaves.push(
          { type: 'group', x, y, rotate: a, items: leaf(s, c.leaf) },
          { type: 'group', x: y, y: x, rotate: 90 - a, items: leaf(s, c.leaf) },
        );
      }
      const inner = [
        [62, 60, 45, 74],
        [70, 48, 16, 58],
        [48, 70, 74, 58],
      ] as const;
      return [
        lines(both(sample(20, stem)), 4.5, c.leaf),
        flip([
          ...leaves,
          ...inner.map(
            ([x, y, rotate, len]): Shape => ({
              type: 'group',
              x,
              y,
              rotate,
              items: leaf(len, c.leaf),
            }),
          ),
        ]),
        put(140, 34, 54, 12),
        put(34, 140, 54, -12),
        put(222, 6, 38, -10),
        put(6, 222, 38, 10),
        put(40, 42, 116, 0),
        dots([
          [180, 50, 6],
          [50, 180, 6],
          [318, -2, 6],
          [-2, 318, 6],
          [268, 26, 4.5],
          [26, 268, 4.5],
        ]),
      ];
    }
    case 'scroll': {
      const strokes = [
        [
          ...sample(16, (u): Pt => [8 + u * 178, 8 - Math.sin(u * Math.PI) * 12]),
          ...curl(188, 10, 27, -80, 1),
        ],
        [...sample(10, (u): Pt => [64 + u * 44, 4 + u * u * 40]), ...curl(110, 48, 20, 0, 1)],
        sample(12, (u): Pt => [186 + u * 78, -2 + Math.sin(u * Math.PI) * 12]),
      ];
      return [
        lines(strokes.flatMap(both), 5),
        flip([
          ...(
            [
              [150, 26, 40],
              [96, -12, -30],
              [222, 20, 30],
            ] as const
          ).flatMap(([x, y, a]): Shape[] => [
            { type: 'group', x, y, rotate: a, items: leaf(34, c.main) },
            { type: 'group', x: y, y: x, rotate: 90 - a, items: leaf(34, c.main) },
          ]),
        ]),
        put(30, 32, 84, 0),
        dots([
          [276, 2, 6],
          [2, 276, 6],
          [96, 96, 7],
          [118, 118, 4],
        ]),
      ];
    }
    case 'fan': {
      /* 四分之一的蕾絲墊：外緣一圈半圓，三圈洞 */
      const [n, R] = [7, 150];
      const at = (deg: number, r: number): Pt => [
        Math.cos((deg * Math.PI) / 180) * r - 14,
        Math.sin((deg * Math.PI) / 180) * r - 14,
      ];
      const rim = sample(n * 14, (u) => at(u * 90, R + Math.abs(Math.sin(u * n * Math.PI)) * 20));
      let d = polygon([[-14, -14], ...rim]);
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5) / n) * 90;
        d += hole(...at(a, R + 3), 7) + hole(...at(a, R - 22), 4.2);
      }
      for (let i = 0; i < 5; i++) d += hole(...at(((i + 0.5) / 5) * 90, R - 48), 8);
      return [
        flip([
          path(d, { fill: c.sub }),
          path(smooth(rim), { stroke: c.main, width: 2, opacity: 0.8 }),
          path(smooth(sample(24, (u) => at(u * 90, R - 34))), {
            stroke: c.main,
            width: 2,
            dash: [5, 5],
            opacity: 0.8,
          }),
        ]),
        put(30, 30, 88, 0),
      ];
    }
    case 'drape': {
      const string = (far: number, sag: number, r: number): Shape[] => {
        /* 從上邊垂到左邊的弧 */
        const pts = sample(
          200,
          (u): Pt => [
            far * (1 - u) ** 2 + 2 * u * (1 - u) * sag,
            far * u ** 2 + 2 * u * (1 - u) * sag,
          ],
        );
        const out: Shape[] = [];
        let gone = r * 2;
        for (let i = 1; i < pts.length; i++) {
          gone += Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]);
          if (gone >= r * 2.05) {
            out.push(...pearl(pts[i]![0], pts[i]![1], r, c.sub));
            gone = 0;
          }
        }
        return out;
      };
      return [
        flip([...string(300, 96, 6), ...string(220, 34, 7.5)]),
        put(26, 26, 116, 0),
        put(118, 122, 34, 0),
        put(220, 2, 34, 0),
        put(2, 220, 34, 0),
      ];
    }
    case 'bracket': {
      const outer: Pt[] = [
        ...sample(4, (u): Pt => [52 + u * 70, 0]),
        ...curl(130, 0, 16, -90, 1, 1.1),
      ];
      return [
        lines(both(outer), 5),
        flip([
          path('M52 0L30 0Q0 0 0 30L0 52', { stroke: c.main, width: 5, cap: 'round' }),
          path('M104 22L48 22Q22 22 22 48L22 104', { stroke: c.main, width: 2.6, cap: 'round' }),
          circle(104, 22, 5, { fill: c.accent }),
          circle(22, 104, 5, { fill: c.accent }),
        ]),
        put(20, 20, 80, 0),
      ];
    }
  }
}
