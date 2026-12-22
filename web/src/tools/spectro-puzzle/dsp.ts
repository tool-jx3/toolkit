/**
 * 把一張灰階的圖變成聲音：每一列是一個頻率的正弦波，亮的地方大聲、暗的地方小聲；用頻譜圖看就會看到那張圖。
 * 做法參考 alexadam/img-encode（MIT）的「一列一個頻率、一欄一小段時間」；
 * 遞迴的正弦波、欄與欄之間的漸變、亂數相位（不會一開頭就爆音）、蓋在上面的聲音與「看不看得清楚」的檢查是本站寫的。
 */
import { fftInPlace } from '@/core/audio/analysis';
import { createRandom } from '@/core/timeline/random';

export const RATE = 44100;
export const SCALES = ['linear', 'log'] as const;
export type Scale = (typeof SCALES)[number];

/** 灰階的圖：第 0 列在最上面（頻率最高），0＝沒有聲音、1＝最大聲 */
export interface Mask {
  cols: number;
  rows: number;
  data: Float32Array;
}

export interface Band {
  low: number;
  high: number;
  scale: Scale;
}

/** 第 row 列（可以是小數）的頻率 */
export function rowHz(row: number, rows: number, b: Band): number {
  const t = 1 - (row + 0.5) / rows;
  return b.scale === 'log' ? b.low * (b.high / b.low) ** t : b.low + (b.high - b.low) * t;
}

const peakOf = (x: Float32Array): number => {
  let p = 0;
  for (const v of x) p = Math.max(p, Math.abs(v));
  return p;
};
const scaleBy = (x: Float32Array, k: number): void => {
  for (let i = 0; i < x.length; i++) x[i] = (x[i] as number) * k;
};

/** 圖的聲音（最大 1） */
export function maskSound(m: Mask, b: Band, seconds: number, seed = 1): Float32Array {
  const n = Math.max(1, Math.round(seconds * RATE));
  const out = new Float32Array(n);
  const rnd = createRandom(seed);
  const step = n / m.cols;
  for (let r = 0; r < m.rows; r++) {
    const w = (2 * Math.PI * rowHz(r, m.rows, b)) / RATE;
    const phase = rnd.next() * Math.PI * 2;
    const at = (c: number) => (c < 0 || c >= m.cols ? 0 : (m.data[r * m.cols + c] as number));
    const [cw, sw] = [Math.cos(w), Math.sin(w)];
    /* 每一段從欄的中心到下一欄的中心，音量直線變化 */
    for (let c = -1; c < m.cols; c++) {
      const [a0, a1] = [at(c), at(c + 1)];
      if (a0 <= 0 && a1 <= 0) continue;
      const from = Math.max(0, Math.round((c + 0.5) * step));
      const to = Math.min(n, Math.round((c + 1.5) * step));
      let x = Math.cos(w * from + phase);
      let y = Math.sin(w * from + phase);
      const len = to - from || 1;
      for (let i = from; i < to; i++) {
        out[i] = (out[i] as number) + y * (a0 + ((a1 - a0) * (i - from)) / len);
        const nx = x * cw - y * sw;
        y = x * sw + y * cw;
        x = nx;
      }
    }
  }
  const p = peakOf(out);
  if (p > 0) scaleBy(out, 1 / p);
  return out;
}

export interface RenderInput {
  mask: Mask;
  band: Band;
  /** 圖佔幾秒 */
  seconds: number;
  /** 圖的前、後各留幾秒 */
  lead: number;
  tail: number;
  /** 圖的音量 0～100 */
  level: number;
  /** 蓋在上面的聲音（單聲道、RATE）；loop：太短就循環，不然用它的長度 */
  cover: Float32Array | null;
  coverLevel: number;
  loop: boolean;
}

/** 整段成品；回傳圖從第幾秒開始 */
export function renderPuzzle(p: RenderInput): Float32Array {
  const picture = Math.round((p.lead + p.seconds + p.tail) * RATE);
  const n = p.cover && !p.loop ? Math.max(picture, p.cover.length) : picture;
  const out = new Float32Array(n);
  const sound = maskSound(p.mask, p.band, p.seconds);
  const k = (p.level / 100) ** 2;
  const from = Math.round(p.lead * RATE);
  for (let i = 0; i < sound.length; i++) out[from + i] = (sound[i] as number) * k;
  if (p.cover?.length && p.coverLevel > 0) {
    const g = ((p.coverLevel / 100) ** 2 * 0.9) / Math.max(0.02, peakOf(p.cover));
    const m = p.cover.length;
    for (let i = 0; i < n; i++) {
      if (!p.loop && i >= m) break;
      out[i] = (out[i] as number) + (p.cover[i % m] as number) * g;
    }
  }
  /* 頭尾淡入淡出，不會「啪」一聲 */
  const fade = Math.min(Math.round(0.03 * RATE), n >> 1);
  for (let i = 0; i < fade; i++) {
    out[i] = ((out[i] as number) * i) / fade;
    out[n - 1 - i] = ((out[n - 1 - i] as number) * i) / fade;
  }
  const top = peakOf(out);
  if (top > 0.89) scaleBy(out, 0.89 / top);
  return out;
}

/* ---------- 頻譜圖 ---------- */

export const FFT = 2048;
/** 畫面上的頻譜圖（像素） */
export const VIEW_COLS = 1200;
export const VIEW_ROWS = 480;

export interface Spectrogram {
  cols: number;
  /** 頻率格數（FFT 的一半） */
  bins: number;
  /** 分貝（0 是最大聲的地方），cols × bins，第 0 格是最低的頻率 */
  db: Float32Array;
}

export function spectrogram(x: Float32Array, cols: number): Spectrogram {
  const bins = FFT / 2;
  const db = new Float32Array(cols * bins);
  const re = new Float64Array(FFT);
  const im = new Float64Array(FFT);
  const win = Float64Array.from(
    { length: FFT },
    (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (FFT - 1)),
  );
  let top = 1e-9;
  for (let c = 0; c < cols; c++) {
    const from = Math.round(((c + 0.5) * x.length) / cols) - FFT / 2;
    for (let i = 0; i < FFT; i++) {
      re[i] = (x[from + i] ?? 0) * (win[i] as number);
      im[i] = 0;
    }
    fftInPlace(re, im);
    for (let b = 0; b < bins; b++) {
      const v = Math.hypot(re[b] as number, im[b] as number);
      db[c * bins + b] = v;
      if (v > top) top = v;
    }
  }
  for (let i = 0; i < db.length; i++) db[i] = 20 * Math.log10((db[i] as number) / top + 1e-6);
  return { cols, bins, db };
}

/** 圖亮的地方比暗的地方大聲多少分貝（中位數相減）；太少就看不出來 */
export function clarity(
  s: Spectrogram,
  p: Pick<RenderInput, 'mask' | 'band' | 'lead' | 'seconds'>,
  total: number,
): number {
  const ink: number[] = [];
  const blank: number[] = [];
  for (let c = 0; c < s.cols; c++) {
    const t = ((c + 0.5) / s.cols) * total;
    const mc = Math.floor(((t - p.lead) / p.seconds) * p.mask.cols);
    if (mc < 0 || mc >= p.mask.cols) continue;
    for (let r = 0; r < p.mask.rows; r += 2) {
      const v = p.mask.data[r * p.mask.cols + mc] as number;
      const b = Math.round((rowHz(r, p.mask.rows, p.band) / RATE) * FFT);
      const db = s.db[c * s.bins + b] ?? -120;
      if (v > 0.7) ink.push(db);
      else if (v < 0.05) blank.push(db);
    }
  }
  const mid = (a: number[]) => a.sort((x, y) => x - y)[a.length >> 1] ?? -120;
  return ink.length && blank.length ? mid(ink) - mid(blank) : 0;
}

/** 深藍到黃白的色階：0～1 → [r, g, b] */
const STOPS = [
  [8, 8, 20],
  [44, 20, 86],
  [132, 32, 107],
  [221, 73, 72],
  [252, 159, 52],
  [252, 253, 191],
] as const;
export function heat(v: number): [number, number, number] {
  const t = Math.min(0.9999, Math.max(0, v)) * (STOPS.length - 1);
  const i = Math.floor(t);
  const [a, b] = [STOPS[i] as readonly number[], STOPS[i + 1] as readonly number[]];
  return [0, 1, 2].map((k) =>
    Math.round((a[k] as number) + ((b[k] as number) - (a[k] as number)) * (t - i)),
  ) as [number, number, number];
}

/** 畫成 RGBA（height 列，最上面是 maxHz）；floor：多少分貝以下是黑的 */
export function paintSpectrogram(
  s: Spectrogram,
  height: number,
  maxHz: number,
  floor: number,
): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(s.cols * height * 4);
  const lut = Array.from({ length: 256 }, (_, i) => heat(i / 255));
  for (let y = 0; y < height; y++) {
    const hi = ((1 - y / height) * maxHz * FFT) / RATE;
    const lo = ((1 - (y + 1) / height) * maxHz * FFT) / RATE;
    const b0 = Math.min(s.bins - 1, Math.max(0, Math.floor(lo)));
    const b1 = Math.min(s.bins - 1, Math.max(b0, Math.ceil(hi) - 1));
    for (let c = 0; c < s.cols; c++) {
      let v = -200;
      for (let b = b0; b <= b1; b++) v = Math.max(v, s.db[c * s.bins + b] as number);
      const q = Math.round(Math.min(1, Math.max(0, 1 + v / -floor)) * 255);
      const rgb = lut[q] as [number, number, number];
      const o = (y * s.cols + c) * 4;
      out[o] = rgb[0];
      out[o + 1] = rgb[1];
      out[o + 2] = rgb[2];
      out[o + 3] = 255;
    }
  }
  return out;
}
