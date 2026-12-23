/** 數字 → 走法（純計算）：每個數字照數字鍵盤的方向走一步，碰到邊就彈回來 */
export type Pt = readonly [number, number];
export const FOLDS = ['d3', 'd4', 'd5', 'd6', 'd8', 'mirror', 'quad', 's3', 's6'] as const;
export type Fold = (typeof FOLDS)[number];
/** 每個數字往哪裡走；5 與 0 不走 */
export const STEP: Readonly<Record<string, Pt>> = {
  1: [-1, 1],
  2: [0, 1],
  3: [1, 1],
  4: [-1, 0],
  6: [1, 0],
  7: [-1, -1],
  8: [0, -1],
  9: [1, -1],
};
export interface Field {
  /** 可以走的範圍（格） */
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  start: Pt;
}
/** 走的那一塊（其他的是翻過去或轉過去的） */
export const fieldOf = (f: Fold): Field =>
  f === 'mirror'
    ? { x0: 0, x1: 4, y0: -4, y1: 4, start: [2, 0] }
    : f === 'quad'
      ? { x0: 0, x1: 4, y0: -4, y1: 0, start: [2, -2] }
      : f[0] === 's'
        ? { x0: -2, x1: 2, y0: -5, y1: -1, start: [0, -3] }
        : { x0: 0, x1: 3, y0: -5, y1: -1, start: [1, -3] };
export interface Segment {
  a: Pt;
  b: Pt;
  /** 第幾次走過這一段（從 1 開始） */
  pass: number;
}
export interface Walk {
  /** 一筆一筆的線（數字 0 之後重新起筆） */
  strokes: Pt[][];
  segments: Segment[];
  /** 5 的實心點 */
  dots: Pt[];
  /** 0 的空心圈 */
  rings: Pt[];
  end: Pt;
  /** 每個數字走完之後的位置（解答用） */
  at: Pt[];
}
export const MAX_DIGITS = 24;
/** 不是數字的字換成三位數（字碼除以 1000 的餘數） */
export function toDigits(t: string): string {
  return [...t.normalize('NFKC')]
    .filter((c) => !/[\s\-_/.,:：，。・]/.test(c))
    .map((c) => (/\d/.test(c) ? c : String(c.codePointAt(0)! % 1000).padStart(3, '0')))
    .join('')
    .slice(0, MAX_DIGITS);
}
export function walk(digits: string, fold: Fold): Walk {
  const f = fieldOf(fold);
  let [x, y] = f.start;
  const strokes: Pt[][] = [[[x, y]]];
  const segments: Segment[] = [];
  const passes = new Map<string, number>();
  const dots: Pt[] = [];
  const rings: Pt[] = [];
  const at: Pt[] = [];
  for (const c of digits) {
    if (c === '5') dots.push([x, y]);
    else if (c === '0') {
      rings.push([x, y]);
      [x, y] = f.start;
      strokes.push([[x, y]]);
    } else {
      let [dx, dy] = STEP[c]!;
      if (x + dx < f.x0 || x + dx > f.x1) dx = -dx;
      if (y + dy < f.y0 || y + dy > f.y1) dy = -dy;
      const a: Pt = [x, y];
      x += dx;
      y += dy;
      const key = [`${a[0]},${a[1]}`, `${x},${y}`].sort().join('|');
      const pass = (passes.get(key) ?? 0) + 1;
      passes.set(key, pass);
      segments.push({ a, b: [x, y], pass });
      strokes.at(-1)!.push([x, y]);
    }
    at.push([x, y]);
  }
  return { strokes: strokes.filter((s) => s.length > 1), segments, dots, rings, end: [x, y], at };
}
/** 出題用：很像但不一樣的數字 */
export function lookalikes(digits: string, n: number, next: () => number): string[] {
  const out = new Set<string>();
  const pick = (k: number) => Math.min(k - 1, Math.floor(next() * k));
  for (let i = 0; i < 400 && out.size < n; i++) {
    const c = [...digits];
    if (!c.length) break;
    const p = pick(c.length);
    if (next() < 0.45 && c.length > 1) {
      const q = p ? p - 1 : 1;
      [c[p], c[q]] = [c[q]!, c[p]!];
    } else c[p] = String((Number(c[p]) + 1 + pick(9)) % 10);
    const v = c.join('');
    if (v !== digits) out.add(v);
  }
  return [...out];
}
