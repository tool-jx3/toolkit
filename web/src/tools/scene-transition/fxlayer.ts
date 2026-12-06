/**
 * 碎裂與燃燒（2026-12-05）用的畫布：不用瀏覽器的 canvas，每一格在 Float32 的 RGBA（直的、未預乘）上自己疊，
 * 所以每個瀏覽器、Node（單元測試）畫出來都逐位元組相同（同剪影的 raster.ts）。
 *
 * - 多邊形、粗線（四邊形）、圓點：用 raster.ts 的 Rasterizer 算覆蓋率（反鋸齒），以一般的透明疊合（over）疊上去；
 * - 多邊形可以貼圖（破片帶著使用者選的圖）：每個像素反算回圖上的位置取色；
 * - 圖片（使用者選的圖）先縮放裁切成畫面大小（PixelSource），這裡只取像素。
 */
import { Rasterizer, type RowSink } from './raster';

/** 畫面大小的圖片（RGBA，寬 × 高 × 4）：使用者選的圖先「裁切填滿、置中」成這個大小 */
export interface PixelSource {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

export type Rgb = readonly [number, number, number];

/** 二維仿射：x' = a x + c y + e、y' = b x + d y + f */
export interface Affine {
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
}

/** 以 (ox, oy) 為原點旋轉 angle、縮放 scale，再平移 (tx, ty) */
export function affineAbout(
  ox: number,
  oy: number,
  scale: number,
  angle: number,
  tx: number,
  ty: number,
): Affine {
  const c = Math.cos(angle) * scale;
  const s = Math.sin(angle) * scale;
  return {
    a: c,
    b: s,
    c: -s,
    d: c,
    e: ox + tx - (c * ox - s * oy),
    f: oy + ty - (s * ox + c * oy),
  };
}

export function invertAffine(m: Affine): Affine {
  const det = m.a * m.d - m.b * m.c || 1e-12;
  const a = m.d / det;
  const b = -m.b / det;
  const c = -m.c / det;
  const d = m.a / det;
  return { a, b, c, d, e: -(a * m.e + c * m.f), f: -(b * m.e + d * m.f) };
}

/** 套用仿射到點列（x0, y0, x1, y1, …），寫進 dst，回傳點數 */
export function transformPoints(dst: Float64Array, src: ArrayLike<number>, m: Affine): number {
  const n = src.length >> 1;
  for (let i = 0; i < n; i++) {
    const x = src[i * 2];
    const y = src[i * 2 + 1];
    dst[i * 2] = m.a * x + m.c * y + m.e;
    dst[i * 2 + 1] = m.b * x + m.d * y + m.f;
  }
  return n;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

export class FxLayer {
  readonly width: number;
  readonly height: number;
  readonly r: Float32Array;
  readonly g: Float32Array;
  readonly b: Float32Array;
  readonly a: Float32Array;
  readonly raster: Rasterizer;
  private scratch = new Float64Array(64);

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    const n = width * height;
    this.r = new Float32Array(n);
    this.g = new Float32Array(n);
    this.b = new Float32Array(n);
    this.a = new Float32Array(n);
    this.raster = new Rasterizer(width, height);
  }

  clear(): void {
    this.a.fill(0);
    this.r.fill(0);
    this.g.fill(0);
    this.b.fill(0);
  }

  /** 一個像素疊上 (r, g, b)、不透明度 sa（over） */
  blend(i: number, r: number, g: number, b: number, sa: number): void {
    if (sa <= 0) return;
    const da = this.a[i];
    if (sa >= 1 || da <= 0) {
      /* 蓋掉底下（不透明），或底下是空的：直接是這個顏色 */
      this.r[i] = r;
      this.g[i] = g;
      this.b[i] = b;
      this.a[i] = sa >= 1 ? 1 : sa;
      return;
    }
    const oa = sa + da * (1 - sa);
    const k = (da * (1 - sa)) / oa;
    const s = sa / oa;
    this.r[i] = r * s + this.r[i] * k;
    this.g[i] = g * s + this.g[i] * k;
    this.b[i] = b * s + this.b[i] * k;
    this.a[i] = oa;
  }

  private ensure(n: number): Float64Array {
    if (this.scratch.length < n * 2) this.scratch = new Float64Array(n * 2);
    return this.scratch;
  }

  /** 填一個多邊形（像素座標的點列）；alpha 乘上覆蓋率 */
  fillPolygon(pts: ArrayLike<number>, color: Rgb, alpha: number, m?: Affine): void {
    const n = pts.length >> 1;
    if (n < 3 || alpha <= 0) return;
    const buf = this.ensure(n);
    if (m) transformPoints(buf, pts, m);
    else for (let i = 0; i < n * 2; i++) buf[i] = pts[i];
    const W = this.width;
    const [cr, cg, cb] = color;
    const sink: RowSink = (y, x0, x1, row) => {
      const o = y * W;
      for (let x = x0; x < x1; x++) {
        const c = row[x] > 1 ? 1 : row[x];
        if (c > 0) this.blend(o + x, cr, cg, cb, c * alpha);
      }
    };
    this.raster.fill(buf, n, sink);
  }

  /**
   * 填一個貼圖的多邊形：pts 是圖上的位置（原本的位置），m 把它搬到畫面上；
   * 每個像素反算回圖上的位置取最近的像素（tint：再往某個顏色混 tintAmount）。
   */
  fillPolygonImage(
    pts: ArrayLike<number>,
    m: Affine,
    img: PixelSource,
    alpha: number,
    tint?: { color: Rgb; amount: number },
  ): void {
    const n = pts.length >> 1;
    if (n < 3 || alpha <= 0) return;
    const buf = this.ensure(n);
    transformPoints(buf, pts, m);
    const inv = invertAffine(m);
    const W = this.width;
    const IW = img.width;
    const IH = img.height;
    const src = img.data;
    const tc = tint?.color ?? [0, 0, 0];
    const ta = tint?.amount ?? 0;
    const sink: RowSink = (y, x0, x1, row) => {
      const o = y * W;
      const py = y + 0.5;
      for (let x = x0; x < x1; x++) {
        const c = row[x] > 1 ? 1 : row[x];
        if (c <= 0) continue;
        const px = x + 0.5;
        const sx = Math.floor(inv.a * px + inv.c * py + inv.e);
        const sy = Math.floor(inv.b * px + inv.d * py + inv.f);
        const ix = sx < 0 ? 0 : sx >= IW ? IW - 1 : sx;
        const iy = sy < 0 ? 0 : sy >= IH ? IH - 1 : sy;
        const k = (iy * IW + ix) * 4;
        const ia = src[k + 3] / 255;
        if (ia <= 0) continue;
        const r = src[k] + (tc[0] - src[k]) * ta;
        const g = src[k + 1] + (tc[1] - src[k + 1]) * ta;
        const b = src[k + 2] + (tc[2] - src[k + 2]) * ta;
        this.blend(o + x, r, g, b, c * alpha * ia);
      }
    };
    this.raster.fill(buf, n, sink);
  }

  /** 粗線（兩端平的四邊形）；寬度 px */
  line(x0: number, y0: number, x1: number, y1: number, width: number, color: Rgb, alpha: number) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    if (len < 1e-6 || alpha <= 0) return;
    const hw = Math.max(0.35, width / 2);
    const nx = (-dy / len) * hw;
    const ny = (dx / len) * hw;
    const q = this.ensure(4);
    q[0] = x0 + nx;
    q[1] = y0 + ny;
    q[2] = x1 + nx;
    q[3] = y1 + ny;
    q[4] = x1 - nx;
    q[5] = y1 - ny;
    q[6] = x0 - nx;
    q[7] = y0 - ny;
    this.fillPolygon(q.subarray(0, 8), color, alpha);
  }

  /** 柔和的圓點：中心 alpha，往外到 radius 線性（soft＝1）或硬邊（soft＝0）變 0 */
  dot(cx: number, cy: number, radius: number, color: Rgb, alpha: number, soft = 1): void {
    if (radius <= 0 || alpha <= 0) return;
    const W = this.width;
    const H = this.height;
    const x0 = Math.max(0, Math.floor(cx - radius));
    const x1 = Math.min(W - 1, Math.ceil(cx + radius));
    const y0 = Math.max(0, Math.floor(cy - radius));
    const y1 = Math.min(H - 1, Math.ceil(cy + radius));
    const [cr, cg, cb] = color;
    const edge = Math.max(0.5, radius * soft);
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        const k = clamp01((radius - d) / edge);
        if (k > 0) this.blend(y * W + x, cr, cg, cb, alpha * k);
      }
  }

  /** 寫進 RGBA（0～255，四捨五入）；完全透明的像素存成 fallback 顏色（同既有效果：透明處也是同一個顏色） */
  toRgba(out: Uint8ClampedArray, fallback: Rgb): void {
    const n = this.width * this.height;
    const to8 = (v: number) => (v <= 0 ? 0 : v >= 255 ? 255 : (v + 0.5) | 0);
    const empty = (to8(fallback[2]) << 16) | (to8(fallback[1]) << 8) | to8(fallback[0]);
    const { r, g, b, a } = this;
    if (out.byteOffset % 4 === 0) {
      /* 一次寫 4 個位元組（小端序：R 在最低位） */
      const u32 = new Uint32Array(out.buffer, out.byteOffset, n);
      for (let i = 0; i < n; i++) {
        const v = a[i];
        const A = v <= 0 ? 0 : v >= 1 ? 255 : (v * 255 + 0.5) | 0;
        u32[i] =
          A === 0
            ? empty >>> 0
            : ((A << 24) | (to8(b[i]) << 16) | (to8(g[i]) << 8) | to8(r[i])) >>> 0;
      }
      return;
    }
    for (let i = 0, o = 0; i < n; i++, o += 4) {
      const v = a[i];
      const A = v <= 0 ? 0 : v >= 1 ? 255 : (v * 255 + 0.5) | 0;
      out[o] = A ? to8(r[i]) : to8(fallback[0]);
      out[o + 1] = A ? to8(g[i]) : to8(fallback[1]);
      out[o + 2] = A ? to8(b[i]) : to8(fallback[2]);
      out[o + 3] = A;
    }
  }
}

/** 把圖片（任何大小的 RGBA）裁切填滿、置中成 W × H（最近的像素；預覽與匯出都用同一套，結果只看像素） */
export function fitCover(src: PixelSource, W: number, H: number): PixelSource {
  if (src.width === W && src.height === H) return src;
  const out = new Uint8ClampedArray(W * H * 4);
  const s = Math.max(W / src.width, H / src.height);
  const ox = (src.width * s - W) / 2;
  const oy = (src.height * s - H) / 2;
  for (let y = 0; y < H; y++) {
    const sy = Math.min(src.height - 1, Math.max(0, Math.floor((y + 0.5 + oy) / s)));
    for (let x = 0; x < W; x++) {
      const sx = Math.min(src.width - 1, Math.max(0, Math.floor((x + 0.5 + ox) / s)));
      const k = (sy * src.width + sx) * 4;
      const o = (y * W + x) * 4;
      out[o] = src.data[k];
      out[o + 1] = src.data[k + 1];
      out[o + 2] = src.data[k + 2];
      out[o + 3] = src.data[k + 3];
    }
  }
  return { width: W, height: H, data: out };
}
