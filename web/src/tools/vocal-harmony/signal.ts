/** 訊號處理的小零件：平滑、降取樣、濾波、音量跟隨。一律 Float32Array，直接改的會寫明 */

export const RATE = 48000;
/** 分析的一格＝10 毫秒 */
export const HOP_SECONDS = 0.01;
export const HOP = 480;

export function median(list: ArrayLike<number>): number {
  const s = Float64Array.from(list).sort();
  return s.length ? (s[s.length >> 1] as number) : 0;
}

/** 高斯平滑（頭尾用最邊邊的值補） */
export function smooth(a: ArrayLike<number>, sigma: number): Float32Array<ArrayBuffer> {
  const n = a.length;
  const r = Math.ceil(sigma * 3);
  const w: number[] = [];
  let sum = 0;
  for (let i = -r; i <= r; i++) {
    const v = Math.exp((-i * i) / (2 * sigma * sigma));
    w.push(v);
    sum += v;
  }
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let j = -r; j <= r; j++) {
      const at = i + j < 0 ? 0 : i + j >= n ? n - 1 : i + j;
      s += (a[at] as number) * (w[j + r] as number);
    }
    out[i] = s / sum;
  }
  return out;
}

/** 降取樣到大約 target Hz（每 k 個取平均） */
export function decimate(x: Float32Array, target: number): { y: Float32Array; rate: number } {
  const k = Math.max(1, Math.floor(RATE / target));
  const y = new Float32Array(Math.floor(x.length / k));
  for (let i = 0; i < y.length; i++) {
    let s = 0;
    for (let j = 0; j < k; j++) s += x[i * k + j] as number;
    y[i] = s / k;
  }
  return { y, rate: RATE / k };
}

/** 每一格的平均功率 */
export function framePower(x: Float32Array, frames: number): Float32Array<ArrayBuffer> {
  const p = new Float32Array(frames);
  for (let i = 0; i < frames; i++) {
    let s = 0;
    const end = Math.min(x.length, (i + 1) * HOP);
    for (let j = i * HOP; j < end; j++) s += (x[j] as number) ** 2;
    p[i] = s / HOP;
  }
  return p;
}

/** 每一格一個倍率，中間直線補上，乘到 x（直接改） */
export function applyGain(x: Float32Array, gain: ArrayLike<number>): void {
  const last = gain.length - 1;
  for (let i = 0; i < x.length; i++) {
    const p = Math.max(0, i / HOP - 0.5);
    const a = Math.min(last, Math.floor(p));
    const g = gain[a] as number;
    const h = gain[Math.min(last, a + 1)] as number;
    x[i] = (x[i] as number) * (g + (h - g) * (p - a));
  }
}

export type FilterKind = 'highpass' | 'lowpass' | 'bandpass' | 'peaking' | 'highshelf';
/** 二階濾波（RBJ Audio EQ Cookbook），直接改 x */
export function filter(
  x: Float32Array,
  kind: FilterKind,
  freq: number,
  { q = Math.SQRT1_2, gain = 0 }: { q?: number; gain?: number } = {},
): Float32Array {
  const w = (2 * Math.PI * Math.min(freq, RATE * 0.45)) / RATE;
  const cos = Math.cos(w);
  const alpha = Math.sin(w) / (2 * q);
  const A = 10 ** (gain / 40);
  let b: [number, number, number];
  let a: [number, number, number] = [1 + alpha, -2 * cos, 1 - alpha];
  if (kind === 'highpass') b = [(1 + cos) / 2, -(1 + cos), (1 + cos) / 2];
  else if (kind === 'lowpass') b = [(1 - cos) / 2, 1 - cos, (1 - cos) / 2];
  else if (kind === 'bandpass') b = [alpha, 0, -alpha];
  else if (kind === 'peaking') {
    b = [1 + alpha * A, -2 * cos, 1 - alpha * A];
    a = [1 + alpha / A, -2 * cos, 1 - alpha / A];
  } else {
    const s = 2 * Math.sqrt(A) * alpha;
    const [up, down] = [A + 1, A - 1];
    b = [A * (up + down * cos + s), -2 * A * (down + up * cos), A * (up + down * cos - s)];
    a = [up - down * cos + s, 2 * (down - up * cos), up - down * cos - s];
  }
  const [b0, b1, b2, a1, a2] = [b[0] / a[0], b[1] / a[0], b[2] / a[0], a[1] / a[0], a[2] / a[0]];
  let [x1, x2, y1, y2] = [0, 0, 0, 0];
  for (let i = 0; i < x.length; i++) {
    const v = x[i] as number;
    const y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = v;
    y2 = y1;
    y1 = Math.abs(y) < 1e-20 ? 0 : y;
    x[i] = y;
  }
  return x;
}

/** 音量跟隨器：變大時跟得快（attack 秒）、變小時慢慢放（release 秒） */
export function follower(attack: number, release: number): (v: number) => number {
  const up = Math.exp(-1 / (RATE * attack));
  const down = Math.exp(-1 / (RATE * release));
  let e = 0;
  return (v) => {
    const k = v > e ? up : down;
    e = k * e + (1 - k) * v;
    return e;
  };
}
