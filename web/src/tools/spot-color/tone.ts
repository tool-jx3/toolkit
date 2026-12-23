/**
 * 立繪 → 限定色（純計算，放在 Worker 裡跑，Node 也能測）：
 * 1. 亮度用引導濾波抹平（邊緣留著），照每張圖自己的亮度分布切成五階：深、主、中、淡、留白。
 * 2. 高斯差取線條；暗的地方的線用主色，亮的地方用深色，可以斷斷續續、有幾段換成點綴的紅。
 * 3. 花紋只填進選定的色階；淡色的地方加顆粒；鮮豔的暖色留成金色。
 * 4. 消融：往一個方向先剩線稿，再用筆刷的毛邊化成空白。
 *
 * 所有長度都乘上 `unit`（設計尺寸的 1 px 在這張圖上是幾 px），放大匯出時樣子不變。
 */
import { noiseField, random2, valueNoise } from './noise';

export type Rgb = readonly [number, number, number];
/** 深、主、中、淡、留白、金、紅 */
export interface ToneInks {
  deep: Rgb;
  main: Rgb;
  soft: Rgb;
  pale: Rgb;
  paper: Rgb;
  gold: Rgb;
  hot: Rgb;
}
export const FADES = {
  none: '不消融',
  bottom: '往下',
  top: '往上',
  left: '往左',
  right: '往右',
  downLeft: '往左下',
  downRight: '往右下',
  around: '往四周',
} as const;
export type FadeId = keyof typeof FADES;
export const FADE_STYLES = { both: '線稿再消失', line: '只剩線稿', brush: '直接刷掉' } as const;
export type FadeStyle = keyof typeof FADE_STYLES;
export const FILLS = { dark: '深色', mid: '主色與中間色', pale: '淡色', all: '全部' } as const;
export type FillId = keyof typeof FILLS;

/** 0～100 的是百分比 */
export interface ToneParams {
  /** 留白佔多少 */
  white: number;
  /** 深色佔多少 */
  dark: number;
  /** 平塗：抹掉多少細節 */
  flat: number;
  /** 筆觸 */
  stroke: number;
  /** 線條多濃、多粗（%）、斷斷續續 */
  line: number;
  lineWidth: number;
  broken: number;
  /** 多少線換成紅色 */
  hot: number;
  /** 鮮豔的暖色留成金色 */
  warm: number;
  grain: number;
  /** 花紋的濃度、填在哪裡、有多少是金色 */
  pattern: number;
  fill: FillId;
  gild: number;
  fade: FadeId;
  fadeStyle: FadeStyle;
  fadeAmount: number;
  seed: number;
}
/** 花紋的磚：每點 0～255 */
export interface Tile {
  size: number;
  data: Uint8Array;
}
export interface ToneInput {
  /** 沒有預乘的 RGBA；會被改寫成結果 */
  data: Uint8ClampedArray;
  width: number;
  height: number;
  unit: number;
  inks: ToneInks;
  params: ToneParams;
  tile: Tile | null;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a || 1e-6));
  return t * t * (3 - 2 * t);
};

/** 方框模糊（半徑 r，邊緣用最近的值） */
export function boxBlur(src: Float32Array, w: number, h: number, r: number): Float32Array {
  if (r < 1) return src.slice();
  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  const n = r * 2 + 1;
  for (let y = 0; y < h; y++) {
    const o = y * w;
    let sum = src[o]! * r;
    for (let x = 0; x < r; x++) sum += src[o + Math.min(w - 1, x)]!;
    for (let x = 0; x < w; x++) {
      sum += src[o + Math.min(w - 1, x + r)]!;
      tmp[o + x] = sum / n;
      sum -= src[o + Math.max(0, x - r)]!;
    }
  }
  /* 直的方向一列一列累加，快很多 */
  const col = new Float64Array(w);
  for (let x = 0; x < w; x++) col[x] = tmp[x]! * r;
  for (let y = 0; y < r; y++) {
    const o = Math.min(h - 1, y) * w;
    for (let x = 0; x < w; x++) col[x]! += tmp[o + x]!;
  }
  for (let y = 0; y < h; y++) {
    const add = Math.min(h - 1, y + r) * w;
    const sub = Math.max(0, y - r) * w;
    const o = y * w;
    for (let x = 0; x < w; x++) {
      const v = col[x]! + tmp[add + x]!;
      out[o + x] = v / n;
      col[x] = v - tmp[sub + x]!;
    }
  }
  return out;
}
/** 高斯模糊（小的照算，大的用三次方框） */
export function gauss(src: Float32Array, w: number, h: number, sigma: number): Float32Array {
  if (sigma < 0.3) return src;
  if (sigma > 3) {
    const r = Math.max(1, Math.round((Math.sqrt(4 * sigma * sigma + 1) - 1) / 2));
    return boxBlur(boxBlur(boxBlur(src, w, h, r), w, h, r), w, h, r);
  }
  const r = Math.ceil(sigma * 2.6);
  const k = Array.from({ length: r + 1 }, (_, i) => Math.exp((-i * i) / (2 * sigma * sigma)));
  const total = k[0]! + 2 * k.slice(1).reduce((a, b) => a + b, 0);
  for (let i = 0; i <= r; i++) k[i]! /= total;
  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const o = y * w;
    for (let x = 0; x < w; x++) {
      let s = src[o + x]! * k[0]!;
      for (let i = 1; i <= r; i++)
        s += (src[o + (x < i ? 0 : x - i)]! + src[o + (x + i >= w ? w - 1 : x + i)]!) * k[i]!;
      tmp[o + x] = s;
    }
  }
  for (let y = 0; y < h; y++) {
    const o = y * w;
    for (let x = 0; x < w; x++) out[o + x] = tmp[o + x]! * k[0]!;
    for (let i = 1; i <= r; i++) {
      const a = Math.max(0, y - i) * w;
      const b = Math.min(h - 1, y + i) * w;
      const f = k[i]!;
      for (let x = 0; x < w; x++) out[o + x]! += (tmp[a + x]! + tmp[b + x]!) * f;
    }
  }
  return out;
}
/** 引導濾波（自己引導自己）：抹平細節、留住邊緣 */
export function flatten(
  src: Float32Array,
  w: number,
  h: number,
  r: number,
  eps: number,
): Float32Array {
  const n = src.length;
  const mean = boxBlur(src, w, h, r);
  const sq = new Float32Array(n);
  for (let i = 0; i < n; i++) sq[i] = src[i]! * src[i]!;
  const corr = boxBlur(sq, w, h, r);
  const a = new Float32Array(n);
  const b = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const v = Math.max(0, corr[i]! - mean[i]! * mean[i]!);
    a[i] = v / (v + eps);
    b[i] = mean[i]! * (1 - a[i]!);
  }
  const ma = boxBlur(a, w, h, r);
  const mb = boxBlur(b, w, h, r);
  for (let i = 0; i < n; i++) sq[i] = ma[i]! * src[i]! + mb[i]!;
  return sq;
}

/**
 * 五階的四個分界（深｜主｜中｜淡｜留白）：照角色自己的亮度分布取百分位，再移到附近最少像素的亮度，
 * 平塗的圖才不會切在同一塊顏色中間。
 */
export function splits(
  light: Float32Array,
  alpha: Uint8ClampedArray,
  white: number,
  dark: number,
): [number, number, number, number] {
  const BINS = 128;
  const hist = new Float64Array(BINS);
  let total = 0;
  for (let i = 0; i < light.length; i += 2) {
    if (alpha[i * 4 + 3]! < 128) continue;
    hist[Math.min(BINS - 1, Math.max(0, Math.floor(light[i]! * BINS)))]!++;
    total++;
  }
  if (!total) return [0.25, 0.45, 0.65, 0.85];
  const w = clamp01(white / 100) * 0.96;
  const d = clamp01(dark / 100) * (1 - w) * 0.96;
  const rest = 1 - w - d;
  const marks = [d, d + rest * 0.4, d + rest * 0.68, 1 - w];
  const smooth = hist.map((_, i) => {
    let s = 0;
    for (let k = -2; k <= 2; k++) s += hist[Math.min(BINS - 1, Math.max(0, i + k))]!;
    return s / total;
  });
  let sum = 0;
  const cum = hist.map((v) => {
    sum += v / total;
    return sum;
  });
  let last = 0;
  return marks.map((m) => {
    let at = cum.findIndex((v) => v >= m);
    if (at < 0) at = BINS - 1;
    let best = at;
    let cost = Number.POSITIVE_INFINITY;
    for (let k = Math.max(0, at - 14); k <= Math.min(BINS - 1, at + 14); k++) {
      const c = smooth[k]! + Math.abs(cum[k]! - m) * 0.5 + Math.abs(k - at) * 0.0012;
      if (c < cost) {
        cost = c;
        best = k;
      }
    }
    last = Math.max(last + 0.012, (best + 1) / BINS);
    return last;
  }) as [number, number, number, number];
}

const fadePlace = (id: FadeId, u: number, v: number): number => {
  switch (id) {
    case 'bottom':
      return v;
    case 'top':
      return 1 - v;
    case 'left':
      return 1 - u;
    case 'right':
      return u;
    case 'downLeft':
      return (1 - u + v) / 2;
    case 'downRight':
      return (u + v) / 2;
    case 'around':
      return Math.min(1, Math.hypot(u - 0.5, v - 0.42) * 1.55);
    default:
      return 0;
  }
};

/** 改寫 input.data；完全透明的地方照舊透明 */
export function tonePixels(input: ToneInput): void {
  const { data, width: w, height: h, unit, inks, params: p, tile } = input;
  const n = w * h;
  const light = new Float32Array(n);
  const warm = new Float32Array(p.warm > 0 ? n : 0);
  let [x0, y0, x1, y1] = [w, h, 0, 0];
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i++) {
      const j = i * 4;
      const a = data[j + 3]! / 255;
      const [r, g, b] = [data[j]!, data[j + 1]!, data[j + 2]!];
      /* 外面當成白的，輪廓才有線 */
      light[i] = 1 - a + (a * (r * 0.299 + g * 0.587 + b * 0.114)) / 255;
      if (a < 0.1) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      if (!warm.length) continue;
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      if (r === max && max > 90 && g >= b * 0.72) warm[i] = ease(0.5, 0.72, (max - min) / max) * a;
    }
  if (x1 < x0) return;

  const r = Math.max(1, Math.round((3 + p.flat * 0.09) * unit));
  const eps = 0.0008 + (p.flat / 100) ** 2 * 0.012;
  let base = flatten(light, w, h, r, eps);
  if (p.flat > 30) base = flatten(base, w, h, Math.max(1, r >> 1), eps * 0.7);
  const [t0, t1, t2, t3] = splits(base, data, p.white, p.dark);

  /* 線：兩個粗細的高斯差，除以附近的亮度，頭髮裡的線也看得到 */
  const lw = (0.75 * p.lineWidth * unit) / 100;
  const g1 = gauss(light, w, h, lw);
  const g2 = gauss(light, w, h, lw * 1.9);
  const g3 = gauss(light, w, h, lw * 4.5);

  const bristle = noiseField(w, h, { cell: 5 * unit, seed: p.seed + 11, stretch: 14, angle: -58 });
  const wash = noiseField(w, h, { cell: 74 * unit, seed: p.seed + 23 });
  const patch = noiseField(w, h, { cell: 96 * unit, seed: p.seed + 37 });
  const bw = Math.max(1, x1 - x0);
  const bh = Math.max(1, y1 - y0);
  const rough = p.stroke / 100;
  const edge = 1 - p.fadeAmount / 100;
  const warmth = p.warm / 100;
  const ink = p.line / 50;
  /* 抹得越平，越淡的雜線越不要 */
  const low = 0.03 + p.flat * 0.0004;
  const useTile = tile && p.pattern > 0;
  const period = tile?.size ?? 1;

  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i++) {
      const j = i * 4;
      const alpha = data[j + 3]!;
      if (!alpha) continue;
      const hair = bristle[i]!;
      const cloud = wash[i]!;
      const place = patch[i]!;

      /* 色階：分界的地方照坡度算覆蓋率，邊才俐落 */
      const L = base[i]! + (hair - 0.5) * 0.11 * rough + (cloud - 0.5) * 0.07 * rough;
      const right = x + 1 < w ? base[i + 1]! : base[i]!;
      const down = y + 1 < h ? base[i + w]! : base[i]!;
      const slope = Math.abs(right - base[i]!) + Math.abs(down - base[i]!) + 0.004 + rough * 0.012;
      const c0 = clamp01((L - t0) / slope + 0.5);
      const c1 = clamp01((L - t1) / slope + 0.5);
      const c2 = clamp01((L - t2) / slope + 0.5);
      const c3 = clamp01((L - t3) / slope + 0.5);
      let R = inks.deep[0];
      let G = inks.deep[1];
      let B = inks.deep[2];
      const to = (c: Rgb, t: number) => {
        R += (c[0] - R) * t;
        G += (c[1] - G) * t;
        B += (c[2] - B) * t;
      };
      /* 同一階裡也有深淺：筆毛經過的地方往隔壁的顏色靠 */
      const streak = ease(0.62, 0.9, hair) * rough;
      to(inks.main, streak * 0.3);
      to(inks.main, c0);
      if (c0 > 0.5 && c1 < 0.5) to(inks.soft, streak * 0.35);
      to(inks.soft, c1);
      if (c1 > 0.5 && c2 < 0.5) to(inks.pale, streak * 0.5);
      to(inks.pale, c2);
      if (c2 > 0.5 && c3 < 0.5) to(inks.paper, streak * 0.6);
      to(inks.paper, c3);

      if (useTile) {
        const where =
          p.fill === 'dark'
            ? 1 - c0
            : p.fill === 'mid'
              ? c0 * (1 - c2)
              : p.fill === 'pale'
                ? c2 * (1 - c3)
                : 1 - c3;
        if (where > 0.02) {
          /* 一片一片地長，不要鋪滿 */
          const bloom = ease(0, 0.16, place - (0.72 - p.pattern * 0.0075));
          const wx = x + (cloud - 0.5) * 60 * unit;
          const wy = y + (place - 0.5) * 60 * unit;
          const tx = ((Math.floor(wx) % period) + period) % period;
          const ty = ((Math.floor(wy) % period) + period) % period;
          const fx = wx - Math.floor(wx);
          const fy = wy - Math.floor(wy);
          const tx1 = (tx + 1) % period;
          const ty1 = (ty + 1) % period;
          const d = tile.data;
          const m =
            ((d[ty * period + tx]! * (1 - fx) + d[ty * period + tx1]! * fx) * (1 - fy) +
              (d[ty1 * period + tx]! * (1 - fx) + d[ty1 * period + tx1]! * fx) * fy) /
            255;
          const on = m * bloom * where;
          if (on > 0.01) {
            const gold = ease(
              0,
              0.06,
              valueNoise(x / (150 * unit), y / (190 * unit), p.seed + 53) - (1 - p.gild / 100),
            );
            const under = c0 < 0.5 ? inks.soft : inks.main;
            to(gold > 0.5 ? inks.gold : under, on * (gold > 0.5 ? 0.95 : 0.85));
          }
        }
      }
      if (warmth && warm[i]) to(inks.gold, warm[i]! * warmth);

      /* 線 */
      const fine = (g2[i]! - g1[i]!) / (g2[i]! + 0.1);
      const bold = (g3[i]! - g2[i]!) / (g3[i]! + 0.1);
      const gap = p.broken
        ? ease(
            0,
            0.22,
            valueNoise(x / (46 * unit), y / (38 * unit), p.seed + 71) -
              (p.broken / 100) * 0.72 +
              0.1,
          )
        : 1;
      let mark =
        clamp01(ease(low, low + 0.095, fine) + ease(0.1, 0.3, bold) * 0.5) * Math.min(1, ink) * gap;
      if (ink > 1) mark = clamp01(mark * ink);
      if (mark > 0.01) {
        const red =
          p.hot &&
          ease(
            0,
            0.05,
            valueNoise(x / (120 * unit), y / (120 * unit), p.seed + 83) - (1 - p.hot / 100),
          );
        to(red ? inks.hot : c0 < 0.5 ? inks.main : inks.deep, mark);
      }

      /* 顆粒：淡色最明顯，深色一點點，留白沒有 */
      if (p.grain) {
        const k = (c2 * (1 - c3) + (1 - c0) * 0.55 + c0 * (1 - c2) * 0.25) * p.grain * 0.62;
        if (k > 0.5) {
          const q = random2(x, y, p.seed) + random2(x, y, p.seed + 1) - 1;
          const s = random2(x, y, p.seed + 2) - 0.5;
          R += (q + s * 0.7) * k;
          G += (q - s * 0.7) * k;
          B += (q + s * 0.4) * k;
        }
      }

      let A = alpha / 255;
      if (p.fade !== 'none') {
        const far = fadePlace(p.fade, (x - x0) / bw, (y - y0) / bh);
        const jag = (hair - 0.5) * 0.24 + (cloud - 0.5) * 0.2;
        const start = edge * 1.12 - 0.02;
        /* 先掉顏色、剩主色的線，再刷成空白 */
        const lose = ease(0, 0.03, far + jag - start);
        const end = p.fadeStyle === 'brush' ? start : start + 0.26;
        const gone = p.fadeStyle === 'line' ? 0 : ease(0, 0.03, far + jag * 1.3 - end);
        if (lose > 0) {
          const smear = ease(0.6, 0.78, hair) * ease(0.5, 0.75, cloud) * (1 - c2) * 0.85;
          const keep: [number, number, number] = [R, G, B];
          R = inks.paper[0];
          G = inks.paper[1];
          B = inks.paper[2];
          to(inks.soft, smear);
          to(inks.main, clamp01(mark * 1.25));
          const [lr, lg, lb] = [R, G, B];
          R = keep[0] + (lr - keep[0]) * lose;
          G = keep[1] + (lg - keep[1]) * lose;
          B = keep[2] + (lb - keep[2]) * lose;
        }
        A *= 1 - gone;
      }
      data[j] = R;
      data[j + 1] = G;
      data[j + 2] = B;
      data[j + 3] = A * 255;
    }
}
