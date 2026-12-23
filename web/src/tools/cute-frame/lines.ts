/** 邊線：每種都沿著一段一段的線畫（track.ts）。 */
import type { Shape } from '@/core/vector';
import { twinklePath } from '@/core/vector/charms';
import { num, type Pt, path, polygon } from '@/core/vector/kit';
import { type Colors, deep, leaf, type MotifId, motif, pearl } from '@/core/vector/motifs';
import {
  type Box,
  bandPath,
  curve,
  disc,
  type Gaps,
  hole,
  inset,
  inward,
  parts,
  plainPath,
  spotAt,
  spots,
  type Track,
  tracks,
} from './track';

export const LINES = {
  none: '沒有',
  thin: '細線',
  double: '雙線',
  dash: '縫線',
  dots: '小圓點',
  beads: '大小圓點',
  pearls: '珍珠',
  motif: '圖案一排',
  motifDots: '圖案加圓點',
  sparkle: '閃光',
  wave: '波浪',
  loops: '繞圈的線',
  scallop: '荷葉邊',
  lace: '蕾絲',
  twist: '扭轉的緞帶',
  rope: '麻花',
  vine: '藤蔓',
  chain: '鎖鏈',
} as const;
export type LineId = keyof typeof LINES;
export const LINE_IDS = Object.keys(LINES) as LineId[];

export interface LineLook {
  line: LineId;
  motif: MotifId;
  /** 粗細的倍率 */
  weight: number;
  colors: Colors;
}
/** 線會彎來彎去的種類：角落太尖會打結 */
const SOFT: Partial<Record<LineId, number>> = {
  wave: 34,
  loops: 40,
  scallop: 36,
  lace: 44,
  twist: 34,
  rope: 30,
  vine: 44,
  chain: 26,
};

export function lineShapes(given: Box, gaps: Gaps, l: LineLook): Shape[] {
  const { colors: c, weight: w } = l;
  const box: Box = { ...given, r: Math.max(given.r, (SOFT[l.line] ?? 0) * Math.sqrt(w)) };
  const list = tracks(box, gaps);
  const each = (draw: (t: Track) => Shape[]): Shape[] => list.flatMap(draw);
  const stroke = (d: string, width: number, color = c.main): Shape =>
    path(d, { stroke: color, width: width * w, cap: 'round', join: 'round' });
  /** 一排小圓點合成一個路徑 */
  const dotted = (pts: readonly Pt[], r: number, color: string): Shape =>
    path(pts.map(([x, y]) => disc(x, y, r * w)).join(''), { fill: color });
  /** 每段分成整數個波 */
  const waves = (t: Track, pitch: number) => parts(t, pitch * w);

  switch (l.line) {
    case 'none':
      return [];
    case 'thin':
      return each((t) => [stroke(plainPath(t), 4)]);
    case 'double': {
      const by = 13 * w;
      const inner = tracks(inset(box, by), {
        corner: gaps.corner ? Math.max(1, gaps.corner - by) : 0,
        mid: gaps.mid,
      });
      return [
        ...each((t) => [stroke(plainPath(t), 5)]),
        ...inner.map((t) => stroke(plainPath(t), 2)),
      ];
    }
    case 'dash':
      return each((t) => {
        const step = t.length / (parts(t, 26 * w) + (t.closed ? 0 : 0.55));
        return [{ ...stroke(plainPath(t), 5), dash: [step * 0.55, step * 0.45] } as Shape];
      });
    case 'dots':
      return each((t) => [
        dotted(
          spots(t, 24 * w).map((s) => [s.x, s.y]),
          4,
          c.main,
        ),
      ]);
    case 'beads':
      return each((t) => {
        const all = spots(t, 24 * w, 4).map((s): Pt => [s.x, s.y]);
        return [
          dotted(
            all.filter((_, i) => i % 2 === 0),
            7,
            c.main,
          ),
          dotted(
            all.filter((_, i) => i % 2 === 1),
            3.4,
            c.accent,
          ),
        ];
      });
    case 'pearls':
      return each((t) => {
        const n = parts(t, 20 * w, 12);
        const r = (t.length / n) * 0.48;
        return spots(t, 20 * w, 12).flatMap((s, i) =>
          pearl(s.x, s.y, i % 6 ? r * 0.86 : r * 1.12, c.sub),
        );
      });
    case 'motif':
      return each((t) =>
        spots(t, 74 * w, 4).map((s, i) => motif(l.motif, c, s.x, s.y, (i % 2 ? 26 : 38) * w)),
      );
    case 'motifDots':
      return each((t) => {
        /* 頭尾是圓點，每 6 格一個圖案 */
        const total = parts(t, 150 * w) * 6;
        const at = (u: number) => spotAt(t.box, t.from + t.length * u);
        const pts: Pt[] = [];
        const items: Shape[] = [];
        for (let i = 0; i < total + (t.closed ? 0 : 1); i++) {
          const s = at(i / total);
          if (i % 6 === 3) items.push(motif(l.motif, c, s.x, s.y, 32 * w));
          else pts.push([s.x, s.y]);
        }
        return [dotted(pts, 3.8, c.main), ...items];
      });
    case 'sparkle':
      return each((t) => {
        const all = spots(t, 42 * w, 4);
        const d = all
          .map((s, i) => (i % 2 ? disc(s.x, s.y, 3 * w) : twinklePath(s.x, s.y, 17 * w, 0.2)))
          .join('');
        return [path(d, { fill: c.main })];
      });
    case 'wave':
      return each((t) => {
        const n = waves(t, 46);
        return [
          stroke(
            curve(t, (u) => Math.sin(u * n * Math.PI * 2) * 7 * w, 5 * w),
            4,
          ),
        ];
      });
    case 'loops':
      return each((t) => {
        const n = waves(t, 44);
        const [r, m] = [11 * w, n * 18];
        const pts = Array.from({ length: t.closed ? m : m + 1 }, (_, i): Pt => {
          const a = (i / m) * n * Math.PI * 2;
          const s = spotAt(t.box, t.from + (t.length * i) / m - Math.sin(a) * r * 1.15);
          return inward(s, (1 - Math.cos(a)) * r);
        });
        return [stroke(polygon(pts, t.closed), 3)];
      });
    case 'scallop':
      return each((t) => {
        const n = waves(t, 40);
        const bumps = curve(t, (u) => Math.abs(Math.sin(u * n * Math.PI)) * 17 * w, 3 * w);
        const dots = spotsMid(t, n).map((s) => inward(s, 29 * w));
        return [stroke(plainPath(t), 3), stroke(bumps, 3), dotted(dots, 3.2, c.accent)];
      });
    case 'lace':
      return each((t) => lace(t, waves(t, 46), w, c));
    case 'twist':
      return each((t) => {
        const n = waves(t, 92);
        return Array.from({ length: n }, (_, i): Shape => {
          const piece: Track = {
            box: t.box,
            from: t.from + (t.length * i) / n,
            length: t.length / n,
            closed: false,
          };
          const half = (u: number) => Math.sin(u * Math.PI) ** 0.7 * 10 * w + 1.4 * w;
          const sway = (u: number) => Math.cos((i + u) * Math.PI) * 5 * w;
          return path(
            bandPath(
              piece,
              (u) => sway(u) - half(u),
              (u) => sway(u) + half(u),
              4,
            ),
            { fill: i % 2 ? deep(c.main, 0.2) : c.main },
          );
        });
      });
    case 'rope':
      return each((t) => {
        const n = waves(t, 40);
        const one = (k: number) =>
          curve(t, (u) => Math.sin(u * n * Math.PI * 2) * 7 * w * k, 4 * w);
        return [stroke(one(1), 6), stroke(one(-1), 6, c.sub)];
      });
    case 'vine':
      return each((t) => {
        const n = waves(t, 132);
        const swing = (u: number) => Math.sin(u * n * Math.PI * 2) * 9 * w;
        const items: Shape[] = [stroke(curve(t, swing, 7 * w), 3, c.leaf)];
        const m = n * 4;
        for (let i = 0; i < m; i++) {
          const u = (i + 0.5) / m;
          const s = spotAt(t.box, t.from + t.length * u);
          const [x, y] = inward(s, swing(u));
          const side = i % 2 ? 1 : -1;
          if (i % 4 === 1) items.push(motif(l.motif, c, x, y, 34 * w));
          else
            items.push({
              type: 'group',
              x,
              y,
              rotate: s.angle + side * 48,
              scale: w,
              items: leaf(26, c.leaf),
            });
        }
        return items;
      });
    case 'chain':
      return each((t) => {
        const n = waves(t, 26);
        return spotsMid(t, n).map(
          (s, i): Shape => ({
            type: 'group',
            x: s.x,
            y: s.y,
            rotate: s.angle,
            scale: w,
            items: [
              i % 2
                ? path('M-15 0L15 0', { stroke: deep(c.accent, 0.22), width: 5, cap: 'round' })
                : path('M-9 -8L9 -8A8 8 0 0 1 9 8L-9 8A8 8 0 0 1 -9 -8Z', {
                    stroke: c.accent,
                    width: 4.4,
                  }),
            ],
          }),
        );
      });
  }
}
/** 每一格的正中間 */
export const spotsMid = (t: Track, n: number) =>
  Array.from({ length: n }, (_, i) => spotAt(t.box, t.from + (t.length * (i + 0.5)) / n));

/** 蕾絲帶：外緣平、裡面一排半圓，中間挖洞 */
export function lace(t: Track, n: number, w: number, c: Colors): Shape[] {
  const bump = (u: number) => Math.abs(Math.sin(u * n * Math.PI)) * 17 * w;
  let d = bandPath(
    t,
    () => -12 * w,
    (u) => 10 * w + bump(u),
    3 * w,
  );
  for (const s of spotsMid(t, n)) {
    const at = (by: number): Pt => inward(s, by * w);
    d += hole(...at(14), 6 * w);
    const a = (s.angle * Math.PI) / 180;
    for (const k of [-1, 1]) {
      const [x, y] = at(3);
      d += hole(x + Math.cos(a) * 12 * w * k, y + Math.sin(a) * 12 * w * k, 2.8 * w);
    }
  }
  return [
    path(d, { fill: c.sub }),
    path(
      curve(t, (u) => 10 * w + bump(u), 3 * w),
      { stroke: c.main, width: 1.8 * w, opacity: 0.75 },
    ),
    path(
      curve(t, () => -7 * w, 8),
      {
        stroke: c.main,
        width: 1.6 * w,
        dash: [num5(5 * w), num5(5 * w)],
        opacity: 0.75,
      },
    ),
  ];
}
const num5 = (v: number): number => Number(num(v));
