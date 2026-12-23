/** 把一張圖切成好幾塊凸多邊形（純計算；座標是圖的 px） */
import { createRandom, type Pt } from '@/core/vector/kit';

export type Poly = Pt[];
export const CUTS = [
  'grid',
  'brick',
  'triangle',
  'hex',
  'shard',
  'strip',
  'radial',
  'custom',
] as const;
export type Cut = (typeof CUTS)[number];
export interface CutSpec {
  cut: Cut;
  cols: number;
  rows: number;
  count: number;
  angle: number;
  seed: number;
  /** 自己畫的切線，座標 0～1000 */
  lines: readonly { x1: number; y1: number; x2: number; y2: number }[];
}

/** 留下 a·x + b·y ≤ c 的那一邊 */
export function clipHalf(poly: Poly, a: number, b: number, c: number): Poly {
  const out: Poly = [];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length]!;
    const [dp, dq] = [a * p[0] + b * p[1] - c, a * q[0] + b * q[1] - c];
    if (dp <= 0) out.push(p);
    if (dp < 0 !== dq < 0 && dp !== dq) {
      const t = dp / (dp - dq);
      if (t > 0 && t < 1) out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  });
  return out;
}
export const area = (p: Poly): number =>
  Math.abs(
    p.reduce((s, a, i) => {
      const b = p[(i + 1) % p.length]!;
      return s + a[0] * b[1] - b[0] * a[1];
    }, 0) / 2,
  );
export function centre(p: Poly): Pt {
  let [x, y, s] = [0, 0, 0];
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length]!;
    const k = a[0] * b[1] - b[0] * a[1];
    x += (a[0] + b[0]) * k;
    y += (a[1] + b[1]) * k;
    s += k;
  });
  return s ? [x / (3 * s), y / (3 * s)] : (p[0] ?? [0, 0]);
}
/** 一條通過整張圖的線把碰到的每一塊切成兩塊 */
function split(polys: Poly[], x1: number, y1: number, x2: number, y2: number): Poly[] {
  const [a, b] = [y2 - y1, x1 - x2];
  if (!a && !b) return polys;
  const c = a * x1 + b * y1;
  return polys.flatMap((p) => [clipHalf(p, a, b, c), clipHalf(p, -a, -b, -c)]);
}
const box = (x: number, y: number, w: number, h: number): Poly => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];
function hexes(w: number, h: number, cols: number): Poly[] {
  const r = w / (cols * Math.sqrt(3));
  const [dx, dy] = [r * Math.sqrt(3), r * 1.5];
  const out: Poly[] = [];
  for (let j = 0; j * dy < h + r; j++)
    for (let i = 0; i * dx <= w + dx / 2; i++) {
      const cx = i * dx + (j % 2 ? 0 : dx / 2);
      let p: Poly = Array.from({ length: 6 }, (_, k) => {
        const a = ((60 * k - 90) * Math.PI) / 180;
        return [cx + r * Math.cos(a), j * dy + r * Math.sin(a)] as const;
      });
      p = clipHalf(clipHalf(clipHalf(clipHalf(p, 1, 0, w), -1, 0, 0), 0, 1, h), 0, -1, 0);
      out.push(p);
    }
  return out;
}
function shards(w: number, h: number, n: number, seed: number): Poly[] {
  const r = createRandom(`shard-${seed}`);
  let pts: Pt[] = Array.from({ length: n }, () => [r.range(0, w), r.range(0, h)] as const);
  const cells = () =>
    pts.map((p, i) => {
      let c = box(0, 0, w, h);
      pts.forEach((q, j) => {
        if (i === j) return;
        c = clipHalf(
          c,
          q[0] - p[0],
          q[1] - p[1],
          (q[0] ** 2 + q[1] ** 2 - p[0] ** 2 - p[1] ** 2) / 2,
        );
      });
      return c;
    });
  /* 往每一塊的中心靠一次，大小才不會差太多 */
  pts = cells().map((c, i) => {
    const m = centre(c);
    return [(pts[i]![0] + m[0]) / 2, (pts[i]![1] + m[1]) / 2] as const;
  });
  return cells();
}

export function cutPolys(w: number, h: number, s: CutSpec): Poly[] {
  const full = box(0, 0, w, h);
  let out: Poly[] = [full];
  if (s.cut === 'grid' || s.cut === 'triangle' || s.cut === 'brick') {
    const [cw, ch] = [w / s.cols, h / s.rows];
    out = [];
    for (let j = 0; j < s.rows; j++) {
      if (s.cut === 'brick' && j % 2) {
        for (let i = 0; i <= s.cols; i++) {
          const x = Math.max(0, (i - 0.5) * cw);
          out.push(box(x, j * ch, Math.min(w, (i + 0.5) * cw) - x, ch));
        }
        continue;
      }
      for (let i = 0; i < s.cols; i++) {
        const [a, b, c, d] = box(i * cw, j * ch, cw, ch) as [Pt, Pt, Pt, Pt];
        if (s.cut !== 'triangle') out.push([a, b, c, d]);
        else if ((i + j) % 2) out.push([a, b, d], [b, c, d]);
        else out.push([a, b, c], [a, c, d]);
      }
    }
  } else if (s.cut === 'hex') out = hexes(w, h, s.cols);
  else if (s.cut === 'shard') out = shards(w, h, s.count, s.seed);
  else if (s.cut === 'strip') {
    const t = (s.angle * Math.PI) / 180;
    const [nx, ny] = [Math.cos(t), Math.sin(t)];
    const all = full.map(([x, y]) => x * nx + y * ny);
    const [lo, hi] = [Math.min(...all), Math.max(...all)];
    out = Array.from({ length: s.count }, (_, i) => {
      const at = (k: number) => lo + ((hi - lo) * k) / s.count;
      return clipHalf(clipHalf(full, nx, ny, at(i + 1)), -nx, -ny, -at(i));
    });
  } else if (s.cut === 'radial') {
    const n = Math.max(3, s.count);
    const at = (i: number) => (((360 * i) / n + s.angle) * Math.PI) / 180;
    const [cx, cy] = [w / 2, h / 2];
    out = Array.from({ length: n }, (_, i) => {
      const [a, b] = [at(i), at(i + 1)];
      /* 在 a 的順時針、b 的逆時針那一邊 */
      const one = clipHalf(full, Math.sin(a), -Math.cos(a), Math.sin(a) * cx - Math.cos(a) * cy);
      return clipHalf(one, -Math.sin(b), Math.cos(b), -Math.sin(b) * cx + Math.cos(b) * cy);
    });
  } else
    for (const l of s.lines)
      out = split(out, (l.x1 * w) / 1000, (l.y1 * h) / 1000, (l.x2 * w) / 1000, (l.y2 * h) / 1000);
  /* 太小的碎屑不要 */
  return out.filter((p) => p.length > 2 && area(p) > (w * h) / 20000);
}

export const inside = (p: Poly, x: number, y: number): boolean => {
  let side = 0;
  return p.every((a, i) => {
    const b = p[(i + 1) % p.length]!;
    const k = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
    if (!k) return true;
    if (!side) side = Math.sign(k);
    return Math.sign(k) === side;
  });
};
/** 圖的透明度（縮小過的格子）；null＝不透明 */
export interface AlphaGrid {
  cols: number;
  rows: number;
  /** 0～255 */
  data: ArrayLike<number>;
}
export interface Panel {
  poly: Poly;
  /** 編號寫在這裡 */
  at: Pt;
  /** 那一點離最近的邊多遠（編號不可以比這個大太多） */
  room: number;
}
const roomAt = (p: Poly, [x, y]: Pt): number =>
  Math.min(
    ...p.map((a, i) => {
      const b = p[(i + 1) % p.length]!;
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const l = Math.hypot(dx, dy);
      return l ? Math.abs(dx * (y - a[1]) - dy * (x - a[0])) / l : Number.POSITIVE_INFINITY;
    }),
  );
/** 只留下有圖的那些塊，編號放在看得見的部分中間；照由上到下、由左到右排 */
export function panelsOf(
  w: number,
  h: number,
  polys: readonly Poly[],
  grid: AlphaGrid | null,
): Panel[] {
  const out: Panel[] = [];
  for (const poly of polys) {
    let at = centre(poly);
    if (grid) {
      const seen: Pt[] = [];
      let all = 0;
      for (let j = 0; j < grid.rows; j++)
        for (let i = 0; i < grid.cols; i++) {
          const [x, y] = [((i + 0.5) * w) / grid.cols, ((j + 0.5) * h) / grid.rows];
          if (!inside(poly, x, y)) continue;
          all++;
          if (grid.data[j * grid.cols + i]! > 100) seen.push([x, y]);
        }
      if (seen.length < Math.max(2, all * 0.02)) continue;
      const m: Pt = [
        seen.reduce((s, p) => s + p[0], 0) / seen.length,
        seen.reduce((s, p) => s + p[1], 0) / seen.length,
      ];
      at = seen.reduce((a, b) =>
        (b[0] - m[0]) ** 2 + (b[1] - m[1]) ** 2 < (a[0] - m[0]) ** 2 + (a[1] - m[1]) ** 2 ? b : a,
      );
    }
    out.push({ poly, at, room: roomAt(poly, at) });
  }
  const band = h / 40;
  return out.sort((a, b) => {
    const [p, q] = [centre(a.poly), centre(b.poly)];
    return Math.abs(p[1] - q[1]) > band ? p[1] - q[1] : p[0] - q[0];
  });
}
