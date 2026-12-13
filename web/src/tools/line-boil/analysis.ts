/**
 * 原圖的分析（規格 3.3）：換圖或換長邊上限時算一次，之後每一張都用它。
 *
 * - 邊緣：亮度與不透明度各做 Sobel；方向取「從暗的線往亮的外側」（不透明度的梯度比亮度明顯時改用「從裡往外」），
 *   強度＝max(亮度 × 0.65, 不透明度 × 0.75)，再擴成線條周圍柔和的一圈（輪廓集中度用）。
 * - 線稿訊號（線稿化）：邊緣 × 0.72 ＋ 暗線（寬模糊 − 亮度）× 2.6 ＋ 局部對比（寬模糊 − 窄模糊）× 1.2。
 * - 墨線的比重與塗色層（手繪色偏）：暗線與亮度梯度算出「這裡是墨線」的程度；塗色層把墨線底下的像素用旁邊的塗色補起來
 *   （3 次，每次從 8 個鄰居挑最不像墨線、最不透明的那個混進來），之後塗色層單獨位移，線不會被複製成兩條。
 *
 * 亮度把透明的地方當成白紙（透明的立繪外框也算一條暗線）。模糊用共用的方框模糊（`@/core/image` 的 boxBlurPlane）。
 * 純函式：主執行緒、Worker、Node 都能跑。
 */
import { boxBlurPlane } from '@/core/image/filters';

export interface BoilImage {
  width: number;
  height: number;
  /** 直接存色的 RGBA */
  rgba: Uint8ClampedArray;
}

export interface Analysis extends BoilImage {
  /** 線條的法線方向（單位向量；平坦的地方 0） */
  nx: Float32Array;
  ny: Float32Array;
  /** 邊緣的比重 0～1（線條與周圍一圈） */
  edge: Float32Array;
  /** 線稿訊號 0～1（線稿化才算） */
  sketch: Float32Array | null;
  /** 墨線的比重 0～1（手繪色偏才算） */
  ink: Float32Array | null;
  /** 塗色層（預乘的 R、G、B，不透明度 0～255；手繪色偏才算） */
  fill: { r: Float32Array; g: Float32Array; b: Float32Array; a: Float32Array } | null;
}

/** 分析的中間結果（線稿訊號、墨線比重要用；算完基本的分析就留著，到換圖為止） */
interface Planes {
  lum: Float32Array;
  /** 寬、窄兩種模糊（第一次用到才算） */
  wide: Float32Array | null;
  small: Float32Array | null;
  /** 亮度的 Sobel 強度 */
  lumMag: Float32Array;
  /** 邊緣（擴散之前） */
  raw: Float32Array;
}

const planesOf = new WeakMap<Analysis, Planes>();

/** 基本的分析：法線與邊緣比重（四種模式都要） */
export function analyze(img: BoilImage): Analysis {
  const { width: w, height: h, rgba } = img;
  const n = w * h;
  const lum = new Float32Array(n);
  const alpha = new Float32Array(n);
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    const a = rgba[p + 3] / 255;
    const y = (0.299 * rgba[p] + 0.587 * rgba[p + 1] + 0.114 * rgba[p + 2]) / 255;
    alpha[i] = a;
    lum[i] = y * a + (1 - a);
  }
  const nx = new Float32Array(n);
  const ny = new Float32Array(n);
  const raw = new Float32Array(n);
  const lumMag = new Float32Array(n);
  for (let y = 0; y < h; y++) {
    const up = (y > 0 ? y - 1 : 0) * w;
    const row = y * w;
    const down = (y < h - 1 ? y + 1 : h - 1) * w;
    for (let x = 0; x < w; x++) {
      const l = x > 0 ? x - 1 : 0;
      const r = x < w - 1 ? x + 1 : w - 1;
      /* Sobel：橫向（右減左）與縱向（下減上） */
      const lx =
        lum[up + r] -
        lum[up + l] +
        2 * (lum[row + r] - lum[row + l]) +
        lum[down + r] -
        lum[down + l];
      const ly =
        lum[down + l] +
        2 * lum[down + x] +
        lum[down + r] -
        lum[up + l] -
        2 * lum[up + x] -
        lum[up + r];
      const ax =
        alpha[up + r] -
        alpha[up + l] +
        2 * (alpha[row + r] - alpha[row + l]) +
        alpha[down + r] -
        alpha[down + l];
      const ay =
        alpha[down + l] +
        2 * alpha[down + x] +
        alpha[down + r] -
        alpha[up + l] -
        2 * alpha[up + x] -
        alpha[up + r];
      const ml = Math.hypot(lx, ly);
      const ma = Math.hypot(ax, ay);
      const i = row + x;
      /* 立繪的外框（不透明度的梯度明顯）時，方向改成「從裡往外」 */
      const useAlpha = ma * 0.85 > ml;
      const gx = useAlpha ? -ax : lx;
      const gy = useAlpha ? -ay : ly;
      const m = useAlpha ? ma : ml;
      if (m > 1e-4) {
        nx[i] = gx / m;
        ny[i] = gy / m;
      }
      lumMag[i] = ml;
      const e = Math.max(ml * 0.65, ma * 0.75);
      raw[i] = e < 1 ? e : 1;
    }
  }
  /* 線條周圍擴成柔和的一圈：方框模糊兩次（半徑 4、6）× 2.8，和原本的邊緣取大的 */
  const halo = boxBlurPlane(boxBlurPlane(raw, w, h, 4), w, h, 6);
  const edge = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const v = Math.max(raw[i], halo[i] * 2.8);
    edge[i] = v < 1 ? v : 1;
  }
  const out: Analysis = {
    width: w,
    height: h,
    rgba,
    nx,
    ny,
    edge,
    sketch: null,
    ink: null,
    fill: null,
  };
  planesOf.set(out, { lum, wide: null, small: null, lumMag, raw });
  return out;
}

/** 寬、窄兩種模糊的亮度（線稿訊號與墨線比重用；第一次用到才算） */
function blurred(a: Analysis): Planes & { wide: Float32Array; small: Float32Array } {
  const pl = planesOf.get(a);
  if (!pl) throw new Error('analysis planes missing');
  const small = pl.small ?? boxBlurPlane(pl.lum, a.width, a.height, 2);
  const wide =
    pl.wide ?? boxBlurPlane(boxBlurPlane(pl.lum, a.width, a.height, 5), a.width, a.height, 5);
  pl.small = small;
  pl.wide = wide;
  return { ...pl, small, wide };
}

/** 線稿訊號（線稿化）：第一次用到時算 */
export function ensureSketch(a: Analysis): Float32Array {
  if (a.sketch) return a.sketch;
  const { lum, wide, small, raw } = blurred(a);
  const n = a.width * a.height;
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const dark = Math.max(0, wide[i] - lum[i]);
    const contrast = Math.max(0, wide[i] - small[i]);
    const v = raw[i] * 0.72 + dark * 2.6 + contrast * 1.2;
    out[i] = v < 1 ? v : 1;
  }
  a.sketch = out;
  return out;
}

/** 墨線比重與塗色層（手繪色偏）：第一次用到時算 */
export function ensureFill(a: Analysis): NonNullable<Analysis['fill']> {
  if (a.fill && a.ink) return a.fill;
  const { lum, wide, lumMag } = blurred(a);
  const { width: w, height: h, rgba } = a;
  const n = w * h;
  const ink = new Float32Array(n);
  let r = new Float32Array(n);
  let g = new Float32Array(n);
  let b = new Float32Array(n);
  let al = new Float32Array(n);
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    const av = rgba[p + 3];
    const an = av / 255;
    r[i] = rgba[p] * an;
    g[i] = rgba[p + 1] * an;
    b[i] = rgba[p + 2] * an;
    al[i] = av;
    const dark = Math.max(0, wide[i] - lum[i]);
    const score = (dark - 0.035) * 5.2 + (lumMag[i] - 0.25) * 0.55;
    ink[i] = (score <= 0 ? 0 : score >= 1 ? 1 : score) * an;
  }
  a.ink = ink;
  /* 墨線底下補上旁邊的塗色：3 次 */
  let level = new Float32Array(ink);
  const near = new Int32Array(8);
  for (let pass = 0; pass < 3; pass++) {
    const r2 = new Float32Array(r);
    const g2 = new Float32Array(g);
    const b2 = new Float32Array(b);
    const a2 = new Float32Array(al);
    const l2 = new Float32Array(level);
    for (let y = 0; y < h; y++) {
      const up = (y > 0 ? y - 1 : 0) * w;
      const row = y * w;
      const down = (y < h - 1 ? y + 1 : h - 1) * w;
      for (let x = 0; x < w; x++) {
        const i = row + x;
        const own = level[i];
        if (own < 0.22) continue;
        const l = x > 0 ? x - 1 : 0;
        const rr = x < w - 1 ? x + 1 : w - 1;
        /* 上、下、左、右、再四個斜角（同分時先看到的優先） */
        near[0] = up + x;
        near[1] = down + x;
        near[2] = row + l;
        near[3] = row + rr;
        near[4] = up + l;
        near[5] = up + rr;
        near[6] = down + l;
        near[7] = down + rr;
        let best = i;
        let topScore = -1;
        for (let k = 0; k < 8; k++) {
          const j = near[k];
          if (al[j] < 16) continue;
          const sc = (1 - level[j]) * 2 + (al[j] / 255) * 0.5;
          if (sc > topScore) {
            topScore = sc;
            best = j;
          }
        }
        if (best === i || topScore <= (1 - own) * 2) continue;
        const k = own < 0.92 ? own : 0.92;
        r2[i] = r[i] * (1 - k) + r[best] * k;
        g2[i] = g[i] * (1 - k) + g[best] * k;
        b2[i] = b[i] * (1 - k) + b[best] * k;
        a2[i] = Math.max(al[i], al[best] * k);
        l2[i] = level[best] * 0.7;
      }
    }
    r = r2;
    g = g2;
    b = b2;
    al = a2;
    level = l2;
  }
  a.fill = { r, g, b, a: al };
  return a.fill;
}
