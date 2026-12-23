/** 圖片的質感：把任何一張圖轉成兩色的高反差、網點、雕版線、剪影…（結果記在快取裡） */

import { clamp, rng, step } from '@/core/artlib/photo/plate';
import { type DrawableImage, imageSize } from '@/core/image';
import type { Look } from '../model';
import { type Ctx, type Layer, layer, rgb } from './base';

export interface Treat {
  /** 圖的識別（同一張圖同一個字串） */
  key: string;
  img: DrawableImage;
  w: number;
  h: number;
  /** cover＝填滿框、contain＝整張放進去 */
  fit: 'cover' | 'contain';
  look: Look;
  /** 暗的地方、亮的地方的顏色 */
  dark: string;
  bright: string;
  light: number;
  contrast: number;
  blur: number;
  grain: number;
  zoom: number;
  px: number;
  py: number;
}

const cache = new Map<string, Layer>();
let pixels = 0;
const LIMIT = 48_000_000;
function remember(key: string, c: Layer): Layer {
  cache.set(key, c);
  pixels += c.width * c.height;
  for (const [k, v] of cache) {
    if (pixels <= LIMIT || k === key) break;
    cache.delete(k);
    pixels -= v.width * v.height;
  }
  return c;
}
/** 算起來慢的一張圖（立體的東西、大理石…）：同一個字串只算一次 */
export function memo(key: string, make: () => Layer): Layer {
  const hit = cache.get(key);
  if (!hit) return remember(key, make());
  cache.delete(key);
  cache.set(key, hit);
  return hit;
}
/** 固定的雜訊（顆粒） */
const NOISE = (() => {
  const r = rng(5);
  return Float32Array.from({ length: 1 << 16 }, () => r() - 0.5);
})();

/** 方框模糊兩次（四個通道，先乘好不透明度） */
function soften(d: Float32Array, w: number, h: number, r: number): void {
  const tmp = new Float32Array(d.length);
  const pass = (
    src: Float32Array,
    dst: Float32Array,
    n: number,
    lines: number,
    dx: number,
    dy: number,
  ) => {
    const inv = 1 / (r * 2 + 1);
    for (let y = 0; y < lines; y++) {
      for (let c = 0; c < 4; c++) {
        const base = y * dy + c;
        let sum = 0;
        for (let i = -r; i <= r; i++) sum += src[base + clamp(i, 0, n - 1) * dx]!;
        for (let x = 0; x < n; x++) {
          dst[base + x * dx] = sum * inv;
          sum +=
            src[base + Math.min(n - 1, x + r + 1) * dx]! - src[base + Math.max(0, x - r) * dx]!;
        }
      }
    }
  };
  for (let i = 0; i < 2; i++) {
    pass(d, tmp, w, h, 4, w * 4);
    pass(tmp, d, h, w, w * 4, 4);
  }
}
/** 把圖放進 w × h（px）的框 */
function place(ctx: Ctx, t: Treat, w: number, h: number, spread: number): void {
  const s = imageSize(t.img);
  /* 去背的東西糊開來要有地方，先縮小一圈 */
  const m = t.fit === 'contain' ? Math.min(spread * 2, Math.min(w, h) * 0.3) : 0;
  const f =
    t.fit === 'cover'
      ? Math.max(w / s.width, h / s.height)
      : Math.min((w - m * 2) / s.width, (h - m * 2) / s.height);
  const k = (f * t.zoom) / 100;
  const dw = s.width * k;
  const dh = s.height * k;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    t.img as CanvasImageSource,
    (w - dw) * (t.fit === 'cover' || t.zoom !== 100 ? t.px / 100 : 0.5),
    (h - dh) * (t.fit === 'cover' || t.zoom !== 100 ? t.py / 100 : 0.5),
    dw,
    dh,
  );
}

/** 處理好的圖（k＝畫布一單位是幾個像素） */
export function treat(t: Treat, k: number): Layer {
  const key = [
    t.key,
    Math.round(t.w * k),
    Math.round(t.h * k),
    t.fit,
    t.look,
    t.dark,
    t.bright,
    t.light,
    t.contrast,
    t.blur,
    t.grain,
    t.zoom,
    t.px,
    t.py,
  ].join('|');
  return memo(key, () => develop(t, k));
}
function develop(t: Treat, k: number): Layer {
  /* 糊的圖用小一點的畫布算，放大回去一樣糊 */
  const radius = ((t.blur / 100) ** 1.5 * Math.min(t.w, t.h) * k) / 5;
  const down = Math.max(1, Math.min(8, Math.floor(radius / 6)));
  const q = k / down;
  const { canvas, ctx } = layer(t.w, t.h, q);
  const w = canvas.width;
  const h = canvas.height;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  place(ctx, t, w, h, radius / down);
  if (t.look === 'color' && !t.blur && !t.light && !t.contrast && !t.grain) return canvas;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  if (radius >= 1) {
    const f = new Float32Array(d.length);
    for (let i = 0; i < d.length; i += 4) {
      const a = d[i + 3]! / 255;
      f[i] = d[i]! * a;
      f[i + 1] = d[i + 1]! * a;
      f[i + 2] = d[i + 2]! * a;
      f[i + 3] = d[i + 3]!;
    }
    soften(f, w, h, Math.max(1, Math.round(radius / down)));
    for (let i = 0; i < d.length; i += 4) {
      const a = f[i + 3]! / 255 || 1;
      d[i] = f[i]! / a;
      d[i + 1] = f[i + 1]! / a;
      d[i + 2] = f[i + 2]! / a;
      d[i + 3] = f[i + 3]!;
    }
  }
  const gain = 2 ** (t.contrast / 40);
  const lift = t.light / 200;
  const g = t.grain / 100;
  if (t.look === 'color') {
    for (let i = 0, n = 0; i < d.length; i += 4, n++) {
      const e = NOISE[(n * 31 + (n >> 9) * 7) & 65535]! * g * 90 + lift * 255;
      for (let c = 0; c < 3; c++) d[i + c] = (d[i + c]! - 128) * gain + 128 + e;
    }
    ctx.putImageData(img, 0, 0);
    return canvas;
  }
  const [r0, g0, b0] = rgb(t.dark);
  const [r1, g1, b1] = rgb(t.bright);
  const L = new Float32Array(w * h);
  for (let i = 0, n = 0; n < L.length; i += 4, n++) {
    const v = (d[i]! * 0.3 + d[i + 1]! * 0.59 + d[i + 2]! * 0.11) / 255;
    L[n] = clamp((v - 0.5) * gain + 0.5 + lift);
  }
  const cell = Math.max(3.2, 6.5 * q);
  const cos = Math.cos(0.42);
  const sin = Math.sin(0.42);
  for (let y = 0, n = 0; y < h; y++) {
    for (let x = 0; x < w; x++, n++) {
      const i = n * 4;
      const a = d[i + 3]!;
      if (!a) continue;
      let v = L[n]!;
      const e = g ? NOISE[(n * 31 + y * 977) & 65535]! * g : 0;
      switch (t.look) {
        case 'hard': {
          const m = step(0.3, 0.66, v + e * 0.8);
          v = m * 0.92 + v * 0.08;
          break;
        }
        case 'poster':
          v = Math.round(clamp(v + e * 0.35) * 4) / 4;
          break;
        case 'dots': {
          const u = (x * cos + y * sin) / cell;
          const s = (y * cos - x * sin) / cell;
          const fx = u - Math.floor(u) - 0.5;
          const fy = s - Math.floor(s) - 0.5;
          const wave = 0.5 - (Math.cos(fx * Math.PI * 2) + Math.cos(fy * Math.PI * 2)) / 4;
          v = step(-0.14, 0.14, v + e * 0.3 - (1 - wave));
          break;
        }
        case 'engrave': {
          /* 線的粗細跟著明暗，線的方向跟著亮度起伏彎一點 */
          const bend = v * 1.6;
          const s = (y + x * 0.16) / (cell * 0.72) + bend;
          const wave = Math.abs(s - Math.floor(s) - 0.5) * 2;
          const cross = Math.abs(((x - y * 0.5) / (cell * 0.72)) % 1);
          let m = step(-0.16, 0.16, v * 1.12 + e * 0.4 - wave);
          if (v < 0.3) m *= step(-0.16, 0.16, v * 3 - Math.abs(cross - 0.5) * 2 + 0.25);
          v = m;
          break;
        }
        case 'flat':
          v = clamp(e * 1.3 + (e > 0 ? v * g * 0.4 : 0));
          break;
        case 'edge': {
          const xl = x ? n - 1 : n;
          const xr = x < w - 1 ? n + 1 : n;
          const yu = y ? n - w : n;
          const yd = y < h - 1 ? n + w : n;
          const A = (m: number) => d[m * 4 + 3]! / 255;
          const P = (m: number) => L[m]! * A(m);
          const s =
            Math.hypot(P(xr) - P(xl), P(yd) - P(yu)) * 1.7 +
            Math.hypot(A(xr) - A(xl), A(yd) - A(yu)) * 0.9;
          v = step(0.14, 0.55, s);
          break;
        }
        default:
          v = clamp(v + e * 0.7);
      }
      d[i] = r0 + (r1 - r0) * v;
      d[i + 1] = g0 + (g1 - g0) * v;
      d[i + 2] = b0 + (b1 - b0) * v;
    }
  }
  if (t.look === 'edge')
    for (let n = 0; n < L.length; n++) {
      const i = n * 4;
      const v =
        Math.abs(r1 - r0) + Math.abs(g1 - g0) + Math.abs(b1 - b0) > 0
          ? (Math.abs(d[i]! - r0) + Math.abs(d[i + 1]! - g0) + Math.abs(d[i + 2]! - b0)) /
            (Math.abs(r1 - r0) + Math.abs(g1 - g0) + Math.abs(b1 - b0))
          : 0;
      d[i + 3] = d[i + 3]! * v;
      d[i] = r1;
      d[i + 1] = g1;
      d[i + 2] = b1;
    }
  ctx.putImageData(img, 0, 0);
  return canvas;
}
