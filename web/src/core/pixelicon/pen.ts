/** 28 × 28 的像素圖示怎麼畫：形狀描一圈外框、上三階的顏色（左上亮、右下暗）、點一個高光 */
import { type Mask, maskKit } from '@/core/pixel/masks';
import { code, EMPTY, INK, type Ramp, rampOf, type Step, stepOf } from './ramps';

export const N = 28;
export const CELLS = N * N;
export const kit = maskKit(N);
const { empty, or, and, sub, shift, grow, flipX, from } = kit;
/** 橢圓；圓心在一格正中間時，上下左右不會只突出一格 */
export function ell(cx: number, cy: number, rx: number, ry = rx, deg = 0): Mask {
  let [a, b] = [rx + 0.25, ry + 0.25];
  if (!deg && Number.isInteger(cx) && Number.isInteger(cy) && a >= 2 && b >= 2) {
    b = Math.max(b, Math.floor(b) / Math.sqrt(1 - 1 / (a * a)) + 0.01);
    a = Math.max(a, Math.floor(a) / Math.sqrt(1 - 1 / (b * b)) + 0.01);
  }
  return kit.ell(cx, cy, a, b, deg);
}
/** 左右對稱的中線（第 13、14 格中間） */
export const MID = 13.5;
export const flip = (m: Mask): Mask => flipX(m, MID);
/** 畫半邊，另一邊照鏡子 */
export const sym = (m: Mask): Mask => or(m, flip(m));
/** 圓角方塊：四角各切掉 r 階 */
export const box = (x: number, y: number, w: number, h: number, r = 1): Mask =>
  from((i, j) => {
    const dx = Math.min(i - x, x + w - 1 - i);
    const dy = Math.min(j - y, y + h - 1 - j);
    return dx >= 0 && dy >= 0 && dx + dy >= r;
  });
/** 去掉最外面 n 圈 */
export function erode(m: Mask, n = 1): Mask {
  let out = m;
  for (let i = 0; i < n; i++) {
    const a = out;
    out = from(
      (x, y) =>
        !!a[y * N + x] &&
        x > 0 &&
        y > 0 &&
        x < N - 1 &&
        y < N - 1 &&
        !!a[y * N + x - 1] &&
        !!a[y * N + x + 1] &&
        !!a[(y - 1) * N + x] &&
        !!a[(y + 1) * N + x],
    );
  }
  return out;
}

export interface PartOptions {
  /** 右下的影子幾格寬 */
  s?: number;
  /** 左上的亮邊幾格寬 */
  l?: number;
  /** 高光：0 沒有、1 一點、2 一小撇 */
  g?: 0 | 1 | 2;
  /** 不描外框 */
  bare?: boolean;
  /** 最右下再深一階 */
  deep?: boolean;
}

/** 照明暗上色：本色、右下影子、左上亮邊、高光 */
export function shade(
  cells: Uint8Array,
  m: Mask,
  ramp: Ramp,
  { s = 2, l = 1, g = 2, deep }: PartOptions = {},
): void {
  const put = (a: Mask, c: number) => {
    for (let i = 0; i < CELLS; i++) if (a[i]) cells[i] = c;
  };
  put(m, code(ramp));
  const dark = s ? sub(m, shift(m, -s, -s)) : empty();
  put(dark, code(ramp, 2));
  if (deep) put(sub(m, shift(m, -1, -1)), code(ramp, 3));
  if (l) put(sub(m, shift(m, l, l), dark), code(ramp, 0));
  if (!g) return;
  /* 高光放在離左上角最近、裡面一圈的那一格 */
  const inner = erode(m);
  let best = -1;
  let low = 999;
  for (let i = 0; i < CELLS; i++) {
    if (!inner[i] || dark[i]) continue;
    const v = (i % N) + Math.floor(i / N) * 1.1;
    if (v < low) {
      low = v;
      best = i;
    }
  }
  if (best < 0) return;
  const white = code('cream', 0);
  cells[best] = white;
  if (g === 2) {
    if (inner[best + 1] && !dark[best + 1]) cells[best + 1] = white;
    if (inner[best + N] && !dark[best + N]) cells[best + N] = white;
  }
}

/** 一格一格的字圖用的記號：每個字對到一種顏色 */
export type Legend = Record<string, readonly [Ramp, Step?] | 'ink' | 'clear'>;

export class Pen {
  readonly cells = new Uint8Array(CELLS);
  /** 有外框的零件：蓋在前面畫好的東西上 */
  o(m: Mask, ramp: Ramp, options: PartOptions = {}): this {
    if (!options.bare) this.k(sub(grow(m), m));
    shade(this.cells, m, ramp, options);
    return this;
  }
  /** 平塗，沒有外框 */
  f(m: Mask, ramp: Ramp, step: Step = 1): this {
    return this.put(m, code(ramp, step));
  }
  /** 只塗在已經有顏色的地方（花紋不會跑出去） */
  on(m: Mask, ramp: Ramp, step: Step = 1): this {
    const c = code(ramp, step);
    for (let i = 0; i < CELLS; i++) if (m[i] && this.cells[i]! > INK) this.cells[i] = c;
    return this;
  }
  /** 花紋：塗上去，但影子的地方跟著深一階、亮的地方跟著亮一階 */
  tone(m: Mask, ramp: Ramp): this {
    for (let i = 0; i < CELLS; i++) {
      const c = this.cells[i]!;
      if (m[i] && rampOf(c)) this.cells[i] = code(ramp, stepOf(c));
    }
    return this;
  }
  /** 外框的顏色 */
  k(m: Mask): this {
    return this.put(m, INK);
  }
  clear(m: Mask): this {
    return this.put(m, EMPTY);
  }
  /** 一點一點：x, y, x, y… */
  d(ramp: Ramp | 'ink', step: Step, ...p: number[]): this {
    const c = ramp === 'ink' ? INK : code(ramp, step);
    for (let i = 0; i + 1 < p.length; i += 2) {
      const [x, y] = [p[i]!, p[i + 1]!];
      if (x >= 0 && x < N && y >= 0 && y < N) this.cells[y * N + x] = c;
    }
    return this;
  }
  /** 用字母畫的小圖，左上角在 (x, y)；沒寫在 legend 的字跳過 */
  a(x: number, y: number, rows: readonly string[], legend: Legend): this {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const c = legend[row[i]!];
        if (!c) continue;
        if (c === 'ink') this.d('ink', 0, x + i, y + j);
        else if (c === 'clear') this.cells[(y + j) * N + x + i] = EMPTY;
        else this.d(c[0], c[1] ?? 1, x + i, y + j);
      }
    });
    return this;
  }
  mask(): Mask {
    return this.cells.map((v) => (v ? 1 : 0));
  }
  private put(m: Mask, c: number): this {
    for (let i = 0; i < CELLS; i++) if (m[i]) this.cells[i] = c;
    return this;
  }
}
/** 只留在另一個形狀裡的部分 */
export const within = and;

/** 可愛的臉：兩隻眼睛、嘴巴、腮紅；y 是眼睛最上面一格，gap 是眼睛離中線幾格 */
export function face(
  p: Pen,
  y: number,
  gap = 4,
  {
    mouth = 'w',
    blush = true,
    big = false,
    cx = MID,
  }: {
    mouth?: 'w' | 'smile' | 'o' | 'flat' | 'none' | 'fang';
    blush?: boolean;
    big?: boolean;
    cx?: number;
  } = {},
): Pen {
  const [l, r] = [Math.floor(cx) - gap, Math.ceil(cx) + gap];
  p.d('ink', 0, l, y, l, y + 1, r, y, r, y + 1);
  if (big)
    p.d('ink', 0, l - 1, y, l - 1, y + 1, r + 1, y, r + 1, y + 1).d('cream', 0, l - 1, y, r, y);
  if (blush) p.d('pink', 1, l - 2, y + 2, l - 1, y + 2, r + 1, y + 2, r + 2, y + 2);
  const [a, b] = [Math.floor(cx), Math.ceil(cx)];
  if (mouth === 'w')
    p.d('ink', 0, a - 2, y + 2, a - 1, y + 3, a, y + 2, b, y + 2, b + 1, y + 3, b + 2, y + 2);
  if (mouth === 'smile') p.d('ink', 0, a - 1, y + 2, b + 1, y + 2, a, y + 3, b, y + 3);
  if (mouth === 'o') p.d('ink', 0, a, y + 2, b, y + 2, a, y + 3, b, y + 3);
  if (mouth === 'flat') p.d('ink', 0, a, y + 3, b, y + 3);
  if (mouth === 'fang')
    p.d('ink', 0, a - 2, y + 3, a - 1, y + 3, a, y + 3, b, y + 3, b + 1, y + 3, b + 2, y + 3).d(
      'cream',
      0,
      a - 1,
      y + 4,
      b + 1,
      y + 4,
    );
  return p;
}
