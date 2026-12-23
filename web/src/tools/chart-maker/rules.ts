/**
 * 圖表的算法：刻度、進場的先後、曲線、方格的分配、區塊的排法、名次、貼上的表格。純函式，不畫圖。
 * 參考 EvilCharts（長條依序長出來的先後、曲線的種類）與 Arc UI（最大餘數、squarify、標籤推開）改寫。
 */
import { parseDelimited } from '@/core/csv';
import type { Pt } from '@/core/vector/kit';

export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const easeOut = (t: number): number => 1 - (1 - clamp(t, 0, 1)) ** 3;
export const easeInOut = (t: number): number => {
  const p = clamp(t, 0, 1);
  return p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2;
};

/* ---------- 刻度 ---------- */
export interface Scale {
  min: number;
  max: number;
  ticks: number[];
}
/** 整齊的刻度：間隔是 1、2、5 × 10 的次方 */
export function niceScale(lo: number, hi: number, count = 5, fixed = false): Scale {
  let a = Math.min(lo, hi);
  let b = Math.max(lo, hi);
  if (b - a < 1e-9) {
    b = a + (Math.abs(a) || 1);
    if (a < 0) [a, b] = [a * 2, 0];
  }
  const raw = (b - a) / count;
  const base = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((k) => k * base).find((k) => k >= raw * 0.999) ?? base * 10;
  const min = fixed ? a : Math.floor(a / step + 1e-9) * step;
  const max = fixed ? b : Math.ceil(b / step - 1e-9) * step;
  const ticks: number[] = [];
  for (let k = Math.ceil(min / step - 1e-9); k * step <= max + step * 1e-6; k++)
    ticks.push(Number((k * step).toPrecision(12)));
  return { min, max, ticks };
}
/** 折線的範圍：數字都擠在上面時不從 0 開始 */
export const lineFloor = (lo: number, hi: number): number =>
  lo > 0 && lo > hi * 0.6 ? lo : Math.min(0, lo);

/** 1,234.5：小數最多 digits 位 */
export const formatNumber = (v: number, digits: number): string => {
  const r = Number(v.toFixed(digits));
  return (Object.is(r, -0) ? 0 : r).toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  });
};

/* ---------- 進場的先後 ---------- */
export const ORDERS = ['forward', 'backward', 'center', 'edges', 'together'] as const;
export type Order = (typeof ORDERS)[number];
/** 第 i 個在 0～1 的哪裡開始（0 最早） */
export function orderAt(i: number, n: number, order: Order): number {
  if (n < 2 || order === 'together') return 0;
  const x = i / (n - 1);
  if (order === 'backward') return 1 - x;
  if (order === 'center') return Math.abs(x - 0.5) * 2;
  if (order === 'edges') return 1 - Math.abs(x - 0.5) * 2;
  return x;
}
/** 第 i 個現在長到多少（p：整段進場的 0～1） */
export function grown(i: number, n: number, p: number, order: Order): number {
  if (p >= 1) return 1;
  const span = order === 'together' ? 1 : 0.5;
  return easeOut((p - orderAt(i, n, order) * (1 - span)) / span);
}
/** 由左到右揭開的範圍（0～1），折線與面積用 */
export function revealRanges(p: number, order: Order): [number, number][] {
  const q = clamp(p, 0, 1);
  if (order === 'backward') return [[1 - q, 1]];
  if (order === 'center') return [[0.5 - q / 2, 0.5 + q / 2]];
  if (order === 'edges')
    return [
      [0, q / 2],
      [1 - q / 2, 1],
    ];
  return [[0, order === 'together' ? 1 : q]];
}

/* ---------- 曲線 ---------- */
export const CURVES = ['linear', 'smooth', 'step', 'bump'] as const;
export type Curve = (typeof CURVES)[number];
/** 每一點的斜率：不會衝過頭（單調三次，Fritsch–Carlson） */
function slopes(p: readonly Pt[]): number[] {
  const n = p.length;
  const d = p.slice(1).map((b, i) => (b[1] - p[i]![1]) / (b[0] - p[i]![0] || 1));
  return p.map((_, i) => {
    if (i === 0) return d[0] ?? 0;
    if (i === n - 1) return d[n - 2] ?? 0;
    const [a, b] = [d[i - 1]!, d[i]!];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
}
const f = (v: number) => Math.round(v * 100) / 100 || 0;
/** 經過每一點的線（不含開頭的 M） */
export function curveTo(p: readonly Pt[], curve: Curve): string {
  const m = curve === 'smooth' ? slopes(p) : [];
  let d = '';
  for (let i = 1; i < p.length; i++) {
    const [ax, ay] = p[i - 1]!;
    const [bx, by] = p[i]!;
    const mid = (ax + bx) / 2;
    const h = (bx - ax) / 3;
    if (curve === 'step') d += `H${f(mid)}V${f(by)}H${f(bx)}`;
    else if (curve === 'bump') d += `C${f(mid)} ${f(ay)} ${f(mid)} ${f(by)} ${f(bx)} ${f(by)}`;
    else if (curve === 'smooth')
      d += `C${f(ax + h)} ${f(ay + m[i - 1]! * h)} ${f(bx - h)} ${f(by - m[i]! * h)} ${f(bx)} ${f(by)}`;
    else d += `L${f(bx)} ${f(by)}`;
  }
  return d;
}
/** 曲線在 x 的高度；不在範圍裡回傳 null */
export function curveY(p: readonly Pt[], curve: Curve, x: number): number | null {
  const i = p.findIndex((q, k) => k > 0 && x >= p[k - 1]![0] - 1e-6 && x <= q[0] + 1e-6);
  if (i < 1) return null;
  const [ax, ay] = p[i - 1]!;
  const [bx, by] = p[i]!;
  const t = clamp((x - ax) / (bx - ax || 1), 0, 1);
  if (curve === 'step') return t < 0.5 ? ay : by;
  if (curve === 'linear') return lerp(ay, by, t);
  const cubic = (a: number, b: number, c: number, e: number, u: number) =>
    (1 - u) ** 3 * a + 3 * (1 - u) ** 2 * u * b + 3 * (1 - u) * u * u * c + u ** 3 * e;
  if (curve === 'smooth') {
    const m = slopes(p);
    const h = (bx - ax) / 3;
    return cubic(ay, ay + m[i - 1]! * h, by - m[i]! * h, by, t);
  }
  let [lo, hi] = [0, 1];
  for (let k = 0; k < 24; k++) {
    const u = (lo + hi) / 2;
    if (cubic(0, 0.5, 0.5, 1, u) < t) lo = u;
    else hi = u;
  }
  return cubic(ay, ay, by, by, lo);
}
/** 有空格的一列 → 連續的幾段（空格就斷開） */
export function segments(p: readonly (Pt | null)[]): Pt[][] {
  const out: Pt[][] = [];
  let open = false;
  for (const q of p) {
    if (!q) open = false;
    else if (open) out.at(-1)!.push(q);
    else {
      out.push([q]);
      open = true;
    }
  }
  return out;
}

/* ---------- 方格、區塊、名次、標籤 ---------- */
/** 把 cells 格照比例分給每一項，加起來剛好（最大餘數） */
export function allocate(values: readonly number[], cells: number): number[] {
  const v = values.map((x) => Math.max(0, x));
  const total = v.reduce((a, b) => a + b, 0);
  if (total <= 0) return v.map(() => 0);
  const exact = v.map((x) => (x / total) * cells);
  const out = exact.map(Math.floor);
  let left = cells - out.reduce((a, b) => a + b, 0);
  const order = exact
    .map((x, i) => [x - Math.floor(x), i] as const)
    .sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (const [, i] of order) {
    if (left <= 0) break;
    out[i]!++;
    left--;
  }
  return out;
}
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** 面積照比例的方塊（squarify：盡量接近正方形）；0 的給空的方塊 */
export function squarify(values: readonly number[], box: Box): Box[] {
  const out = values.map((): Box => ({ x: box.x + box.w, y: box.y + box.h, w: 0, h: 0 }));
  const list = values
    .map((v, i) => ({ v: Math.max(0, v), i }))
    .filter((a) => a.v > 0)
    .sort((a, b) => b.v - a.v || a.i - b.i);
  const total = list.reduce((s, a) => s + a.v, 0);
  if (!total) return out;
  const k = (box.w * box.h) / total;
  let { x, y, w, h } = box;
  const worst = (row: readonly number[], side: number) => {
    const sum = row.reduce((a, b) => a + b, 0);
    return Math.max(
      (side * side * Math.max(...row)) / (sum * sum),
      (sum * sum) / (side * side * Math.min(...row)),
    );
  };
  for (let i = 0; i < list.length; ) {
    const side = Math.min(w, h);
    const row = [list[i]!.v * k];
    let j = i + 1;
    while (j < list.length && worst([...row, list[j]!.v * k], side) <= worst(row, side))
      row.push(list[j++]!.v * k);
    const thick = row.reduce((a, b) => a + b, 0) / side;
    let at = w >= h ? y : x;
    for (let q = i; q < j; q++) {
      const long = row[q - i]! / thick;
      out[list[q]!.i] = w >= h ? { x, y: at, w: thick, h: long } : { x: at, y, w: long, h: thick };
      at += long;
    }
    if (w >= h) [x, w] = [x + thick, w - thick];
    else [y, h] = [y + thick, h - thick];
    i = j;
  }
  return out;
}
/** 名次（0 是最大；一樣大時照原本的順序） */
export function ranks(values: readonly number[]): number[] {
  const out: number[] = [];
  values
    .map((v, i) => [v, i] as const)
    .sort((a, b) => b[0] - a[0] || a[1] - b[1])
    .forEach(([, i], k) => {
      out[i] = k;
    });
  return out;
}
/** 超車時慢慢換位置：往前看一小段時間裡名次的平均 */
export function smoothRanks(valuesAt: (t: number) => number[], t: number, window = 0.4): number[] {
  const N = 12;
  const sum = valuesAt(t).map(() => 0);
  for (let k = 0; k < N; k++)
    ranks(valuesAt(Math.max(0, t - (window * k) / (N - 1)))).forEach((r, i) => {
      sum[i]! += r / N;
    });
  return sum;
}
/** 把想放在同一個高度的字推開到不重疊（保持順序、留在範圍裡） */
export function spread(wanted: readonly number[], gap: number, lo: number, hi: number): number[] {
  const order = wanted.map((y, i) => [y, i] as const).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const g = Math.min(gap, order.length > 1 ? (hi - lo) / (order.length - 1) : gap);
  const y = order.map((o) => clamp(o[0], lo, hi));
  for (let i = 1; i < y.length; i++) y[i] = Math.max(y[i]!, y[i - 1]! + g);
  const over = (y.at(-1) ?? 0) - hi;
  if (over > 0) {
    y[y.length - 1] = hi;
    for (let i = y.length - 2; i >= 0; i--) y[i] = Math.min(y[i]!, y[i + 1]! - g);
  }
  const out: number[] = [];
  order.forEach((o, k) => {
    out[o[1]] = y[k]!;
  });
  return out;
}

/* ---------- 表格的文字 ---------- */
/** 「1,234」「５０％」「$20」→ 數字；空白或不是數字回傳 null */
export function parseValue(raw: string): number | null {
  const t = raw
    .normalize('NFKC')
    .replace(/[,\s%$¥€£]/g, '')
    .replace(/^[−–—]/, '-');
  if (!t) return null;
  const v = Number(t);
  return Number.isFinite(v) ? clamp(v, -1e12, 1e12) : null;
}
export interface Grid {
  cols: string[];
  rows: { name: string; values: (number | null)[] }[];
}
/**
 * 貼上的表格：第一列是欄位的名稱、第一欄是每一列的名稱（年份這種數字也是名稱）。
 * 第一列的數字格都是數字時（沒有標題列）自己取名；整張只有一欄時照第幾筆取名。
 */
export function parseGrid(raw: string, maxRows: number, maxCols: number): Grid | null {
  const table = parseDelimited(raw.replace(/，/g, ','), { quotes: true }).filter((r) =>
    r.some((c) => c.trim()),
  );
  if (!table.length) return null;
  const width = Math.max(...table.map((r) => r.length));
  const first = width > 1 ? 1 : 0;
  const cells = table[0]!.slice(first);
  const header = table.length > 1 && cells.some((c) => c.trim() && parseValue(c) === null);
  const body = (header ? table.slice(1) : table).slice(0, maxRows);
  const n = Math.min(maxCols, width - first);
  if (!body.length || n < 1) return null;
  return {
    cols: Array.from(
      { length: n },
      (_, i) => (header ? (cells[i] ?? '').trim() : '') || `數列 ${i + 1}`,
    ),
    rows: body.map((r, i) => ({
      name: (first ? (r[0] ?? '').trim() : '') || `第 ${i + 1} 筆`,
      values: Array.from({ length: n }, (_, k) => parseValue(r[first + k] ?? '')),
    })),
  };
}
