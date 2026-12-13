/**
 * 週期平滑雜訊：無縫循環的抖動、飄動。
 *
 * 由幾個整數頻率的正弦相加而成（相位與振幅由種子決定），所以 t 每增加 1 就回到同一個值，
 * 而且一階導數也連續——循環動畫的最後一格接回第一格時看不出接縫。
 */
import { hashUnit, seedOf } from './random';

export interface LoopNoiseOptions {
  /** 疊幾個頻率（1、2、3…倍頻，預設 3）；越多越不規則 */
  harmonics?: number;
  /** 同一個種子的不同軸（例如 0＝水平、1＝垂直），彼此不相關 */
  channel?: number;
}

const seedNum = (seed: number | string): number =>
  typeof seed === 'string' ? seedOf(seed) : Math.round(seed) | 0;

/**
 * t（循環的進度，週期 1）時的雜訊值，範圍 [−1, 1]（實際峰值約 0.6～0.9）。
 * 同樣的 seed、channel、t 一定得到同樣的值。
 */
export function loopNoise(
  seed: number | string,
  t: number,
  { harmonics = 3, channel = 0 }: LoopNoiseOptions = {},
): number {
  const s = seedNum(seed);
  const H = Math.max(1, Math.floor(harmonics));
  let sum = 0;
  let norm = 0;
  for (let k = 1; k <= H; k++) {
    const amp = (0.6 + 0.8 * hashUnit(s, channel * 131 + k, 7)) / k;
    const phase = hashUnit(s, channel * 131 + k, 11) * Math.PI * 2;
    sum += amp * Math.sin(Math.PI * 2 * k * t + phase);
    norm += amp;
  }
  return norm > 0 ? sum / norm : 0;
}

/** 二維的週期雜訊（水平、垂直兩軸互不相關），例如隨機抖動的位移 */
export function loopNoise2(
  seed: number | string,
  t: number,
  options: Omit<LoopNoiseOptions, 'channel'> = {},
): { x: number; y: number } {
  return {
    x: loopNoise(seed, t, { ...options, channel: 0 }),
    y: loopNoise(seed, t, { ...options, channel: 1 }),
  };
}

/* ---------- 二維值雜訊與 fBm（G2：暈染邊界、霧、雲狀花紋） ---------- */

/** 整數格點上的值 [0, 1)（由種子與座標雜湊） */
const lattice = (s: number, ix: number, iy: number): number => hashUnit(s, ix, iy);

const fade = (t: number) => t * t * (3 - 2 * t);

/**
 * 二維值雜訊：整數格點各有一個決定性的亂數，格點之間以 smoothstep 權重雙線性內插。
 * 範圍 [0, 1)，連續、在格點上剛好等於格點值；同樣的 seed、x、y 一定得到同樣的值。
 * 1 個單位＝1 格（要一格 40 px 時傳 x ÷ 40）。
 */
export function valueNoise2(seed: number | string, x: number, y: number): number {
  const s = seedNum(seed);
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = fade(x - ix);
  const fy = fade(y - iy);
  const a = lattice(s, ix, iy);
  const b = lattice(s, ix + 1, iy);
  const c = lattice(s, ix, iy + 1);
  const d = lattice(s, ix + 1, iy + 1);
  const top = a + (b - a) * fx;
  const bottom = c + (d - c) * fx;
  return top + (bottom - top) * fy;
}

export interface FbmOptions {
  /** 疊幾層（預設 5） */
  octaves?: number;
  /** 每層頻率倍率（預設 2） */
  lacunarity?: number;
  /** 每層振幅倍率（預設 0.5） */
  gain?: number;
}

/**
 * 分形雜訊（fBm）：valueNoise2 疊 octaves 層（頻率 ×lacunarity、振幅 ×gain），正規化到 [0, 1)。
 * 預設 5 層：最大的團塊約 1 個單位、細節約 1/16 個單位（雲狀、墨跡的不規則邊界）。各層用不同的種子，不會對齊格線。
 */
export function fbm2(
  seed: number | string,
  x: number,
  y: number,
  { octaves = 5, lacunarity = 2, gain = 0.5 }: FbmOptions = {},
): number {
  const s = seedNum(seed);
  let sum = 0;
  let norm = 0;
  let amp = 1;
  let f = 1;
  const n = Math.max(1, Math.floor(octaves));
  for (let o = 0; o < n; o++) {
    /* 每層錯開一點，避免各層的格點疊在一起 */
    sum += amp * valueNoise2(s + o * 7919, x * f + o * 17.31, y * f + o * 9.73);
    norm += amp;
    amp *= gain;
    f *= lacunarity;
  }
  return sum / norm;
}

/* ---------- 二維 simplex 梯度雜訊（2026-12-12 從 vhs-frame 搬來，line-boil 也用） ---------- */

/*
 * 改寫自 ntsc-rs（https://github.com/ntsc-rs/ntsc-rs，MIT）的 noise/，其本身改寫自 Clatter
 * （https://github.com/Ralith/clatter，MIT／Apache-2.0／zlib）；授權全文在 `tools/vhs-frame/UPSTREAM_LICENSE`。
 * 2026-12-12 搬進 core 時拿掉每次呼叫的陣列（三個角逐一展開、梯度查表），算式與順序不變，結果和搬家前逐位元相同。
 */

/** PCG3D 的第一個分量（32 位元整數的雜湊） */
function pcg3(x: number, y: number, z: number): number {
  let a = (Math.imul(x, 1664525) + 1013904223) >>> 0;
  let b = (Math.imul(y, 1664525) + 1013904223) >>> 0;
  let c = (Math.imul(z, 1664525) + 1013904223) >>> 0;
  a = (a + Math.imul(b, c)) >>> 0;
  b = (b + Math.imul(c, a)) >>> 0;
  c = (c + Math.imul(a, b)) >>> 0;
  a = (a ^ (a >>> 16)) >>> 0;
  b = (b ^ (b >>> 16)) >>> 0;
  c = (c ^ (c >>> 16)) >>> 0;
  return (a + Math.imul(b, c)) >>> 0;
}

const SIMPLEX_SKEW = (Math.sqrt(3) - 1) / 2;
const SIMPLEX_UNSKEW = (1 - 1 / Math.sqrt(3)) / 2;
const SIMPLEX_UNSKEW_2 = 2 * SIMPLEX_UNSKEW;
/** 梯度 (±1, ±2) 或 (±2, ±1)：雜湊的低 3 位元查表 */
const GRAD_X = [1, -1, 1, -1, 2, 2, -2, -2];
const GRAD_Y = [2, 2, -2, -2, 1, -1, 1, -1];

/** 一個角的貢獻 */
function simplexCorner(ci: number, cj: number, cx: number, cy: number, seed: number): number {
  const w = Math.max(0, 0.5 - cx * cx - cy * cy);
  const w2 = w * w;
  const k = pcg3(ci | 0, cj | 0, seed | 0) & 7;
  return w2 * w2 * (GRAD_X[k] * cx + GRAD_Y[k] * cy);
}

/**
 * 二維 simplex 梯度雜訊：格點的梯度由種子與整數座標雜湊（不必先建排列表，換種子不用花時間）。
 * 值大約在 ±0.03（RMS 約 0.0121）；要 ±1 左右時自己乘上倍率。整數格點的間距＝1 個單位。
 * 同樣的 x、y、seed 一定得到同樣的值。
 */
export function simplex2(x: number, y: number, seed: number): number {
  const s = (x + y) * SIMPLEX_SKEW;
  const ip = Math.floor(x + s);
  const jp = Math.floor(y + s);
  const t = (ip + jp) * SIMPLEX_UNSKEW;
  const x0 = x - (ip - t);
  const y0 = y - (jp - t);
  const di = x0 >= y0 ? 1 : 0;
  const dj = y0 > x0 ? 1 : 0;
  let sum = 0;
  sum += simplexCorner(ip, jp, x0, y0, seed);
  sum += simplexCorner(ip + di, jp + dj, x0 - di + SIMPLEX_UNSKEW, y0 - dj + SIMPLEX_UNSKEW, seed);
  sum += simplexCorner(ip + 1, jp + 1, x0 - 1 + SIMPLEX_UNSKEW_2, y0 - 1 + SIMPLEX_UNSKEW_2, seed);
  return sum;
}
