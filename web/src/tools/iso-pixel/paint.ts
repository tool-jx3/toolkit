/** 材料：一個顏色拉出七階色階（暗的偏梅色、亮的偏暖），加上一種紋路 */
import { parseColor } from '@/core/color';

/** 一個像素要的雜訊 0～1（跟著位置，不會跳） */
export function hash(x: number, y: number, k = 0): number {
  let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(k | 0, 2147483647);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
/** 平滑的雜訊 0～1 */
export function soft(x: number, y: number, k = 0): number {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const a = x - i;
  const b = y - j;
  const s = a * a * (3 - 2 * a);
  const t = b * b * (3 - 2 * b);
  return (
    (hash(i, j, k) * (1 - s) + hash(i + 1, j, k) * s) * (1 - t) +
    (hash(i, j + 1, k) * (1 - s) + hash(i + 1, j + 1, k) * s) * t
  );
}
export type Rgb = readonly [number, number, number];
export const rgbOf = (hex: string): Rgb => {
  const c = parseColor(hex);
  return c ? [c.r, c.g, c.b] : [128, 128, 128];
};
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const DARK: Rgb = [38, 24, 40];
const WARM: Rgb = [255, 244, 208];
/** 0 最暗（描邊）… 3 原色 … 6 最亮 */
export function rampOf(hex: string): Rgb[] {
  const c = rgbOf(hex);
  return [
    mix(c, DARK, 0.8),
    mix(c, DARK, 0.52),
    mix(c, DARK, 0.27),
    c,
    mix(c, WARM, 0.2),
    mix(c, WARM, 0.42),
    mix(c, WARM, 0.68),
  ];
}
export const TEXTURES = [
  'plain',
  'grass',
  'dirt',
  'sand',
  'snow',
  'cobble',
  'planks',
  'boards',
  'siding',
  'brick',
  'stone',
  'tiles',
  'slab',
  'roof',
  'thatch',
  'leaf',
  'needle',
  'stripes',
  'books',
  'window',
  'metal',
  'rug',
  'log',
  'bark',
  'lava',
  'timber',
  'cloth',
  'road',
  'mat',
  'ice',
  'water',
  'fall',
] as const;
export type TextureId = (typeof TEXTURES)[number];
export interface Paint {
  ramp: Rgb[];
  /** 紋路用的第二種顏色 */
  other: Rgb[];
  tex: TextureId;
  /** 夜裡自己會亮 */
  glow: boolean;
  /** 沒有描邊（樹葉、草） */
  bare: boolean;
}
/** 哪一面：0 上面、1 右邊（x＋）、2 左邊（y＋）、3 圓的 */
export type Face = 0 | 1 | 2 | 3;
/** 紋路的結果：亮暗加多少、要不要換第二種顏色、這一點是不是透明 */
export const tone = { add: 0, swap: false, skip: false, lit: false };

const line = (v: number, every: number, wide = 0.065) => {
  const f = v / every;
  return (f - Math.floor(f)) * every < wide;
};
/** u、v 是那一面上的位置（一格＝1），px、py 是畫面上的像素，n 是朝向光的程度 */
export function texture(
  tex: TextureId,
  face: Face,
  u: number,
  v: number,
  px: number,
  py: number,
  edge: number,
): void {
  const o = tone;
  o.add = 0;
  o.swap = false;
  o.skip = false;
  o.lit = false;
  switch (tex) {
    case 'plain':
      return;
    case 'grass': {
      const patch = soft(u * 0.9, v * 0.9, 3);
      const h = hash(px >> 1, py, 11);
      o.add = patch > 0.62 ? 0.55 : patch < 0.34 ? -0.55 : 0;
      if (h > 0.93) o.add += 1;
      else if (h < 0.07) o.add -= 0.9;
      if (hash(px >> 1, py >> 1, 5) > 0.994) o.swap = true;
      return;
    }
    case 'dirt': {
      const p = soft(u * 1.6, v * 1.6, 7);
      const h = hash(px >> 1, py, 13);
      o.add = (p - 0.5) * 1.3 + (h > 0.94 ? 0.9 : h < 0.07 ? -0.9 : 0);
      return;
    }
    case 'sand': {
      const h = hash(px, py, 17);
      o.add = Math.sin((u * 0.8 + v * 1.7 + soft(u, v, 9) * 1.6) * 4.2) > 0.86 ? -0.6 : 0;
      o.add += h > 0.96 ? 0.8 : h < 0.035 ? -0.8 : 0;
      return;
    }
    case 'snow': {
      const p = soft(u * 0.8, v * 0.8, 21);
      o.add = p < 0.35 ? -0.7 : 0.4;
      if (hash(px, py, 23) > 0.985) o.add = 2;
      return;
    }
    case 'ice': {
      const w = Math.abs(soft(u * 1.3, v * 1.3, 25) - 0.5);
      o.add = w < 0.03 ? 1.8 : Math.sin((u - v) * 5 + 1) > 0.9 ? 0.9 : -0.1;
      return;
    }
    case 'cobble': {
      /* 不規則的小石頭 */
      const s = 2.6;
      const x = u * s;
      const y = v * s;
      let a = 9;
      let b = 9;
      let id = 0;
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const cx = Math.floor(x) + i;
          const cy = Math.floor(y) + j;
          const dx = x - cx - 0.5 - (hash(cx, cy, 31) - 0.5) * 0.7;
          const dy = y - cy - 0.5 - (hash(cx, cy, 37) - 0.5) * 0.7;
          const d = dx * dx + dy * dy;
          if (d < a) {
            b = a;
            a = d;
            id = hash(cx, cy, 41);
          } else if (d < b) b = d;
        }
      const gap = Math.sqrt(b) - Math.sqrt(a);
      o.add = gap < 0.16 ? -1.2 : (id - 0.5) * 1.3 + (gap < 0.3 ? 0.3 : 0);
      return;
    }
    case 'planks': {
      /* 地板：沿著 u 的長木板 */
      const row = Math.floor(v * 4);
      const at = u + hash(row, 0, 43) * 3;
      const cut = line(at, 1.5, 0.06);
      const id = hash(Math.floor(at / 1.5), row, 47);
      o.add =
        line(v, 0.25, 0.065) || cut
          ? -1.1
          : (id - 0.5) * 1.1 + (hash(px >> 2, py, 53) > 0.88 ? -0.5 : 0);
      return;
    }
    case 'boards': {
      const id = hash(Math.floor(u * 4), 0, 59);
      o.add = line(u, 0.25, 0.065)
        ? -1
        : (id - 0.5) * 0.9 + (hash(px, py >> 2, 61) > 0.9 ? -0.5 : 0);
      return;
    }
    case 'siding':
      o.add = line(v, 0.2, 0.06) ? -0.9 : (hash(0, Math.floor(v * 5), 67) - 0.5) * 0.5;
      return;
    case 'brick': {
      const row = Math.floor(v * 5);
      const x = u * 2.5 + (row & 1) * 0.5;
      const id = hash(Math.floor(x), row, 71);
      if (line(v, 0.2, 0.055) || x - Math.floor(x) < 0.15) o.swap = true;
      else o.add = id > 0.75 ? 0.8 : id < 0.2 ? -0.7 : 0;
      return;
    }
    case 'stone': {
      const row = Math.floor(v * 3.4);
      const x = u * 1.7 + hash(row, 0, 73) * 3;
      const id = hash(Math.floor(x), row, 79);
      const seam = line(v, 1 / 3.4, 0.06) || (x - Math.floor(x)) / 1.7 < 0.06;
      o.add = seam ? -1.1 : (id - 0.5) * 1.3 + (hash(px >> 1, py >> 1, 83) > 0.92 ? -0.6 : 0);
      return;
    }
    case 'slab': {
      const id = hash(Math.floor(u), Math.floor(v), 89);
      o.add = line(u, 1, 0.065) || line(v, 1, 0.065) ? -0.9 : (id - 0.5) * 0.6;
      if (hash(px >> 1, py, 91) > 0.965) o.add -= 0.6;
      return;
    }
    case 'tiles': {
      const x = Math.floor(u * 2);
      const y = Math.floor(v * 2);
      o.swap = ((x + y) & 1) === 1;
      o.add = line(u, 0.5, 0.05) || line(v, 0.5, 0.05) ? -0.4 : 0;
      return;
    }
    case 'roof': {
      const row = Math.floor(v * 5.5);
      const x = u * 4 + (row & 1) * 0.5;
      const id = hash(Math.floor(x), row, 97);
      const f = v * 5.5 - row;
      o.add = f < 0.3 ? -0.9 : x - Math.floor(x) < 0.22 ? -0.5 : f > 0.75 ? 0.7 : (id - 0.5) * 0.7;
      return;
    }
    case 'thatch': {
      const h = hash(px, py >> 2, 101);
      o.add = h > 0.72 ? 0.8 : h < 0.25 ? -0.8 : 0;
      if (line(v, 0.42, 0.07)) o.add -= 0.9;
      return;
    }
    case 'leaf': {
      /* 一團一團的葉子，邊緣不整齊 */
      const big = soft(px / 5, py / 4, 103);
      const h = hash(px >> 1, py >> 1, 107);
      o.add = (big - 0.5) * 2.4 + (h > 0.8 ? 0.8 : h < 0.2 ? -0.8 : 0);
      o.skip = edge < 0.1 && hash(px >> 1, py >> 1, 109) > 0.5;
      o.swap = hash(px >> 1, py >> 1, 113) > 0.93;
      return;
    }
    case 'needle': {
      const h = hash(px >> 1, py, 127);
      o.add = (v * 5 - Math.floor(v * 5) < 0.35 ? -1 : 0.4) + (h > 0.75 ? 0.7 : h < 0.2 ? -0.6 : 0);
      o.skip = edge < 0.12 && hash(px, py >> 1, 131) > 0.5;
      return;
    }
    case 'stripes':
      o.swap = (Math.floor(u * 5 + 0.01) & 1) === 1;
      return;
    case 'books': {
      /* 書架：一層一層、一本一本 */
      const f = v * 3 - Math.floor(v * 3);
      const id = hash(Math.floor(u * 11), Math.floor(v * 3), 137);
      if (f < 0.2) {
        o.add = 0.3;
      } else if (f > 0.55 + id * 0.35) o.add = -1.7;
      else {
        o.swap = true;
        o.add = (id - 0.5) * 3.4;
      }
      return;
    }
    case 'window':
      o.add = (u + v * 0.9) % 0.5 < 0.12 ? 1.4 : 0;
      o.lit = true;
      return;
    case 'metal':
      o.add = edge > 0.75 ? 1.6 : edge < 0.25 ? -0.6 : 0;
      return;
    case 'rug': {
      const x = u - Math.floor(u);
      const y = v - Math.floor(v);
      o.swap = Math.abs(Math.abs(x - 0.5) + Math.abs(y - 0.5) - 0.32) < 0.055;
      return;
    }
    case 'log':
      if (face === 0 || face === 3) o.add = Math.sin(edge * 14) > 0.3 ? -0.5 : 0.3;
      else o.add = line(v, 0.25, 0.08) ? -1.2 : line(v + 0.1, 0.25, 0.07) ? 0.6 : 0;
      return;
    case 'bark':
      o.add = hash(px, py >> 2, 139) > 0.7 ? -0.9 : 0.2;
      return;
    case 'lava': {
      const p = Math.abs(soft(u * 1.7, v * 1.7, 149) - 0.5);
      if (p < 0.13) {
        o.swap = true;
        o.lit = true;
        o.add = p < 0.05 ? 1.6 : 0;
      } else o.add = -0.6;
      return;
    }
    case 'timber': {
      /* 露出木頭架子的白牆 */
      const x = u - Math.floor(u);
      const y = v - Math.floor(v);
      o.swap =
        x < 0.1 || x > 0.93 || y < 0.1 || y > 0.92 || Math.abs(x - y) < 0.05 + 0.02 * (px & 1);
      return;
    }
    case 'cloth':
      o.add = Math.sin(u * 22) > 0.55 ? -0.7 : 0;
      return;
    case 'road': {
      o.add = hash(px, py, 151) > 0.95 ? 0.5 : hash(px, py, 157) > 0.96 ? -0.5 : 0;
      return;
    }
    case 'mat':
      o.add = line(u, 1, 0.09) ? -1.4 : (py & 1) === 0 ? -0.35 : 0.1;
      return;
    default:
      return;
  }
}
