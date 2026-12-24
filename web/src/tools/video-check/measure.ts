/** 每一格量幾個數字（純計算）：和前一格差多少、多亮、什麼顏色。切鏡頭與挑問題都靠這一份，不用再看一次影片。 */

/** 量的時候縮到長邊這麼大：夠看出動作，也夠快 */
export const GRID = 96;
/** 直方圖：亮度、藍黃、紅綠各 12 格 */
export const BINS = 12;
export const HIST = BINS * 3;
/** 小塊的邊長（格子）：只有嘴巴在動時，整張平均看不出來，要看差最多的那一塊 */
const BLOCK = 8;
/** 差最多的那一塊平均差不到這麼多，就當成同一張（壓縮的雜訊也會有一點點差） */
const HELD = 1.4;

export interface Measures {
  /** 量的格子大小 */
  gridWidth: number;
  gridHeight: number;
  count: number;
  /** 每一格開始的時間（秒） */
  times: Float64Array;
  /** 最後一格結束的時間 */
  end: number;
  luma: Float32Array;
  /** 藍黃、紅綠的平均（−128～128） */
  cb: Float32Array;
  cr: Float32Array;
  /** 全白、全黑的像素占多少（0～1） */
  bright: Float32Array;
  dark: Float32Array;
  /** 和前一格、前兩格、前三格的差別（0～1，直方圖和像素合在一起） */
  diff1: Float32Array;
  diff2: Float32Array;
  diff3: Float32Array;
  /** 和前一格的像素平均差、差最多的那一塊（0～255） */
  move: Float32Array;
  block: Float32Array;
  /** 1＝和停住的那一格還是同一張（和停住時比，不是和前一格比：慢慢移動的鏡頭每一格都只差一點點） */
  hold: Float32Array;
  hist: Float32Array;
  /** 上、下、左、右的黑邊（占畫面的 0～1） */
  bars: readonly [number, number, number, number];
  /** 頭尾兩格的差別（動圖接不接得起來） */
  loop: number;
  /** 有透明的像素占多少 */
  clear: number;
  /** 用跳的取樣，不是每一格都看 */
  rough: boolean;
}

interface Frame {
  y: Float32Array;
  hist: Float32Array;
}
const soft = (hist: Float32Array, base: number, v: number, w: number) => {
  /* 分給相鄰的兩格：亮度差一點點時不會整批跳到下一格 */
  const p = Math.min(BINS - 1.001, Math.max(0, (v / 256) * BINS - 0.5));
  const i = Math.floor(p);
  const f = p - i;
  hist[base + i]! += w * (1 - f);
  hist[base + i + 1]! += w * f;
};
/** 直方圖差多少（0＝一樣，1＝完全不同） */
export function histDiff(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < HIST; i++) s += Math.abs(a[i]! - b[i]!);
  return s / 6;
}
const pixelDiff = (a: Float32Array, b: Float32Array): number => {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += Math.abs(a[i]! - b[i]!);
  return s / a.length;
};
const mixDiff = (hist: number, move: number): number =>
  hist * 0.55 + Math.min(1, (move / 255) * 4) * 0.45;
const frameDiff = (a: Frame, b: Frame): number =>
  mixDiff(histDiff(a.hist, b.hist), pixelDiff(a.y, b.y));

/** 一格一格餵進來 */
export class Meter {
  readonly width: number;
  readonly height: number;
  private readonly list: Record<
    | 'times'
    | 'luma'
    | 'cb'
    | 'cr'
    | 'bright'
    | 'dark'
    | 'diff1'
    | 'diff2'
    | 'diff3'
    | 'move'
    | 'block'
    | 'hold'
    | 'hist',
    number[]
  > = {
    times: [],
    luma: [],
    cb: [],
    cr: [],
    bright: [],
    dark: [],
    diff1: [],
    diff2: [],
    diff3: [],
    move: [],
    block: [],
    hold: [],
    hist: [],
  };
  private readonly past: Frame[] = [];
  private first: Frame | null = null;
  private anchor: Frame | null = null;
  private readonly rowMax: Float32Array;
  private readonly colMax: Float32Array;
  private clear = 0;
  constructor(videoWidth: number, videoHeight: number) {
    const k = GRID / Math.max(videoWidth, videoHeight, 1);
    this.width = Math.max(BLOCK, Math.round(videoWidth * k));
    this.height = Math.max(BLOCK, Math.round(videoHeight * k));
    this.rowMax = new Float32Array(this.height);
    this.colMax = new Float32Array(this.width);
  }
  add(rgba: Uint8ClampedArray, time: number): void {
    const { width: w, height: h, list } = this;
    const n = w * h;
    const y = new Float32Array(n);
    const hist = new Float32Array(HIST);
    const unit = 1 / n;
    let [sy, sb, sr, bright, dark, clear] = [0, 0, 0, 0, 0, 0];
    for (let i = 0, p = 0; i < n; i++, p += 4) {
      const a = rgba[p + 3]! / 255;
      if (a < 0.98) clear++;
      const r = rgba[p]! * a;
      const g = rgba[p + 1]! * a;
      const b = rgba[p + 2]! * a;
      const l = 0.299 * r + 0.587 * g + 0.114 * b;
      const cb = (b - l) * 0.564;
      const cr = (r - l) * 0.713;
      y[i] = l;
      sy += l;
      sb += cb;
      sr += cr;
      if (l >= 249) bright++;
      else if (l <= 6) dark++;
      soft(hist, 0, l, unit);
      soft(hist, BINS, cb + 128, unit);
      soft(hist, BINS * 2, cr + 128, unit);
      const row = (i / w) | 0;
      const col = i - row * w;
      if (l > this.rowMax[row]!) this.rowMax[row] = l;
      if (l > this.colMax[col]!) this.colMax[col] = l;
    }
    const now: Frame = { y, hist };
    this.first ??= now;
    const [a, b, c] = [this.past.at(-1), this.past.at(-2), this.past.at(-3)];
    const move = a ? pixelDiff(a.y, y) : 0;
    list.times.push(time);
    list.luma.push(sy * unit);
    list.cb.push(sb * unit);
    list.cr.push(sr * unit);
    list.bright.push(bright * unit);
    list.dark.push(dark * unit);
    list.move.push(move);
    list.block.push(a ? this.worstBlock(a.y, y) : 0);
    const held = !!this.anchor && this.worstBlock(this.anchor.y, y) < HELD;
    list.hold.push(held ? 1 : 0);
    if (!held) this.anchor = now;
    list.diff1.push(a ? mixDiff(histDiff(a.hist, hist), move) : 0);
    list.diff2.push(b ? frameDiff(b, now) : 0);
    list.diff3.push(c ? frameDiff(c, now) : 0);
    for (const v of hist) list.hist.push(v);
    this.clear = Math.max(this.clear, clear * unit);
    this.past.push(now);
    if (this.past.length > 3) this.past.shift();
  }
  private worstBlock(a: Float32Array, b: Float32Array): number {
    const { width: w, height: h } = this;
    let worst = 0;
    for (let y0 = 0; y0 < h; y0 += BLOCK)
      for (let x0 = 0; x0 < w; x0 += BLOCK) {
        let s = 0;
        let n = 0;
        for (let y = y0; y < Math.min(h, y0 + BLOCK); y++)
          for (let x = x0; x < Math.min(w, x0 + BLOCK); x++) {
            s += Math.abs(a[y * w + x]! - b[y * w + x]!);
            n++;
          }
        if (s / n > worst) worst = s / n;
      }
    return worst;
  }
  finish(end: number, rough = false): Measures {
    const { list } = this;
    const f = (v: number[]) => Float32Array.from(v);
    const last = this.past.at(-1);
    return {
      gridWidth: this.width,
      gridHeight: this.height,
      count: list.times.length,
      times: Float64Array.from(list.times),
      end: Math.max(end, list.times.at(-1) ?? 0),
      luma: f(list.luma),
      cb: f(list.cb),
      cr: f(list.cr),
      bright: f(list.bright),
      dark: f(list.dark),
      diff1: f(list.diff1),
      diff2: f(list.diff2),
      diff3: f(list.diff3),
      move: f(list.move),
      block: f(list.block),
      hold: f(list.hold),
      hist: f(list.hist),
      bars: [
        edge(this.rowMax, false),
        edge(this.rowMax, true),
        edge(this.colMax, false),
        edge(this.colMax, true),
      ],
      loop: this.first && last ? frameDiff(this.first, last) : 0,
      clear: this.clear,
      rough,
    };
  }
}
/** 從頭到尾都是黑的那幾排占多少；整張都黑時不算黑邊 */
function edge(max: Float32Array, fromEnd: boolean): number {
  let n = 0;
  while (n < max.length && max[fromEnd ? max.length - 1 - n : n]! < 20) n++;
  return n >= max.length / 2 ? 0 : n / max.length;
}

/** 那個時間顯示的是第幾格 */
export function frameAt(times: ArrayLike<number>, t: number): number {
  let lo = 0;
  let hi = times.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (times[mid]! <= t + 1e-4) lo = mid;
    else hi = mid - 1;
  }
  return Math.max(0, lo);
}
export function median(list: ArrayLike<number>): number {
  const s = Array.from(list).sort((a, b) => a - b);
  return s.length ? s[s.length >> 1]! : 0;
}
/** 從時間算出每秒幾格；間隔不固定時 even 是 false */
export function rateOf(m: Pick<Measures, 'times' | 'end' | 'count'>): {
  fps: number;
  even: boolean;
} {
  if (m.count < 2) return { fps: 0, even: true };
  const gaps = Array.from({ length: m.count - 1 }, (_, i) => m.times[i + 1]! - m.times[i]!);
  const mid = median(gaps);
  if (!(mid > 0)) return { fps: 0, even: true };
  /* 掉的格不算進去；WebM 的時間只到毫秒，取中間那些的平均比較準 */
  const near = gaps.filter((g) => g > mid * 0.75 && g < mid * 1.25);
  const fps = near.length / near.reduce((a, b) => a + b, 0);
  return { fps, even: near.length >= gaps.length * 0.9 };
}
