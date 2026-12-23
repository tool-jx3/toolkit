/**
 * core/barcode：從圖片或鏡頭的一格畫面讀 EAN-13 條碼（書的 ISBN 條碼）。純計算，不靠瀏覽器的 BarcodeDetector（Safari、Firefox 沒有）。
 *
 * 做法：在畫面上拉一條直線取亮度，找黑白的邊（用鄰近的平均當門檻，邊的位置內插到小數），
 * 每一個黑條起頭的 59 段（3＋24＋5＋24＋3）當成一個候選，照比例對 95 個單位寬；檢查碼對了才算。
 * 換不同的角度與位置重試，所以條碼歪、直放、上下顛倒都讀得到。
 */

/** 每個數字左半（奇同位）四段的寬度；右半的寬度相同，偶同位是反過來 */
const WIDTHS: readonly (readonly number[])[] = [
  [3, 2, 1, 1],
  [2, 2, 2, 1],
  [2, 1, 2, 2],
  [1, 4, 1, 1],
  [1, 1, 3, 2],
  [1, 2, 3, 1],
  [1, 1, 1, 4],
  [1, 3, 1, 2],
  [1, 2, 1, 3],
  [3, 1, 1, 2],
];
/** 第一個數字藏在左半六個數字的奇偶裡（1＝偶同位） */
const PARITY: readonly string[] = [
  '000000',
  '001011',
  '001101',
  '001110',
  '010011',
  '011001',
  '011100',
  '010101',
  '010110',
  '011010',
];
const SEGMENTS = 59;
const MODULES = 95;

/** EAN-13 的檢查碼對不對（13 個數字） */
export function ean13Valid(code: string): boolean {
  if (!/^\d{13}$/.test(code)) return false;
  let sum = 0;
  for (let i = 0; i < 13; i++) sum += Number(code[i]) * (i % 2 ? 3 : 1);
  return sum % 10 === 0;
}

/** 13 個數字 → 95 個單位（1＝黑）；給測試與畫條碼用 */
export function ean13Modules(code: string): string {
  if (!ean13Valid(code)) throw new Error('EAN-13 的數字不對');
  const bars = (w: readonly number[], black: boolean) =>
    w.map((n, i) => ((i % 2 === 0) === black ? '1' : '0').repeat(n)).join('');
  const parity = PARITY[Number(code[0])]!;
  let out = '101';
  for (let i = 0; i < 6; i++) {
    const w = WIDTHS[Number(code[i + 1])]!;
    out += bars(parity[i] === '1' ? [...w].reverse() : w, false);
  }
  out += '01010';
  for (let i = 7; i < 13; i++) out += bars(WIDTHS[Number(code[i])]!, true);
  return `${out}101`;
}

/** 一條線上黑白交界的位置（內插到小數），開頭與結尾也算；first：第一段是不是黑的 */
function edgesOf(line: Float32Array, win: number): { at: number[]; first: boolean } | null {
  const n = line.length;
  let lo = Number.POSITIVE_INFINITY;
  let hi = Number.NEGATIVE_INFINITY;
  const sum = new Float64Array(n + 1);
  const square = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) {
    const v = line[i]!;
    sum[i + 1] = sum[i]! + v;
    square[i + 1] = square[i]! + v * v;
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  if (hi - lo < 24) return null;
  /* 空白的地方亮度都一樣：門檻壓低，才不會被雜訊切碎；有黑白條的地方不壓，邊的位置才準 */
  const range = hi - lo;
  const diff = (i: number) => {
    const a = Math.max(0, i - win);
    const b = Math.min(n, i + win + 1);
    const mean = (sum[b]! - sum[a]!) / (b - a);
    const flat = (square[b]! - square[a]!) / (b - a) - mean * mean < (range * 0.12) ** 2;
    return line[i]! - (flat ? mean - range * 0.12 : mean);
  };
  const at = [0];
  let prev = diff(0);
  const first = prev < 0;
  for (let i = 1; i < n; i++) {
    const d = diff(i);
    if (d < 0 !== prev < 0) at.push(i - 1 + prev / (prev - d) + 0.5);
    prev = d;
  }
  at.push(n);
  return { at, first };
}

function digitAt(
  at: readonly number[],
  from: number,
  mod: number,
): { digit: number; even: boolean; error: number } | null {
  const total = at[from + 4]! - at[from]!;
  if (Math.abs(total / mod - 7) > 1.6) return null;
  const w = [0, 1, 2, 3].map((k) => ((at[from + k + 1]! - at[from + k]!) * 7) / total);
  let best = { digit: -1, even: false, error: 1.7 };
  for (let d = 0; d < 10; d++)
    for (const even of [false, true]) {
      let error = 0;
      for (let k = 0; k < 4; k++) error += Math.abs(w[k]! - WIDTHS[d]![even ? 3 - k : k]!);
      if (error < best.error) best = { digit: d, even, error };
    }
  return best.digit < 0 ? null : best;
}

function decodeEdges(
  at: readonly number[],
  first: boolean,
  accept: (code: string) => boolean,
): string | null {
  for (let i = first ? 0 : 1; i + SEGMENTS < at.length; i += 2) {
    const mod = (at[i + SEGMENTS]! - at[i]!) / MODULES;
    if (mod < 0.8) continue;
    /* 條碼左邊要留白（剛好切在畫面邊緣的也算） */
    if (i > 1 && at[i]! - at[i - 1]! < mod * 4) continue;
    const one = (k: number) => Math.abs((at[i + k + 1]! - at[i + k]!) / mod - 1) < 0.75;
    if (![0, 1, 2, 27, 28, 29, 30, 31, 56, 57, 58].every(one)) continue;
    let digits = '';
    let parity = '';
    let ok = true;
    for (let k = 0; ok && k < 12; k++) {
      const d = digitAt(at, i + (k < 6 ? 3 + k * 4 : 32 + (k - 6) * 4), mod);
      if (!d || (k >= 6 && d.even)) ok = false;
      else {
        digits += d.digit;
        if (k < 6) parity += d.even ? '1' : '0';
      }
    }
    if (!ok) continue;
    const head = PARITY.indexOf(parity);
    const code = `${head}${digits}`;
    if (head >= 0 && ean13Valid(code) && accept(code)) return code;
  }
  return null;
}

/** 一條亮度（0～255）→ 條碼的 13 個數字；兩個方向都試 */
export function decodeEan13Line(
  line: Float32Array,
  accept: (code: string) => boolean = () => true,
): string | null {
  for (const part of [8, 24]) {
    const e = edgesOf(line, Math.max(6, Math.round(line.length / part / 2)));
    if (!e || e.at.length <= SEGMENTS) continue;
    const n = line.length;
    const code =
      decodeEdges(e.at, e.first, accept) ??
      decodeEdges(
        e.at.map((v) => n - v).reverse(),
        /* 段數是奇數時頭尾同色 */
        (e.at.length - 1) % 2 === 1 ? e.first : !e.first,
        accept,
      );
    if (code) return code;
  }
  return null;
}

export interface PixelImage {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

export interface BarcodeOptions {
  /** 不要的條碼跳過繼續找（例：只要 978、979 開頭的） */
  accept?: (code: string) => boolean;
  /** 少試幾條線（鏡頭的每一格用） */
  quick?: boolean;
}

/** 圖片 → 條碼的 13 個數字；讀不到時 null */
export function decodeEan13(
  { data, width, height }: PixelImage,
  { accept, quick = false }: BarcodeOptions = {},
): string | null {
  const gray = (x: number, y: number): number => {
    const x0 = Math.min(width - 1, Math.max(0, Math.floor(x)));
    const y0 = Math.min(height - 1, Math.max(0, Math.floor(y)));
    const x1 = Math.min(width - 1, x0 + 1);
    const y1 = Math.min(height - 1, y0 + 1);
    const fx = Math.min(1, Math.max(0, x - x0));
    const fy = Math.min(1, Math.max(0, y - y0));
    const at = (a: number, b: number) => {
      const i = (b * width + a) * 4;
      return data[i]! * 0.299 + data[i + 1]! * 0.587 + data[i + 2]! * 0.114;
    };
    return (
      (at(x0, y0) * (1 - fx) + at(x1, y0) * fx) * (1 - fy) +
      (at(x0, y1) * (1 - fx) + at(x1, y1) * fx) * fy
    );
  };
  const angles = quick ? [0, 90, 12, -12] : [0, 90, 10, -10, 20, -20, 35, -35, 55, -55, 70, -70];
  const steps = quick ? 7 : 25;
  for (const deg of angles) {
    const a = (deg * Math.PI) / 180;
    const [dx, dy] = [Math.cos(a), Math.sin(a)];
    /* 線垂直方向上能移動多遠 */
    const reach = (Math.abs(dy) * width + Math.abs(dx) * height) / 2;
    for (let s = 0; s < steps; s++) {
      /* 從正中央往兩邊試 */
      const off = ((s % 2 ? 1 : -1) * Math.ceil(s / 2) * reach * 0.94) / Math.ceil(steps / 2);
      const cx = width / 2 - dy * off;
      const cy = height / 2 + dx * off;
      const span = (c: number, d: number, size: number): [number, number] => {
        if (Math.abs(d) < 1e-6) return c >= 0 && c < size ? [-1e9, 1e9] : [0, 0];
        const [p, q] = [(0 - c) / d, (size - 1 - c) / d];
        return [Math.min(p, q), Math.max(p, q)];
      };
      const [ax, bx] = span(cx, dx, width);
      const [ay, by] = span(cy, dy, height);
      const from = Math.max(ax, ay);
      const to = Math.min(bx, by);
      const n = Math.floor(to - from);
      if (n < MODULES) continue;
      const line = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const [x, y] = [cx + dx * (from + i), cy + dy * (from + i)];
        /* 和線垂直的三點平均，壓掉雜訊 */
        line[i] =
          (gray(x, y) + gray(x - dy * 1.5, y + dx * 1.5) + gray(x + dy * 1.5, y - dx * 1.5)) / 3;
      }
      const code = decodeEan13Line(line, accept);
      if (code) return code;
    }
  }
  return null;
}
