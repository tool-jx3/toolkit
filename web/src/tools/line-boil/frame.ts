/**
 * 一張抖動後的畫面（規格 3.4）。每一個輸出像素往原圖的另一點取樣，那一點＝自己的位置＋位移：
 *
 * - 紙的晃動：整張繞中心轉一點點（±晃動 × 0.12°）再平移（±晃動 px），每張隨機。
 * - 手抖（抖動幅度）：兩層 simplex 雜訊（週期＝起伏的週期，第二層 2.1 倍頻、份量 0.25），在每 6 px 一格的網格上算、
 *   雙線性內插；乘上「輪廓集中度」決定的比重（線上多、塗色的內部少）。
 * - 筆尖的粗糙：256 px 一塊、可以無縫重複的細雜訊（顆粒大小跟著預設集），線上多一點。
 * - 筆壓：沿著線的法線方向前後推（線變粗變細），只在線上。
 * - 固定筆刷塗過的地方：以上全部乘上（1 − 遮罩）。
 *
 * 取樣是預乘透明度的雙線性內插（透明的邊不會發黑），取到圖外是透明。
 * 線稿化把取到的「線稿訊號」換成墨色的線（門檻附近平滑），底下可以留一點原圖的淡彩；
 * 手繪色偏的塗色層用另一組雜訊、多推一個每張隨機方向的偏移，墨線疊在上面。
 *
 * 雜訊是共用的 simplex（`@/core/timeline` 的 simplex2，種子＋整數座標雜湊；RMS 調成和一般正規化的 simplex 相同）；
 * 每一張的亂數由種子與第幾張雜湊出來（`@/core/timeline` 的 hashUnit、createRandom），同樣的設定一定畫出同樣的圖。
 */
import { createRandom, hashUnit, simplex2 } from '@/core/timeline';
import { type Analysis, ensureFill, ensureSketch } from './analysis';
import type { BoilParams } from './model';

/** simplex2 的 RMS（約 0.0121）乘上這個 ≈ 0.44（和一般正規化到 ±1 的 2D simplex 相同；規格 3.4） */
export const NOISE_GAIN = 36.3;
/** 手抖網格的間距（px） */
export const FIELD_STEP = 6;
/** 筆尖雜訊一塊的大小（px） */
export const GRAIN_TILE = 256;
/** 筆尖雜訊四角混合之後的份量（和原作四角混合的平均 RMS 相同；規格 3.4） */
export const GRAIN_LEVEL = 0.657;

/** 這一張、這個用途的雜訊種子（32 位元整數） */
export const noiseSeed = (seed: number, frame: number, salt: number): number =>
  Math.floor(hashUnit(seed, frame * 131 + salt, 0x51ed27) * 4294967296) | 0;

const SALT = {
  x1: 1,
  x2: 2,
  y1: 3,
  y2: 4,
  breath: 5,
  fillX1: 6,
  fillX2: 7,
  fillY1: 8,
  fillY2: 9,
  grainX: 10,
  grainY: 11,
  random: 12,
} as const;

const noise = (x: number, y: number, seed: number) => simplex2(x, y, seed) * NOISE_GAIN;

/* ---------- 手抖與筆壓的網格 ---------- */

export interface WobbleField {
  cols: number;
  rows: number;
  /** 每個網格點的位移（約 ±1） */
  x: Float32Array;
  y: Float32Array;
  /** 筆壓的雜訊（約 ±1） */
  w: Float32Array | null;
}

export function wobbleField(
  width: number,
  height: number,
  wave: number,
  seeds: { x1: number; x2: number; y1: number; y2: number; w: number | null },
): WobbleField {
  const cols = Math.ceil(width / FIELD_STEP) + 2;
  const rows = Math.ceil(height / FIELD_STEP) + 2;
  const fx = new Float32Array(cols * rows);
  const fy = new Float32Array(cols * rows);
  const fw = seeds.w === null ? null : new Float32Array(cols * rows);
  const k = 1 / Math.max(4, wave);
  const k2 = k * 2.1;
  const kw = 1 / Math.max(8, wave * 0.75);
  for (let r = 0; r < rows; r++) {
    const py = r * FIELD_STEP;
    for (let c = 0; c < cols; c++) {
      const px = c * FIELD_STEP;
      const o = r * cols + c;
      fx[o] = noise(px * k, py * k, seeds.x1) * 0.75 + noise(px * k2, py * k2, seeds.x2) * 0.25;
      fy[o] = noise(px * k, py * k, seeds.y1) * 0.75 + noise(px * k2, py * k2, seeds.y2) * 0.25;
      if (fw && seeds.w !== null) fw[o] = noise(px * kw, py * kw, seeds.w);
    }
  }
  return { cols, rows, x: fx, y: fy, w: fw };
}

/* ---------- 筆尖的細雜訊（可以無縫重複的一塊） ---------- */

export interface GrainTile {
  x: Float32Array;
  y: Float32Array;
}

/**
 * 256 × 256、上下左右接得起來的細雜訊：同一個雜訊在 (x, y)、(x − 256, y)、(x, y − 256)、(x − 256, y − 256) 各取一次，
 * 依位置雙線性混合（四角的權重平方和開根號回補成一樣的強度，再乘 GRAIN_LEVEL），另外加一點整數頻率的正弦（±0.12）。
 */
export function grainTile(grainSize: number, seedX: number, seedY: number): GrainTile {
  const N = GRAIN_TILE;
  const tx = new Float32Array(N * N);
  const ty = new Float32Array(N * N);
  const k = 1 / Math.max(1.8, grainSize);
  const cycles = Math.max(4, Math.round(N / Math.max(2, grainSize)));
  const wave = (Math.PI * 2 * cycles) / N;
  for (let y = 0; y < N; y++) {
    const v = y / N;
    const ya = y * k;
    const yb = (y - N) * k;
    const cy = 0.12 * Math.cos(wave * y);
    for (let x = 0; x < N; x++) {
      const u = x / N;
      const xa = x * k;
      const xb = (x - N) * k;
      const w00 = (1 - u) * (1 - v);
      const w10 = u * (1 - v);
      const w01 = (1 - u) * v;
      const w11 = u * v;
      const gain = GRAIN_LEVEL / Math.sqrt(w00 * w00 + w10 * w10 + w01 * w01 + w11 * w11);
      const mx =
        w00 * noise(xa, ya, seedX) +
        w10 * noise(xb, ya, seedX) +
        w01 * noise(xa, yb, seedX) +
        w11 * noise(xb, yb, seedX);
      const my =
        w00 * noise(xa, ya, seedY) +
        w10 * noise(xb, ya, seedY) +
        w01 * noise(xa, yb, seedY) +
        w11 * noise(xb, yb, seedY);
      const o = y * N + x;
      tx[o] = mx * gain + 0.12 * Math.sin(wave * x);
      ty[o] = my * gain + cy;
    }
  }
  return { x: tx, y: ty };
}

/* ---------- 快取（雜訊只跟種子、張、週期、大小有關，和圖無關） ---------- */

const CACHE_MAX = 24;
const fieldCache = new Map<string, WobbleField | GrainTile>();

function cached<T extends WobbleField | GrainTile>(key: string, make: () => T): T {
  const hit = fieldCache.get(key) as T | undefined;
  if (hit) {
    fieldCache.delete(key);
    fieldCache.set(key, hit);
    return hit;
  }
  const v = make();
  fieldCache.set(key, v);
  while (fieldCache.size > CACHE_MAX) {
    const first = fieldCache.keys().next().value;
    if (first === undefined) break;
    fieldCache.delete(first);
  }
  return v;
}

/** 清掉雜訊的快取（測試用） */
export function clearNoiseCache(): void {
  fieldCache.clear();
}

/* ---------- 一張 ---------- */

/** 每一張的隨機量（紙的晃動、色偏的方向） */
export interface FrameJitter {
  dx: number;
  dy: number;
  /** 弧度 */
  turn: number;
  /** 塗色層的偏移 */
  fillX: number;
  fillY: number;
}

export function frameJitter(p: BoilParams, seed: number, frame: number): FrameJitter {
  const rnd = createRandom(noiseSeed(seed, frame, SALT.random));
  const dx = rnd.signed() * p.sway;
  const dy = rnd.signed() * p.sway;
  const turn = ((rnd.signed() * p.sway * 0.12) / 180) * Math.PI;
  const angle = rnd.next() * Math.PI * 2;
  const amount = p.mode === 'split' ? p.shift * 0.65 : 0;
  return { dx, dy, turn, fillX: Math.cos(angle) * amount, fillY: Math.sin(angle) * amount };
}

export interface RenderOptions {
  /** 固定筆刷的遮罩（寬 × 高，0＝照常抖、255＝完全固定）；沒有時 null */
  mask?: Uint8Array | null;
}

/** 輪廓集中度實際的比重：輪廓優先照設定、全體抖動 0、其他模式打 45 折 */
export function focusOf(p: BoilParams): number {
  return p.mode === 'outline' ? p.focus : p.mode === 'whole' ? 0 : p.focus * 0.45;
}

/** 墨色 → RGB */
function inkRgb(hex: string): [number, number, number] {
  const v = Number.parseInt(hex.slice(1), 16);
  return Number.isFinite(v) ? [(v >> 16) & 255, (v >> 8) & 255, v & 255] : [31, 30, 28];
}

/**
 * 預乘透明度的雙線性取樣：(x, y) 附近四個像素的 R、G、B 先乘上各自的不透明度再內插（透明的邊不會發黑）。
 * out ← [R × α、G × α、B × α（0～255）, A（0～255）]；取到圖外（超過半格）是透明。
 */
function sampleRgba(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  x: number,
  y: number,
  out: Float64Array,
): void {
  if (x < -0.5 || y < -0.5 || x > w - 0.5 || y > h - 0.5) {
    out[0] = out[1] = out[2] = out[3] = 0;
    return;
  }
  const xMax = w - 1.0001;
  const yMax = h - 1.0001;
  const qx = x < 0 ? 0 : x > xMax ? xMax : x;
  const qy = y < 0 ? 0 : y > yMax ? yMax : y;
  const x0 = qx | 0;
  const y0 = qy | 0;
  const tx = qx - x0;
  const ty = qy - y0;
  const x1 = x0 + 1 < w ? x0 + 1 : w - 1;
  const y1 = y0 + 1 < h ? y0 + 1 : h - 1;
  const p00 = (y0 * w + x0) * 4;
  const p10 = (y0 * w + x1) * 4;
  const p01 = (y1 * w + x0) * 4;
  const p11 = (y1 * w + x1) * 4;
  const k00 = (1 - tx) * (1 - ty);
  const k10 = tx * (1 - ty);
  const k01 = (1 - tx) * ty;
  const k11 = tx * ty;
  const a00 = rgba[p00 + 3] * k00;
  const a10 = rgba[p10 + 3] * k10;
  const a01 = rgba[p01 + 3] * k01;
  const a11 = rgba[p11 + 3] * k11;
  const inv = 1 / 255;
  out[0] = (rgba[p00] * a00 + rgba[p10] * a10 + rgba[p01] * a01 + rgba[p11] * a11) * inv;
  out[1] =
    (rgba[p00 + 1] * a00 + rgba[p10 + 1] * a10 + rgba[p01 + 1] * a01 + rgba[p11 + 1] * a11) * inv;
  out[2] =
    (rgba[p00 + 2] * a00 + rgba[p10 + 2] * a10 + rgba[p01 + 2] * a01 + rgba[p11 + 2] * a11) * inv;
  out[3] = a00 + a10 + a01 + a11;
}

/** 單一通道的雙線性取樣（夾在圖內） */
function samplePlane(plane: Float32Array, w: number, h: number, x: number, y: number): number {
  const xMax = w - 1.0001;
  const yMax = h - 1.0001;
  const qx = x < 0 ? 0 : x > xMax ? xMax : x;
  const qy = y < 0 ? 0 : y > yMax ? yMax : y;
  const x0 = qx | 0;
  const y0 = qy | 0;
  const tx = qx - x0;
  const ty = qy - y0;
  const x1 = x0 + 1 < w ? x0 + 1 : w - 1;
  const y1 = y0 + 1 < h ? y0 + 1 : h - 1;
  const top = plane[y0 * w + x0] * (1 - tx) + plane[y0 * w + x1] * tx;
  const bottom = plane[y1 * w + x0] * (1 - tx) + plane[y1 * w + x1] * tx;
  return top * (1 - ty) + bottom * ty;
}

/**
 * 畫第 frame 張（0 起）：回傳直接存色的 RGBA（寬 × 高 × 4）。背景不在這裡鋪（透明處就是透明；顯示與匯出時再鋪）。
 */
export function renderFrame(
  a: Analysis,
  p: BoilParams,
  seed: number,
  frame: number,
  { mask = null }: RenderOptions = {},
): Uint8ClampedArray<ArrayBuffer> {
  const { width: w, height: h, rgba, nx, ny, edge } = a;
  const out = new Uint8ClampedArray(w * h * 4);
  const jit = frameJitter(p, seed, frame);
  const s = (salt: number) => noiseSeed(seed, frame, salt);
  const field = cached(`f|${w}x${h}|${p.wave}|${seed}|${frame}|${p.breath > 0}`, () =>
    wobbleField(w, h, p.wave, {
      x1: s(SALT.x1),
      x2: s(SALT.x2),
      y1: s(SALT.y1),
      y2: s(SALT.y2),
      w: p.breath > 0 ? s(SALT.breath) : null,
    }),
  );
  const split = p.mode === 'split';
  const lineart = p.mode === 'lineart';
  const fillField = split
    ? cached(`F|${w}x${h}|${p.wave}|${seed}|${frame}`, () =>
        wobbleField(w, h, p.wave * 1.15, {
          x1: s(SALT.fillX1),
          x2: s(SALT.fillX2),
          y1: s(SALT.fillY1),
          y2: s(SALT.fillY2),
          w: null,
        }),
      )
    : null;
  const grain =
    p.grain > 0
      ? cached(`g|${p.grainSize}|${seed}|${frame}`, () =>
          grainTile(p.grainSize, s(SALT.grainX), s(SALT.grainY)),
        )
      : null;
  const sketch = lineart ? ensureSketch(a) : null;
  const fill = split ? ensureFill(a) : null;
  const ink = split ? a.ink : null;
  const [ir, ig, ib] = inkRgb(p.ink);
  const fixMask = mask && mask.length === w * h ? mask : null;

  const focus = focusOf(p);
  const { wobble, grain: grainAmt, breath } = p;
  const swaying = p.sway > 0;
  const cos = Math.cos(jit.turn);
  const sin = Math.sin(jit.turn);
  const cx = w * 0.5;
  const cy = h * 0.5;
  const fillPush = wobble + p.shift * 0.55;
  const pickup = Math.max(0.04, p.pickup);
  const tint = p.tint;
  const cols = field.cols;
  const fxs = field.x;
  const fys = field.y;
  const fws = field.w;
  const inv = 1 / FIELD_STEP;

  /* 取樣的結果（預乘：R、G、B 0～255 × 不透明度，A 0～255） */
  const px = new Float64Array(4);

  for (let y = 0; y < h; y++) {
    const gy = y * inv;
    const r0 = gy | 0;
    const vy = gy - r0;
    const row0 = r0 * cols;
    const row1 = row0 + cols;
    const grainRow = (y & (GRAIN_TILE - 1)) * GRAIN_TILE;
    const dyc = y - cy;
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const keep = fixMask ? 1 - fixMask[i] / 255 : 1;
      const e = edge[i];
      const reach = (1 - focus + focus * (0.12 + 0.88 * e)) * keep;
      /* 網格的雙線性內插 */
      const gx = x * inv;
      const c0 = gx | 0;
      const ux = gx - c0;
      const q00 = row0 + c0;
      const q01 = row1 + c0;
      const k00 = (1 - ux) * (1 - vy);
      const k10 = ux * (1 - vy);
      const k01 = (1 - ux) * vy;
      const k11 = ux * vy;
      const wx = fxs[q00] * k00 + fxs[q00 + 1] * k10 + fxs[q01] * k01 + fxs[q01 + 1] * k11;
      const wy = fys[q00] * k00 + fys[q00 + 1] * k10 + fys[q01] * k01 + fys[q01 + 1] * k11;
      /* 筆尖的細雜訊（線上多一點） */
      let gxn = 0;
      let gyn = 0;
      if (grain) {
        const t = grainRow | (x & (GRAIN_TILE - 1));
        const nib = (0.35 + 0.65 * e) * keep * grainAmt;
        gxn = grain.x[t] * nib;
        gyn = grain.y[t] * nib;
      }
      /* 筆壓：沿法線推 */
      let bx = 0;
      let by = 0;
      if (fws) {
        const pw = fws[q00] * k00 + fws[q00 + 1] * k10 + fws[q01] * k01 + fws[q01 + 1] * k11;
        const push = pw * breath * e * keep;
        bx = nx[i] * push;
        by = ny[i] * push;
      }
      /* 紙的晃動（固定的地方連旋轉也不動，規格 D9） */
      let ox = x;
      let oy = y;
      if (swaying) {
        const dxc = x - cx;
        ox = x + (cx + dxc * cos - dyc * sin + jit.dx - x) * keep;
        oy = y + (cy + dxc * sin + dyc * cos + jit.dy - y) * keep;
      }
      const qx = ox + wx * wobble * reach + gxn + bx;
      const qy = oy + wy * wobble * reach + gyn + by;

      let pr: number;
      let pg: number;
      let pb: number;
      let pa: number;
      if (lineart && sketch) {
        const sig = samplePlane(sketch, w, h, qx, qy);
        sampleRgba(rgba, w, h, qx, qy, px);
        let t = (sig - pickup * 0.55) / (pickup * 0.95);
        t = t <= 0 ? 0 : t >= 1 ? 1 : t;
        const line = t * t * (3 - 2 * t);
        const under = 1 - line;
        pa = (line + (px[3] / 255) * tint * under) * 255;
        pr = ir * line + px[0] * tint * under;
        pg = ig * line + px[1] * tint * under;
        pb = ib * line + px[2] * tint * under;
      } else if (split && fill && ink && fillField) {
        const fx =
          fillField.x[q00] * k00 +
          fillField.x[q00 + 1] * k10 +
          fillField.x[q01] * k01 +
          fillField.x[q01 + 1] * k11;
        const fy =
          fillField.y[q00] * k00 +
          fillField.y[q00 + 1] * k10 +
          fillField.y[q01] * k01 +
          fillField.y[q01 + 1] * k11;
        const fsx = ox + (fx * fillPush + jit.fillX) * keep + gxn * 0.4;
        const fsy = oy + (fy * fillPush + jit.fillY) * keep + gyn * 0.4;
        /* 塗色層（預乘） */
        let fr = 0;
        let fg = 0;
        let fb = 0;
        let fa = 0;
        if (!(fsx < -0.5 || fsy < -0.5 || fsx > w - 0.5 || fsy > h - 0.5)) {
          fr = samplePlane(fill.r, w, h, fsx, fsy);
          fg = samplePlane(fill.g, w, h, fsx, fsy);
          fb = samplePlane(fill.b, w, h, fsx, fsy);
          fa = samplePlane(fill.a, w, h, fsx, fsy);
        }
        sampleRgba(rgba, w, h, qx, qy, px);
        const inkAmt = Math.min(1, samplePlane(ink, w, h, qx, qy) * 1.35);
        const lineA = (px[3] / 255) * inkAmt;
        pa = (lineA + (fa / 255) * (1 - lineA)) * 255;
        pr = px[0] * inkAmt + fr * (1 - lineA);
        pg = px[1] * inkAmt + fg * (1 - lineA);
        pb = px[2] * inkAmt + fb * (1 - lineA);
      } else {
        sampleRgba(rgba, w, h, qx, qy, px);
        pr = px[0];
        pg = px[1];
        pb = px[2];
        pa = px[3];
      }
      const o = i * 4;
      if (pa > 0.5) {
        const k = 255 / pa;
        out[o] = Math.round(pr * k);
        out[o + 1] = Math.round(pg * k);
        out[o + 2] = Math.round(pb * k);
        out[o + 3] = Math.round(pa);
      }
    }
  }
  return out;
}
