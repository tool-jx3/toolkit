/**
 * 黑白照片質感的圖版（純計算，Node 也能跑）：一張圖版是每個像素的亮度（0～1）與不透明度（0～1）。
 * 內建的「照片」沒有用任何相片，全部由高度圖、方塊、樹枝等算出來；同樣的種類、尺寸、號碼畫出來一定一樣。
 */
export interface Plate {
  width: number;
  height: number;
  /** 亮度 0～1 */
  light: Float32Array;
  /** 不透明度 0～1（天空是 0） */
  alpha: Float32Array;
}
export const newPlate = (width: number, height: number): Plate => ({
  width,
  height,
  light: new Float32Array(width * height),
  alpha: new Float32Array(width * height),
});

export const clamp = (v: number, lo = 0, hi = 1): number => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const step = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** 亂數（mulberry32）：同一個號碼同一串 */
export function rng(seed: number): () => number {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Noise = (x: number, y: number) => number;
/** 梯度雜訊，約 −1～1 */
export function noise2(seed: number): Noise {
  const rand = rng(seed);
  const p = new Uint8Array(512);
  const base = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const t = base[i]!;
    base[i] = base[j]!;
    base[j] = t;
  }
  for (let i = 0; i < 512; i++) p[i] = base[i & 255]!;
  const gx = new Float32Array(256);
  const gy = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    const a = rand() * Math.PI * 2;
    gx[i] = Math.cos(a);
    gy[i] = Math.sin(a);
  }
  return (x, y) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = x - xi;
    const fy = y - yi;
    const X = xi & 255;
    const Y = yi & 255;
    const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
    const v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const a = p[X]! + Y;
    const b = p[X + 1]! + Y;
    const g00 = p[a]!;
    const g10 = p[b]!;
    const g01 = p[a + 1]!;
    const g11 = p[b + 1]!;
    const n00 = gx[g00]! * fx + gy[g00]! * fy;
    const n10 = gx[g10]! * (fx - 1) + gy[g10]! * fy;
    const n01 = gx[g01]! * fx + gy[g01]! * (fy - 1);
    const n11 = gx[g11]! * (fx - 1) + gy[g11]! * (fy - 1);
    const s = n00 + (n10 - n00) * u;
    return (s + (n01 + (n11 - n01) * u - s) * v) * 1.5;
  };
}
/** 疊好幾層的雜訊 */
export function fbm(n: Noise, x: number, y: number, octaves: number, gain = 0.5): number {
  let sum = 0;
  let amp = 1;
  let norm = 0;
  let f = 1;
  for (let i = 0; i < octaves; i++) {
    sum += amp * n(x * f + i * 17.3, y * f - i * 9.1);
    norm += amp;
    amp *= gain;
    f *= 2.03;
  }
  return sum / norm;
}
/** 有稜線的雜訊 0～1（山） */
export function ridged(n: Noise, x: number, y: number, octaves: number): number {
  let sum = 0;
  let amp = 0.5;
  let prev = 1;
  let f = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    let v = 1 - Math.abs(n(x * f + i * 31.7, y * f + i * 11.9));
    v *= v;
    sum += v * amp * prev;
    norm += amp;
    prev = clamp(v * 1.4);
    amp *= 0.52;
    f *= 2.07;
  }
  return sum / norm;
}

/** 一個像素疊上去 */
export function put(p: Plate, x: number, y: number, light: number, a = 1): void {
  if (x < 0 || y < 0 || x >= p.width || y >= p.height) return;
  const i = y * p.width + x;
  const under = p.alpha[i]! * (1 - a);
  const out = a + under;
  if (out <= 0) return;
  p.light[i] = (light * a + p.light[i]! * under) / out;
  p.alpha[i] = out;
}
/** 直的一條（邊緣照覆蓋的比例） */
export function column(
  p: Plate,
  x: number,
  y0: number,
  y1: number,
  light: (y: number) => number,
  a = 1,
): void {
  const top = Math.max(0, Math.floor(y0));
  const end = Math.min(p.height, Math.ceil(y1));
  for (let y = top; y < end; y++) {
    const cover = Math.min(y + 1, y1) - Math.max(y, y0);
    if (cover > 0) put(p, x, y, light(y), a * Math.min(1, cover));
  }
}
/** 梯形：左右兩邊直的，上下是斜線（建築物的一面牆）；light 收到面上的 u、v（0～1） */
export function wall(
  p: Plate,
  xa: number,
  ta: number,
  ba: number,
  xb: number,
  tb: number,
  bb: number,
  light: (u: number, v: number, x: number, y: number) => number,
  a = 1,
): void {
  const from = Math.max(0, Math.floor(xa));
  const to = Math.min(p.width, Math.ceil(xb));
  const span = Math.max(1e-6, xb - xa);
  for (let x = from; x < to; x++) {
    const cover = Math.min(x + 1, xb) - Math.max(x, xa);
    if (cover <= 0) continue;
    const u = clamp((x + 0.5 - xa) / span);
    const top = lerp(ta, tb, u);
    const bottom = lerp(ba, bb, u);
    const h = Math.max(1e-6, bottom - top);
    column(p, x, top, bottom, (y) => light(u, clamp((y + 0.5 - top) / h), x, y), a * cover);
  }
}
/** 有粗細的線段（兩端可以不同粗） */
export function limb(
  p: Plate,
  x0: number,
  y0: number,
  r0: number,
  x1: number,
  y1: number,
  r1: number,
  light: (side: number, along: number) => number,
): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len2 = dx * dx + dy * dy || 1e-6;
  const len = Math.sqrt(len2);
  const R = Math.max(r0, r1) + 1;
  const ax = Math.max(0, Math.floor(Math.min(x0, x1) - R));
  const bx = Math.min(p.width - 1, Math.ceil(Math.max(x0, x1) + R));
  const ay = Math.max(0, Math.floor(Math.min(y0, y1) - R));
  const by = Math.min(p.height - 1, Math.ceil(Math.max(y0, y1) + R));
  for (let y = ay; y <= by; y++)
    for (let x = ax; x <= bx; x++) {
      const px = x + 0.5 - x0;
      const py = y + 0.5 - y0;
      const t = clamp((px * dx + py * dy) / len2);
      const d = Math.hypot(px - dx * t, py - dy * t);
      const r = lerp(r0, r1, t);
      const cover = clamp(r + 0.5 - d);
      if (cover <= 0) continue;
      const side = clamp((px * dy - py * dx) / len / Math.max(r, 0.5), -1, 1);
      put(p, x, y, light(side, t), cover * Math.min(1, r * 2));
    }
}
