/**
 * 一套文字：每個字母一個字形，畫在 100 × 100 的格子裡（中心 (0, 0)）。
 * 先隨機組出骨架，再和已經有的比，太像就重做，保證整套不重複。
 */
import type { Shape } from '@/core/vector';
import {
  circle,
  createRandom,
  type Pt,
  path,
  polygon,
  type Random,
  smooth,
} from '@/core/vector/kit';
import { type GlyphDoc, lettersOf } from './model';
import { type Solid, witchGlyph } from './witch';

/** 骨架：線（有筆順的點列）與點 */
export interface Bones {
  lines: { pts: Pt[]; curve: boolean; closed?: boolean }[];
  dots: Pt[];
  /** 填滿的字形（魔女文字）；有這個就不看線與點 */
  solid?: Solid;
}
export type Alphabet = ReadonlyMap<string, Bones>;

const G = 38;
const build: Record<Exclude<GlyphDoc['style'], 'witch' | 'witchModern'>, (r: Random) => Bones> = {
  /* 一根或兩根直柱，加上斜的短枝 */
  rune(r) {
    const lines: Bones['lines'] = [];
    const add = (a: Pt, b: Pt) => lines.push({ pts: [a, b], curve: false });
    const posts = r.next() < 0.68 ? [r.pick([-14, 0, 14])] : [-22, 22];
    for (const x of posts) add([x, -44], [x, 44]);
    const ys = [-44, -22, 0, 22, 44];
    const n = posts.length > 1 ? r.int(1, 2) : r.int(2, 3);
    for (let i = 0; i < n; i++) {
      const y = r.pick(ys);
      if (posts.length > 1) {
        const y2 = r.pick(ys.filter((v) => Math.abs(v - y) <= 44));
        add([-22, y], [22, y2]);
      } else {
        const x = posts[0]!;
        const s = r.next() < 0.5 ? -1 : 1;
        const y2 = y + r.pick([-22, 22, 22]);
        const yy = Math.max(-44, Math.min(44, y2));
        const tip: Pt = [x + s * 26, yy === y ? y - Math.sign(y) * 22 : yy];
        add([x, y], tip);
        if (r.next() < 0.45) add(tip, [x, Math.max(-44, Math.min(44, tip[1] + r.pick([-22, 22])))]);
      }
    }
    return {
      lines,
      dots: r.next() < 0.18 ? [[posts[0]! + (posts[0]! > 0 ? -26 : 26), r.pick([-30, 30])]] : [],
    };
  },
  /* 圓、半圓、弧，配一點直線 */
  arc(r) {
    const lines: Bones['lines'] = [];
    const arc = (x: number, y: number, q: number, a0: number, a1: number) => {
      const n = Math.max(4, Math.round((a1 - a0) / 24));
      const full = a1 - a0 >= 360;
      lines.push({
        curve: true,
        closed: full,
        pts: Array.from({ length: full ? n : n + 1 }, (_, i) => {
          const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
          return [x + Math.cos(a) * q, y + Math.sin(a) * q] as const;
        }),
      });
    };
    const main = r.pick([360, 270, 180, 270]);
    const turn = r.pick([0, 90, 180, 270]);
    arc(0, 0, 36, turn, turn + main);
    const dots: Pt[] = [];
    const n = r.int(1, 2);
    for (let i = 0; i < n; i++) {
      const k = r.int(0, 4);
      if (k === 0) arc(0, 0, 17, 0, 360);
      else if (k === 1) {
        const a = r.pick([0, 45, 90, 135]) * (Math.PI / 180);
        lines.push({
          curve: false,
          pts: [
            [Math.cos(a) * -46, Math.sin(a) * -46],
            [Math.cos(a) * 46, Math.sin(a) * 46],
          ],
        });
      } else if (k === 2) {
        const s = r.pick([0, 90, 180, 270]);
        const a = (s * Math.PI) / 180;
        arc(Math.cos(a) * 36, Math.sin(a) * 36, 13, 0, 360);
      } else if (k === 3) dots.push([r.pick([-14, 0, 14]), r.pick([-14, 0, 14])]);
      else {
        const s = r.pick([0, 90, 180, 270]);
        arc(0, 0, 19, s, s + 180);
      }
    }
    return { lines, dots };
  },
  /* 楔形：起點粗、尾巴細的短劃 */
  wedge(r) {
    const lines: Bones['lines'] = [];
    const n = r.int(3, 5);
    const used = new Set<string>();
    while (lines.length < n) {
      const k = r.int(0, 2);
      const a = r.pick([-30, -10, 10, 30]);
      const b = r.pick([-34, -14, 8]);
      const key = `${k}${a}${b}`;
      if (used.has(key)) continue;
      used.add(key);
      const len = r.pick([34, 46, 62]);
      if (k === 0)
        lines.push({
          curve: false,
          pts: [
            [a, b - 8],
            [a, Math.min(46, b - 8 + len)],
          ],
        });
      else if (k === 1)
        lines.push({
          curve: false,
          pts: [
            [b - 8, a],
            [Math.min(46, b - 8 + len), a],
          ],
        });
      else
        lines.push({
          curve: false,
          pts: [
            [a, b],
            [a + 24, Math.min(46, b + 24)],
          ],
        });
    }
    return { lines, dots: [] };
  },
  /* 筆墨：一到三筆的曲線 */
  brush(r) {
    const n = r.int(1, 2) + (r.next() < 0.3 ? 1 : 0);
    const lines: Bones['lines'] = [];
    for (let i = 0; i < n; i++) {
      const pts: Pt[] = [[r.pick([-G, -12, 14]), r.pick([-G, -20, 0])]];
      const m = i === 0 ? (n === 1 ? 3 : r.int(2, 3)) : 1;
      for (let k = 0; k < m; k++) {
        const [x, y] = pts[pts.length - 1]!;
        let nx = 0;
        let ny = 0;
        do {
          nx = r.pick([-G, -14, 12, G]);
          ny = r.pick([-G, -12, 12, G]);
        } while (Math.hypot(nx - x, ny - y) < 38);
        pts.push([nx, ny]);
      }
      lines.push({ curve: true, pts });
    }
    return { lines, dots: r.next() < 0.4 ? [[r.pick([-34, 34]), r.pick([-34, 34])]] : [] };
  },
  /* 點與線：像星座一樣把幾個點連起來 */
  star(r) {
    const spots: Pt[] = [];
    const n = r.int(4, 5);
    while (spots.length < n) {
      const p: Pt = [r.pick([-36, -12, 12, 36]), r.pick([-38, -13, 13, 38])];
      if (!spots.some((q) => q[0] === p[0] && q[1] === p[1])) spots.push(p);
    }
    const lines = spots
      .slice(1)
      .map((p, i) => ({ curve: false, pts: [spots[r.next() < 0.75 ? i : r.int(0, i)]!, p] }));
    return { lines, dots: spots };
  },
};

/** 8 × 8 的格子裡哪些有筆畫 */
export function footprint(b: Bones): boolean[] {
  const on = new Array<boolean>(64).fill(false);
  const mark = ([x, y]: Pt) => {
    const i = Math.min(7, Math.max(0, Math.floor((x + 48) / 12)));
    const k = Math.min(7, Math.max(0, Math.floor((y + 48) / 12)));
    on[k * 8 + i] = true;
  };
  for (const l of b.lines)
    for (let i = 1; i < l.pts.length; i++) {
      const [a, c] = [l.pts[i - 1]!, l.pts[i]!];
      for (let t = 0; t <= 10; t++)
        mark([a[0] + ((c[0] - a[0]) * t) / 10, a[1] + ((c[1] - a[1]) * t) / 10]);
    }
  for (const p of b.dots) mark(p);
  for (const edge of b.solid?.edge ?? []) edge.forEach(mark);
  return on;
}
export const difference = (a: readonly boolean[], b: readonly boolean[]): number =>
  a.reduce((n, v, i) => n + (v === b[i] ? 0 : 1), 0);

export function makeAlphabet(d: Pick<GlyphDoc, 'style' | 'set' | 'seed'>): Alphabet {
  const out = new Map<string, Bones>();
  if (d.style === 'witch' || d.style === 'witchModern') {
    for (const c of lettersOf(d)) {
      const solid = witchGlyph(d.style === 'witch' ? 'archaic' : 'modern', c);
      if (solid) out.set(c, { lines: [], dots: [], solid });
    }
    return out;
  }
  const make = build[d.style];
  const prints: boolean[][] = [];
  const r = createRandom(`glyph-${d.style}-${d.set}-${d.seed}`);
  for (const c of lettersOf(d)) {
    let best: Bones | null = null;
    let score = -1;
    let print: boolean[] = [];
    /* 和其他字至少差 9 格；試很多次還找不到就用最不像的 */
    for (let i = 0; i < 160 && score < 9; i++) {
      const b = make(r);
      const f = footprint(b);
      const s = prints.reduce((m, p) => Math.min(m, difference(p, f)), 64);
      if (s > score) {
        score = s;
        best = b;
        print = f;
      }
    }
    out.set(c, best!);
    prints.push(print);
  }
  return out;
}

/** 骨架 → 圖元 */
export function glyphShapes(
  b: Bones,
  style: GlyphDoc['style'],
  color: string,
  weight = 1,
): Shape[] {
  if (b.solid) return [path(b.solid.d, { fill: color })];
  const w = 9 * weight;
  const out: Shape[] = [];
  for (const l of b.lines) {
    if (style === 'brush') out.push(path(brushLine(l.pts, w), { fill: color }));
    else if (style === 'wedge') {
      const [a, c] = [l.pts[0]!, l.pts[1]!];
      const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
      const [ux, uy] = [(c[0] - a[0]) / len, (c[1] - a[1]) / len];
      const s = 11 * weight;
      const at = (u: number, v: number): Pt => [a[0] + ux * u - uy * v, a[1] + uy * u + ux * v];
      out.push(
        path(
          polygon([
            at(-s * 0.4, -s),
            at(s * 0.1, 0),
            at(-s * 0.4, s),
            at(s * 1.1, 2 * weight),
            at(len, 0),
            at(s * 1.1, -2 * weight),
          ]),
          { fill: color },
        ),
      );
    } else
      out.push(
        path(l.curve ? smooth(l.pts, l.closed) : polygon(l.pts, false), {
          stroke: color,
          width: style === 'star' ? w * 0.45 : w,
          cap: style === 'rune' ? 'square' : 'round',
          join: 'round',
        }),
      );
  }
  for (const [x, y] of b.dots)
    out.push(circle(x, y, (style === 'star' ? 8.5 : 6.5) * weight, { fill: color }));
  return out;
}

/** 有粗細的一筆：起筆與中段粗、收筆尖 */
function brushLine(pts: readonly Pt[], w: number): string {
  /* 平滑後取樣 */
  const at = (i: number) => pts[Math.min(pts.length - 1, Math.max(0, i))]!;
  const line: Pt[] = [];
  const N = 12;
  for (let i = 0; i < pts.length - 1; i++)
    for (let k = 0; k < N; k++) {
      const t = k / N;
      const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      const f = (p: 0 | 1) =>
        0.5 *
        (2 * b[p] +
          (c[p] - a[p]) * t +
          (2 * a[p] - 5 * b[p] + 4 * c[p] - e[p]) * t * t +
          (3 * b[p] - a[p] - 3 * c[p] + e[p]) * t * t * t);
      line.push([f(0), f(1)]);
    }
  line.push(pts[pts.length - 1]!);
  const left: Pt[] = [];
  const right: Pt[] = [];
  line.forEach((p, i) => {
    const q = line[Math.min(line.length - 1, i + 1)]!;
    const o = line[Math.max(0, i - 1)]!;
    const a = Math.atan2(q[1] - o[1], q[0] - o[0]);
    const u = i / (line.length - 1);
    /* 筆尖斜 45 度：不同方向粗細不同 */
    const k =
      (0.45 + 0.75 * Math.abs(Math.sin(a - Math.PI / 4))) *
      Math.min(1, 0.55 + u * 5) *
      (1 - u ** 5 * 0.85);
    left.push([p[0] - (Math.sin(a) * w * k) / 1.6, p[1] + (Math.cos(a) * w * k) / 1.6]);
    right.unshift([p[0] + (Math.sin(a) * w * k) / 1.6, p[1] - (Math.cos(a) * w * k) / 1.6]);
  });
  return polygon([...left, ...right]);
}
