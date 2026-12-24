/**
 * 調整插圖、照片的明暗與顏色（像修圖軟體的「基本」面板）：純函式，主執行緒、Worker、Node 都能跑。
 *
 * ```ts
 * const out = developImage(rgba, w, h, { ...PLAIN_LOOK, contrast: 20, clarity: 30 });
 * const look = autoLook('crisp', 50, lightStats(rgba));   // 照這張圖的明暗自己決定數值
 * ```
 *
 * - 每個值都是 −100～100（`glow` 0～100），0＝不變；全部是 0 時回傳一模一樣的複本。不透明度不動。
 * - 模糊的半徑照圖的長邊算，所以縮小的預覽和原尺寸的成品看起來一樣。
 * - 明暗先算在亮度上再套回三個顏色，色相不會偏；純黑的線、純白的底不會被「陰影」「亮部」弄灰。
 */
import { blurPlane } from './filters';

export const LOOK_KEYS = [
  'brightness',
  'contrast',
  'highlights',
  'shadows',
  'whites',
  'blacks',
  'clarity',
  'sharpness',
  'glow',
  'vibrance',
  'saturation',
  'warmth',
  'tint',
  'vignette',
] as const;
export type LookKey = (typeof LOOK_KEYS)[number];
export type Look = Record<LookKey, number>;

export const PLAIN_LOOK: Look = Object.fromEntries(LOOK_KEYS.map((k) => [k, 0])) as Look;
export const lookOf = (part: Partial<Look>): Look => ({ ...PLAIN_LOOK, ...part });
export const isPlainLook = (l: Look): boolean => LOOK_KEYS.every((k) => l[k] === 0);

/** 整組一起變淡或變濃（1＝照原本的數值） */
export function scaleLook(look: Look, k: number): Look {
  const out = { ...look };
  for (const key of LOOK_KEYS) {
    const low = key === 'glow' ? 0 : -100;
    out[key] = Math.min(100, Math.max(low, Math.round(look[key] * k)));
  }
  return out;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const lumaOf = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b;

/* ---------- 模糊（半徑大時縮小再算） ---------- */

interface Soft {
  plane: Float32Array;
  w: number;
  h: number;
  /** 縮小幾倍 */
  f: number;
}
function softPlane(plane: Float32Array, w: number, h: number, sigma: number): Soft {
  const f = Math.max(1, Math.min(16, Math.floor(sigma / 2)));
  if (f === 1) return { plane: blurPlane(plane, w, h, sigma), w, h, f };
  const sw = Math.ceil(w / f);
  const sh = Math.ceil(h / f);
  const small = new Float32Array(sw * sh);
  const n = new Float32Array(sw * sh);
  for (let y = 0; y < h; y++) {
    const row = Math.floor(y / f) * sw;
    for (let x = 0; x < w; x++) {
      const i = row + Math.floor(x / f);
      small[i]! += plane[y * w + x]!;
      n[i]!++;
    }
  }
  for (let i = 0; i < small.length; i++) small[i]! /= n[i]!;
  return { plane: blurPlane(small, sw, sh, sigma / f), w: sw, h: sh, f };
}
/** 讀一整列（雙線性放大回原尺寸） */
function softRow({ plane, w: sw, h: sh, f }: Soft, y: number, out: Float32Array): void {
  if (f === 1) {
    out.set(plane.subarray(y * sw, y * sw + out.length));
    return;
  }
  const v = Math.max(0, (y + 0.5) / f - 0.5);
  const y0 = Math.min(sh - 1, Math.floor(v));
  const y1 = Math.min(sh - 1, y0 + 1);
  const ty = v - y0;
  for (let x = 0; x < out.length; x++) {
    const u = Math.max(0, (x + 0.5) / f - 0.5);
    const x0 = Math.min(sw - 1, Math.floor(u));
    const x1 = Math.min(sw - 1, x0 + 1);
    const tx = u - x0;
    const a = plane[y0 * sw + x0]! * (1 - tx) + plane[y0 * sw + x1]! * tx;
    const b = plane[y1 * sw + x0]! * (1 - tx) + plane[y1 * sw + x1]! * tx;
    out[x] = a * (1 - ty) + b * ty;
  }
}

/* ---------- 調整 ---------- */

type Pixels = Uint8Array | Uint8ClampedArray;

/** 只看亮度本身的部分（亮度、對比、白、黑），做成 0～255 的表 */
function toneTable(l: Look): Float32Array {
  const table = new Float32Array(256);
  const gamma = Math.exp((-l.brightness / 100) * 0.75);
  const c = l.contrast / 100;
  for (let i = 0; i < 256; i++) {
    let y = (i / 255) ** gamma;
    if (c > 0) y += (y * y * (3 - 2 * y) - y) * c * 0.95;
    else if (c < 0) y += (0.5 + (y - 0.5) * 0.45 - y) * -c;
    y += (l.whites / 100) * 0.28 * y ** 3;
    y += (l.blacks / 100) * 0.28 * (1 - y) ** 3;
    table[i] = clamp01(y);
  }
  return table;
}

/** 差多少留多少，差很多的時候收住（邊緣才不會長出一圈光暈）：v ÷ (1 + |v| × k) */
const ease = (v: number, k: number) => v / (1 + (v < 0 ? -v : v) * k);
/** 0～1 的值查表：表有 1025 格，比每個像素都算一次曲線快很多 */
const curve = (f: (v: number) => number): Float32Array =>
  Float32Array.from({ length: 1025 }, (_, i) => f(i / 1024));

export function developImage(
  rgba: Pixels,
  w: number,
  h: number,
  look: Look,
): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(rgba);
  if (isPlainLook(look) || !w || !h) return out;
  const v = Object.fromEntries(LOOK_KEYS.map((k) => [k, look[k] / 100])) as Look;
  const side = Math.max(w, h);
  const n = w * h;

  /* 透明的地方顏色不可靠：模糊時當成中間的灰，角色邊緣才不會有一圈黑 */
  let luma: Float32Array | null = null;
  if (v.highlights || v.shadows || v.clarity || v.sharpness) {
    luma = new Float32Array(n);
    for (let i = 0, p = 0; i < n; i++, p += 4) {
      const a = rgba[p + 3]! / 255;
      luma[i] = (lumaOf(rgba[p]!, rgba[p + 1]!, rgba[p + 2]!) / 255) * a + 0.5 * (1 - a);
    }
  }
  const wide = luma && (v.highlights || v.shadows) ? softPlane(luma, w, h, side * 0.01) : null;
  const mid = luma && v.clarity ? softPlane(luma, w, h, side * 0.014) : null;
  const fine = luma && v.sharpness ? softPlane(luma, w, h, Math.max(0.8, side * 0.0009)) : null;
  /* 柔光：亮的地方的顏色暈開 */
  const bright = curve((y) => smooth(0.25, 0.95, y));
  const haze =
    v.glow > 0
      ? ([0, 1, 2] as const).map((c) => {
          const plane = new Float32Array(n);
          for (let i = 0, p = 0; i < n; i++, p += 4) {
            const y = lumaOf(rgba[p]!, rgba[p + 1]!, rgba[p + 2]!) / 255;
            plane[i] = ((rgba[p + c]! * rgba[p + 3]!) / 65025) * bright[(y * 1024) | 0]!;
          }
          return softPlane(plane, w, h, side * 0.012);
        })
      : null;

  const tone = toneTable(look);
  const lit = curve((y) => smooth(0.4, 0.95, y));
  const dim = curve((y) => 1 - smooth(0.05, 0.6, y));
  const ends = curve((y) => 1 - (2 * y - 1) ** 4);
  /* 暗處提亮時用乘的比例：全黑附近一點點雜色乘上去會變成藍色、綠色的斑，越暗越只用加的 */
  const scaled = curve((y) => 0.6 * smooth(0.04, 0.35, y));
  const room = curve((s) => (1 - s) ** 1.5 * smooth(0.01, 0.08, s));
  const rowWide = new Float32Array(w);
  const rowMid = new Float32Array(w);
  const rowFine = new Float32Array(w);
  const rowHaze = [0, 1, 2].map(() => new Float32Array(w));
  const cx = (w - 1) / 2;
  const cy = (h - 1) / 2;
  const reach = Math.hypot(cx, cy) || 1;
  const cast = !!(v.warmth || v.tint);
  const kr = 1 + v.warmth * 0.16 + v.tint * 0.05;
  const kg = 1 + v.warmth * 0.02 - v.tint * 0.1;
  const kb = 1 - v.warmth * 0.2 + v.tint * 0.05;
  const vivid = v.vibrance * (v.vibrance > 0 ? 1.1 : 0.85);
  const full = 1 + v.saturation;
  const colorful = !!(v.vibrance || v.saturation);

  for (let y = 0; y < h; y++) {
    if (wide) softRow(wide, y, rowWide);
    if (mid) softRow(mid, y, rowMid);
    if (fine) softRow(fine, y, rowFine);
    if (haze) for (let c = 0; c < 3; c++) softRow(haze[c]!, y, rowHaze[c]!);
    for (let x = 0, p = y * w * 4; x < w; x++, p += 4) {
      if (!rgba[p + 3]) continue;
      let r = rgba[p]! / 255;
      let g = rgba[p + 1]! / 255;
      let b = rgba[p + 2]! / 255;

      /* 冷暖、偏綠偏洋紅：換完把亮度補回來 */
      if (cast) {
        const before = lumaOf(r, g, b);
        r *= kr;
        g *= kg;
        b *= kb;
        const after = lumaOf(r, g, b);
        const k = after > 1e-4 ? before / after : 1;
        r *= k;
        g *= k;
        b *= k;
      }

      const l0 = clamp01(lumaOf(r, g, b));
      const at = l0 * 255;
      const lo = at | 0;
      const t0 = tone[lo]!;
      let l1 = t0 + ((lo < 255 ? tone[lo + 1]! : t0) - t0) * (at - lo);
      if (wide) {
        /* 亮不亮看附近一片，同一塊裡面的明暗差才會留著 */
        const near = (clamp01(rowWide[x]! * 0.65 + l0 * 0.35) * 1024) | 0;
        if (v.highlights)
          l1 += v.highlights * lit[near]! * (v.highlights > 0 ? (1 - l1) * 0.55 : l1 * 0.26);
        if (v.shadows) l1 += v.shadows * dim[near]! * l1 * (1 - l1) * (v.shadows > 0 ? 1.7 : 1.3);
      }
      if (mid) l1 += v.clarity * 0.75 * ease(l0 - rowMid[x]!, 1.8) * ends[(l0 * 1024) | 0]!;
      if (fine) {
        const d = l0 - rowFine[x]!;
        l1 += v.sharpness > 0 ? v.sharpness * 1.6 * ease(d, 3) : v.sharpness * 0.9 * d;
      }
      if (v.vignette) {
        const m = smooth(0.35, 1.05, Math.hypot(x - cx, y - cy) / reach);
        l1 *= 1 - Math.max(0, v.vignette) * 0.75 * m;
        l1 += Math.max(0, -v.vignette) * 0.8 * m * (1 - l1);
      }
      l1 = clamp01(l1);

      /* 變亮：一部分用乘的（保住鮮豔），其餘用加的。變暗：用乘的，顏色才不會變髒 */
      const gain = l0 > 1e-3 ? l1 / l0 : 1;
      const m = l1 > l0 ? scaled[(l0 * 1024) | 0]! : 0.85;
      const plus = (l1 - l0) * (1 - m);
      const times = 1 + (gain - 1) * m;
      r = r * times + plus;
      g = g * times + plus;
      b = b * times + plus;

      if (haze) {
        const k = 0.75;
        r += (1 - clamp01(r)) * rowHaze[0]![x]! * k * v.glow;
        g += (1 - clamp01(g)) * rowHaze[1]![x]! * k * v.glow;
        b += (1 - clamp01(b)) * rowHaze[2]![x]! * k * v.glow;
      }
      const l2 = lumaOf(r, g, b);
      let top = r > g ? (r > b ? r : b) : g > b ? g : b;
      let low = r < g ? (r < b ? r : b) : g < b ? g : b;
      let k = 1;
      if (colorful) {
        /* 自然飽和度：本來就鮮豔的少動，幾乎沒顏色的灰也不硬染 */
        k = (1 + vivid * room[(clamp01(top - low) * 1024) | 0]!) * full;
        top = l2 + (top - l2) * k;
        low = l2 + (low - l2) * k;
      }
      /* 超出範圍時往亮度收，不直接切掉（切掉會變色） */
      const l3 = clamp01(l2);
      if (top > 1) k *= (1 - l3) / Math.max(1e-6, top - l3);
      if (low < 0) k *= Math.min(1, l3 / Math.max(1e-6, l3 - low));
      out[p] = (l3 + (r - l2) * k) * 255;
      out[p + 1] = (l3 + (g - l2) * k) * 255;
      out[p + 2] = (l3 + (b - l2) * k) * 255;
    }
  }
  return out;
}

/* ---------- 自動 ---------- */

export interface LightStats {
  /** 最暗的 1%、中間、最亮的 1%（亮度 0～1） */
  low: number;
  mid: number;
  high: number;
  /** 平均的鮮豔程度 0～1 */
  color: number;
}
export function lightStats(rgba: Pixels): LightStats {
  const hist = new Uint32Array(256);
  let n = 0;
  let color = 0;
  const step = Math.max(1, Math.floor(rgba.length / 4 / 200_000)) * 4;
  for (let p = 0; p < rgba.length; p += step) {
    if (rgba[p + 3]! < 128) continue;
    const [r, g, b] = [rgba[p]!, rgba[p + 1]!, rgba[p + 2]!];
    hist[Math.round(lumaOf(r, g, b))]!++;
    color += (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
    n++;
  }
  if (!n) return { low: 0, mid: 0.5, high: 1, color: 0.3 };
  const at = (q: number) => {
    let sum = 0;
    for (let i = 0; i < 256; i++) {
      sum += hist[i]!;
      if (sum >= n * q) return i / 255;
    }
    return 1;
  };
  return { low: at(0.01), mid: at(0.5), high: at(0.99), color: color / n };
}

export const AUTO_KINDS = ['crisp', 'soft'] as const;
export type AutoKind = (typeof AUTO_KINDS)[number];

/** 照圖的明暗決定數值：crisp＝清晰（線條與明暗分明）、soft＝柔和（淡、亮、有柔光）。amount 0～100 */
export function autoLook(kind: AutoKind, amount: number, s: LightStats): Look {
  const crisp = kind === 'crisp';
  /* 太暗的往上提、太亮的往下壓；柔和的目標亮一點 */
  const aim = crisp ? 0.52 : 0.62;
  /* 白底的插圖中間值本來就很亮，壓太多白底會變灰 */
  const lift = Math.max(-0.2, Math.min(1, (aim - s.mid) / 0.4));
  const flat = clamp01(1 - (s.high - s.low));
  const dull = clamp01((0.32 - s.color) / 0.32);
  const full: Partial<Look> = crisp
    ? {
        brightness: lift * 28,
        contrast: 22 + flat * 40,
        highlights: s.mid > 0.6 && s.high < 0.97 ? -20 : -8,
        shadows: s.mid < 0.4 ? 26 : 6,
        whites: 12 + clamp01((0.96 - s.high) / 0.3) * 50,
        blacks: -14 - clamp01((s.low - 0.04) / 0.3) * 50,
        clarity: 42,
        sharpness: 58,
        vibrance: 22 + dull * 24,
      }
    : {
        brightness: 8 + lift * 26,
        contrast: -24,
        highlights: 12,
        shadows: 34,
        blacks: 14,
        clarity: -26,
        sharpness: -12,
        glow: 46,
        vibrance: 12 + dull * 14,
        warmth: 10,
      };
  return scaleLook(lookOf(full), Math.max(0, amount) / 60);
}
