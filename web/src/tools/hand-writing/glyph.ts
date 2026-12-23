/**
 * 一個字 → 每個像素「什麼時候寫到」：把筆順的中心線對齊到字形的外框，每個有墨的像素歸給最近的那一筆，
 * 時間照它在那一筆的位置。所以任何字型都能用真正的筆順寫出來，筆畫的粗細、飛白都是字型原本的樣子。
 */
import type { Stroke } from '@/core/strokes';

export interface InkMap {
  w: number;
  h: number;
  /** 墨的濃淡 0～255 */
  ink: Uint8Array;
  /** 寫到的時間 0～1（這個字裡） */
  when: Float32Array;
  /** 筆尖走的路：時間、位置（像素）、是不是提著筆（移到下一筆） */
  path: { t: number; x: number; y: number; up: boolean }[];
  /** 筆畫總長（字框的倍數）與筆數，算要寫多久 */
  length: number;
  strokes: number;
}
const dist = (a: readonly number[], b: readonly number[]) =>
  Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!);

/** 提筆移動的時間佔多少（同樣距離的幾倍） */
const LIFT = 0.45;

export function inkMap(ink: Uint8Array, w: number, h: number, source: readonly Stroke[]): InkMap {
  let [x0, y0, x1, y1] = [w, h, -1, -1];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (ink[y * w + x]! > 40) {
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
      }
  const when = new Float32Array(w * h);
  if (x1 < 0 || !source.length)
    return {
      w,
      h,
      ink,
      when,
      path: [{ t: 0, x: w / 2, y: h / 2, up: true }],
      length: 0.4,
      strokes: 0,
    };
  /* 筆順的外框 → 字形的外框；中心線比筆畫的邊緣往內縮一點 */
  const all = source.flat();
  const [sx0, sx1] = [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0]))];
  const [sy0, sy1] = [Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))];
  const pad = Math.min(x1 - x0, y1 - y0) * 0.03;
  const spread = (v: number, a: number, b: number, c: number, d: number) =>
    b - a < 0.02 ? (c + d) / 2 : c + pad + ((v - a) / (b - a)) * Math.max(0, d - c - pad * 2);
  const strokes = source.map((s) =>
    s.map(([x, y]) => [spread(x, sx0, sx1, x0, x1), spread(y, sy0, sy1, y0, y1)] as const),
  );
  /* 每一筆切成密密的點，記下時間 */
  const step = Math.max(1.2, Math.max(w, h) / 90);
  const dots: number[] = [];
  const path: InkMap['path'] = [];
  let clock = 0;
  let written = 0;
  let last: readonly [number, number] | null = null;
  for (const s of strokes) {
    const head = s[0]!;
    if (last) {
      path.push({ t: clock, x: last[0], y: last[1], up: true });
      clock += dist(last, head) * LIFT + step * 3;
    }
    /* 點也要有一點時間 */
    const dot = s.reduce((a, p, i) => a + (i ? dist(p, s[i - 1]!) : 0), 0) < step * 2;
    const from = clock;
    for (let i = 0; i < s.length; i++) {
      const a = s[Math.max(0, i - 1)]!;
      const b = s[i]!;
      const len = dist(a, b);
      const n = Math.max(1, Math.ceil(len / step));
      for (let k = i ? 1 : 0; k <= (i ? n : 0); k++) {
        const u = i ? k / n : 0;
        const [x, y] = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
        dots.push(x, y, clock + len * u);
        path.push({ t: clock + len * u, x, y, up: false });
      }
      clock += len;
    }
    if (dot) clock = from + step * 5;
    written += clock - from;
    last = s.at(-1)!;
  }
  path.push({ t: clock, x: last![0], y: last![1], up: true });
  const total = Math.max(1, clock);
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const i = y * w + x;
      if (!ink[i]) continue;
      let best = Number.POSITIVE_INFINITY;
      let t = 0;
      for (let k = 0; k < dots.length; k += 3) {
        const d = (dots[k]! - x) ** 2 + (dots[k + 1]! - y) ** 2;
        if (d < best) [best, t] = [d, dots[k + 2]!];
      }
      when[i] = t / total;
    }
  /* 外框以外、很淡的邊緣也要在最後出現 */
  for (const p of path) p.t /= total;
  return { w, h, ink, when, path, length: written / Math.max(w, h), strokes: source.length };
}
/** 寫到 p（0～1）時的樣子：寫進 out（RGBA 的 A），soft 是筆尖前緣的柔和程度 */
export function inkAt(m: InkMap, p: number, out: Uint8ClampedArray, soft = 0.012): void {
  for (let i = 0; i < m.ink.length; i++) {
    const a = m.ink[i]!;
    out[i * 4 + 3] = a ? a * Math.max(0, Math.min(1, (p - m.when[i]!) / soft)) : 0;
  }
}
export function penAt(m: InkMap, p: number): { x: number; y: number; up: boolean } {
  const { path } = m;
  let lo = 0;
  let hi = path.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (path[mid]!.t < p) lo = mid + 1;
    else hi = mid;
  }
  const b = path[lo]!;
  const a = path[Math.max(0, lo - 1)]!;
  const u = b.t > a.t ? Math.max(0, Math.min(1, (p - a.t) / (b.t - a.t))) : 1;
  return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, up: a.up };
}
