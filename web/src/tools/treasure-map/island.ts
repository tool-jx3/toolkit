/** 島的形狀與撕開的邊（純計算） */
import { createRandom, type Pt } from '@/core/vector/kit';
import { H, type MapDoc, PIECES, W } from './model';

export const CENTER: Pt = [W / 2, 440];
/** 海岸線：一圈半徑，疊幾層不同粗細的起伏 */
export function coast(d: Pick<MapDoc, 'seed' | 'rough' | 'land'>, grow = 0): Pt[] {
  const r = createRandom(`island-${d.seed}`);
  const waves = Array.from({ length: 7 }, (_, i) => ({
    n: i < 3 ? i + 2 : 5 + i * 3 + r.int(0, 2),
    at: r.range(0, Math.PI * 2),
    size:
      i < 3
        ? r.range(0.05, 0.13) * (0.35 + d.rough / 70)
        : (r.range(0.03, 0.07) * d.rough) / 100 / (1 + (i - 3) * 0.35),
  }));
  const N = 120;
  const base = d.land / 100;
  return Array.from({ length: N }, (_, i) => {
    const a = (i * Math.PI * 2) / N;
    const k = waves.reduce((s, w) => s + Math.sin(a * w.n + w.at) * w.size, 1) * base;
    return [
      Math.max(60, Math.min(W - 60, CENTER[0] + Math.cos(a) * (430 * k + grow))),
      Math.max(118, Math.min(H - 118, CENTER[1] + Math.sin(a) * (300 * k + grow))),
    ] as const;
  });
}
export function inside(p: Pt, poly: readonly Pt[]): boolean {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[i]!;
    const [bx, by] = poly[j]!;
    if (ay > p[1] !== by > p[1] && p[0] < ((bx - ax) * (p[1] - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
}
export const gapTo = (p: Pt, poly: readonly Pt[]): number =>
  Math.min(...poly.map(([x, y]) => Math.hypot(x - p[0], y - p[1])));

/** 紙的破邊：沿著四邊走，往裡面缺一點 */
export function ragged(seed: number, depth: number): Pt[] {
  const r = createRandom(`edge-${seed}`);
  const out: Pt[] = [];
  const side = (n: number, at: (t: number, inn: number) => Pt) => {
    let deep = depth * 0.5;
    for (let i = 0; i < n; i++) {
      deep = Math.min(depth, Math.max(1, deep + r.signed() * depth * 0.35));
      out.push(at(i / n, deep));
    }
  };
  side(56, (t, i) => [t * W, i]);
  side(40, (t, i) => [W - i, t * H]);
  side(56, (t, i) => [W - t * W, H - i]);
  side(40, (t, i) => [i, H - t * H]);
  return out;
}
/** 一條撕開的線（兩端固定，相鄰的兩片用同一條） */
function tear(a: Pt, b: Pt, key: string): Pt[] {
  const r = createRandom(key);
  const n = Math.max(6, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 17));
  const [nx, ny] = [-(b[1] - a[1]), b[0] - a[0]];
  const len = Math.hypot(nx, ny) || 1;
  const swing = r.range(-26, 26);
  return Array.from({ length: n + 1 }, (_, i): Pt => {
    const t = i / n;
    const off = i === 0 || i === n ? 0 : Math.sin(t * Math.PI) * swing + r.signed() * 9;
    return [
      a[0] + (b[0] - a[0]) * t + (nx / len) * off,
      a[1] + (b[1] - a[1]) * t + (ny / len) * off,
    ];
  });
}
/** 每一片的外形；相鄰的邊完全一樣 */
export function piecesOf(d: Pick<MapDoc, 'seed' | 'pieces'>): Pt[][] {
  const [cols, rows] = PIECES[d.pieces];
  const r = createRandom(`pieces-${d.seed}-${d.pieces}`);
  const far = 40;
  const knots = Array.from({ length: rows + 1 }, (_, y) =>
    Array.from({ length: cols + 1 }, (_, x): Pt => {
      const inX = x > 0 && x < cols;
      const inY = y > 0 && y < rows;
      return [
        inX ? (W * x) / cols + r.range(-46, 46) : x ? W + far : -far,
        inY ? (H * y) / rows + r.range(-40, 40) : y ? H + far : -far,
      ];
    }),
  );
  const flat = (
    x: number,
    y: number,
    x2: number,
    y2: number,
    inner: boolean,
    key: string,
  ): Pt[] => {
    const [a, b] = [knots[y]![x]!, knots[y2]![x2]!];
    return inner ? tear(a, b, `tear-${d.seed}-${d.pieces}-${key}`) : [a, b];
  };
  const across = (x: number, y: number) => flat(x, y, x + 1, y, y > 0 && y < rows, `h${x}-${y}`);
  const down = (x: number, y: number) => flat(x, y, x, y + 1, x > 0 && x < cols, `v${x}-${y}`);
  return Array.from({ length: cols * rows }, (_, i) => {
    const [x, y] = [i % cols, Math.floor(i / cols)];
    return [
      ...across(x, y).slice(0, -1),
      ...down(x + 1, y).slice(0, -1),
      ...across(x, y + 1)
        .reverse()
        .slice(0, -1),
      ...down(x, y).reverse().slice(0, -1),
    ];
  });
}
