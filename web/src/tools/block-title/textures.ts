/**
 * 方塊的材質：每一種是一個小函式，給格點座標，回傳 0～2（暗、中、亮，可以有小數），3 以上是點綴的顏色。
 * 顏色另外給，所以同一種花紋可以換成任何配色。全部自己寫，沒有取用任何遊戲的貼圖。
 */
import type { FinishId } from './finish';

export type Shade = (x: number, y: number, h: number, seed: number) => number;
export type Ramp4 = readonly [light: string, base: string, dark: string, accent: string];
export const TEXTURE_GROUPS = ['石頭與金屬', '自然', '魔法', '圖樣'] as const;
export interface TextureDef {
  name: string;
  group: (typeof TEXTURE_GROUPS)[number];
  colors: Ramp4;
  outline: string;
  finish?: readonly FinishId[];
  shade: Shade;
}

/** 0～1 的固定亂數 */
export const hash = (x: number, y: number, s: number): number => {
  let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1103515245);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
export const mod = (a: number, n: number): number => ((a % n) + n) % n;
/** 平滑的雜訊，0～1 */
export const noise = (x: number, y: number, s: number): number => {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [fx, fy] = [x - i, y - j];
  const [u, v] = [fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)];
  const a = hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u;
  const b = hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u;
  return a * (1 - v) + b * v;
};
/** 碎塊：edge 越小越靠近交界，id 是那一塊的亂數 */
const shards = (x: number, y: number, size: number, s: number) => {
  const [i, j] = [Math.floor(x / size), Math.floor(y / size)];
  let [a, b, id] = [9e9, 9e9, 0];
  for (let q = j - 1; q <= j + 1; q++)
    for (let p = i - 1; p <= i + 1; p++) {
      const d = Math.hypot(
        x - (p + 0.15 + 0.7 * hash(p, q, s)) * size,
        y - (q + 0.15 + 0.7 * hash(p, q, s + 1)) * size,
      );
      if (d < a) {
        b = a;
        a = d;
        id = hash(p, q, s + 2);
      } else if (d < b) b = d;
    }
  return { edge: b - a, id };
};
/** 從上到下 0～1；側面會走到字的外面，所以要夾住 */
const fall = (y: number, h: number) => Math.max(0, Math.min(1, y / Math.max(1, h)));
const step = (v: number, n = 5) => Math.round(v * n) / n;
const grain = (x: number, y: number, s: number, k: number) => (hash(x, y, s) - 0.5) * k;

const DEFS = {
  stone: {
    name: '裂紋石板',
    group: '石頭與金屬',
    colors: ['#dcd4cd', '#b3a8a2', '#544c49', '#8f857f'],
    outline: '#0d0a0a',
    shade: (x, y, h, s) => {
      /* 大小不一的石板，縫是一格寬的折線 */
      const row = Math.floor((y + 3) / 10);
      const v = mod(y + 3, 10);
      const wide = 10 + Math.floor(hash(row, 3, s) * 6);
      const px = x + Math.floor(hash(row, 5, s) * 13) + (v > 5 ? 2 : 0);
      if (mod(px, wide) === 0 && hash(Math.floor(px / wide), row, s + 7) < 0.75) return 0;
      if (v === 0 && hash(Math.floor(px / 5), row, s) < 0.7) return 0;
      const id = hash(Math.floor(px / wide), row, s + 4);
      return step(1 + (id - 0.45) * 0.5 + (0.5 - fall(y, h)) * 0.8 + grain(x, y, s, 0.14), 8);
    },
  },
  cobble: {
    name: '卵石牆',
    group: '石頭與金屬',
    colors: ['#c3c7cc', '#868b92', '#363a40', '#6b7a5a'],
    outline: '#101114',
    shade: (x, y, _h, s) => {
      const c = shards(x, y, 9, s);
      if (c.edge < 1.3) return 0;
      return step(0.7 + c.id * 0.7 + (c.edge > 4.5 ? 0.35 : 0) + grain(x, y, s, 0.25), 4);
    },
  },
  brick: {
    name: '紅磚牆',
    group: '石頭與金屬',
    colors: ['#e58d68', '#b4543c', '#451f1c', '#d9c7b0'],
    outline: '#1c0c0a',
    shade: (x, y, _h, s) => {
      const row = Math.floor(y / 5);
      const px = x + (mod(row, 2) ? 5 : 0);
      if (!mod(px, 10) || !mod(y, 5)) return 0;
      const id = hash(Math.floor(px / 10), row, s);
      return step(0.75 + id * 0.7 + (mod(y, 5) === 1 ? 0.4 : 0) + grain(x, y, s, 0.3), 4);
    },
  },
  iron: {
    name: '鉚釘鐵板',
    group: '石頭與金屬',
    colors: ['#eef2f5', '#a9b3bc', '#4c5660', '#7d8892'],
    outline: '#0c1014',
    finish: ['bevel'],
    shade: (x, y, _h, s) => {
      const [u, v] = [mod(x, 14), mod(y, 14)];
      if (!u || !v) return 0.1;
      const near = (a: number, b: number) => Math.abs(u - a) + Math.abs(v - b);
      const d = Math.min(near(3, 3), near(11, 3), near(3, 11), near(11, 11));
      if (d < 2) return d ? 0.45 : 2;
      return step(1 + (hash(0, y, s) - 0.5) * 0.5 + (u === 1 || v === 1 ? 0.4 : 0));
    },
  },
  gold: {
    name: '黃金',
    group: '石頭與金屬',
    colors: ['#fff3a8', '#f5b81f', '#a85606', '#ffffff'],
    outline: '#3a1700',
    finish: ['bevel', 'shine'],
    shade: (x, y, h, s) => step(1.75 - fall(y, h) * 1.35 + grain(x >> 1, y >> 1, s, 0.25), 6),
  },
  copper: {
    name: '生鏽的銅',
    group: '石頭與金屬',
    colors: ['#f0a274', '#c06a45', '#6a3324', '#57b196'],
    outline: '#1d0e0a',
    shade: (x, y, h, s) => {
      if (!mod(y, 10)) return 0.1;
      const rust = noise(x / 6, y / 5, s) + fall(y, h) * 0.35 + grain(x, y, s, 0.2);
      return rust > 0.78 ? 3 : step(1.1 + (0.5 - noise(x / 3, y / 3, s + 2)) * 0.9);
    },
  },
  marble: {
    name: '大理石',
    group: '石頭與金屬',
    colors: ['#ffffff', '#e4e3ea', '#9a97ab', '#c8a24a'],
    outline: '#2b2838',
    shade: (x, y, _h, s) => {
      const v = Math.abs(Math.sin((x + y * 0.6) / 9 + noise(x / 7, y / 7, s) * 6));
      if (v < 0.07) return 3;
      return v < 0.2 ? 0.4 : step(1.2 + noise(x / 5, y / 5, s + 1) * 0.8, 4);
    },
  },
  obsidian: {
    name: '黑曜石',
    group: '石頭與金屬',
    colors: ['#7d58b4', '#2f2049', '#0c0714', '#c08bff'],
    outline: '#050208',
    finish: ['rim'],
    shade: (x, y, _h, s) => {
      if (hash(x, y, s + 9) > 0.985) return 3;
      const c = shards(x + y * 0.5, y, 9, s);
      return step((c.edge < 1.2 ? 1.7 : 0.35 + c.id * 0.9) + grain(x, y, s, 0.3), 4);
    },
  },
  bone: {
    name: '白骨',
    group: '石頭與金屬',
    colors: ['#fffbe8', '#dcd2ad', '#7d6e4c', '#b9a878'],
    outline: '#221a0e',
    shade: (x, y, h, s) => {
      if (Math.abs(noise(x / 5, y / 9, s) - 0.5) < 0.025) return 0.2;
      return step(1.6 - Math.abs(fall(y, h) - 0.4) * 1.1 + grain(x, y >> 1, s, 0.3));
    },
  },
  turf: {
    name: '草皮泥土',
    group: '自然',
    colors: ['#a3774f', '#7b5436', '#4a2f1d', '#74bd40'],
    outline: '#140c06',
    shade: (x, y, h, s) => {
      const grass = Math.floor(h * 0.24 + hash(x >> 1, 1, s) * 5);
      if (y < grass) return 3 + grain(x, y, s, 0.7);
      if (y === grass) return 0;
      const v = hash(x >> 1, y >> 1, s);
      return v > 0.88 ? 2 : v < 0.16 ? 0.1 : step(0.7 + v * 0.7, 4);
    },
  },
  leaf: {
    name: '樹葉',
    group: '自然',
    colors: ['#a7e05a', '#4f9a34', '#17421f', '#ff9ac2'],
    outline: '#06160a',
    shade: (x, y, h, s) => {
      const c = shards(x, y, 4, s);
      if (c.id > 0.965) return 3;
      return step((c.edge < 0.8 ? 0.2 : 0.7 + c.id * 0.9) + (0.5 - fall(y, h)) * 0.5, 4);
    },
  },
  wood: {
    name: '木板',
    group: '自然',
    colors: ['#e0b679', '#b98548', '#5d3a1c', '#8a5a2c'],
    outline: '#1e1006',
    shade: (x, y, _h, s) => {
      const row = Math.floor(y / 8);
      if (!mod(y, 8) || !mod(x + Math.floor(hash(row, 1, s) * 30), 26)) return 0;
      const g = noise(x / 11, y * 1.3 + row * 9, s + row);
      return step(0.6 + g * 1.1 + (mod(y, 8) === 1 ? 0.3 : 0));
    },
  },
  bark: {
    name: '樹皮',
    group: '自然',
    colors: ['#a98a63', '#6d5236', '#2e2014', '#6f8f3a'],
    outline: '#120b05',
    shade: (x, y, _h, s) => {
      if (noise(x / 7, y / 7, s + 6) > 0.8) return 3;
      return step(noise(x / 1.6 + noise(x / 6, y / 9, s) * 2, y / 8, s + 1) * 2, 4);
    },
  },
  sand: {
    name: '沙岩',
    group: '自然',
    colors: ['#f7e6b0', '#dcc07c', '#a07a40', '#c08c48'],
    outline: '#33210c',
    shade: (x, y, h, s) => {
      const band = y + Math.round(noise(x / 9, 1, s) * 2);
      const zone = fall(y, h);
      if (!mod(band, 11)) return 0.2;
      /* 中間一條刻紋 */
      if (zone > 0.4 && zone < 0.58) return mod(x, 8) < 4 === mod(y, 4) < 2 ? 3 : 1.5;
      return step(1.1 + grain(x, band, s, 0.7));
    },
  },
  frost: {
    name: '雪地',
    group: '自然',
    colors: ['#ffffff', '#a9d4f5', '#4f86cc', '#ffffff'],
    outline: '#14305e',
    finish: ['snow'],
    shade: (x, y, h, s) =>
      step(1.6 - fall(y, h) * 1.3 + (hash(x >> 1, y >> 1, s) > 0.88 ? 0.5 : 0)),
  },
  ice: {
    name: '透亮的冰',
    group: '自然',
    colors: ['#f2ffff', '#8fdcf4', '#3a86c8', '#ffffff'],
    outline: '#0f2f58',
    finish: ['shine'],
    shade: (x, y, h, s) => {
      const c = shards(x + y * 0.7, y - x * 0.2, 13, s);
      return step(c.edge < 0.8 ? 2 : 0.7 + c.id * 0.7 + (0.5 - fall(y, h)) * 0.5);
    },
  },
  water: {
    name: '深海',
    group: '自然',
    colors: ['#8ff0ff', '#2c93d8', '#0c2f7a', '#e6ffff'],
    outline: '#04103a',
    shade: (x, y, h, s) => {
      if (hash(x, y, s) > 0.988) return 3;
      const w = Math.sin(x / 4 + Math.sin(y / 5) * 1.6 + s) + Math.sin(y / 2.6 - x / 9);
      return step(1.7 - fall(y, h) * 1.5 + (w > 1.35 ? 0.7 : 0));
    },
  },
  lava: {
    name: '熔岩',
    group: '自然',
    colors: ['#ffe45c', '#f3681a', '#571208', '#2a0d0a'],
    outline: '#160303',
    shade: (x, y, _h, s) => {
      const c = shards(x, y, 9, s);
      if (c.edge < 1) return 2;
      if (c.edge < 2.1) return 1.1;
      return c.edge > 3.4 && c.id > 0.25 ? 3 : 0.25 + c.id * 0.3;
    },
  },
  slime: {
    name: '史萊姆',
    group: '自然',
    colors: ['#c8ff7a', '#62c93c', '#1f6b2b', '#efffc2'],
    outline: '#07270f',
    finish: ['bevel'],
    shade: (x, y, h, s) => {
      /* 氣泡：每 11 格一顆，不一定有 */
      const [i, j] = [Math.floor(x / 11), Math.floor(y / 11)];
      const r = hash(i, j, s) * 5;
      const d = Math.hypot(mod(x, 11) - 5, mod(y, 11) - 5);
      if (r > 1.6 && d < r) return d > r - 1.1 ? 1.8 : mod(x, 11) < 5 && mod(y, 11) < 5 ? 3 : 1.4;
      return step(1.3 - fall(y, h) * 0.9);
    },
  },
  crystal: {
    name: '水晶',
    group: '魔法',
    colors: ['#ffe9ff', '#d673f5', '#5b1fa8', '#ffffff'],
    outline: '#1d0640',
    finish: ['shine'],
    shade: (x, y, _h, s) => {
      /* 斜著切的晶面 */
      const u = Math.floor((x + y * 0.5) / 7 + hash(Math.floor(y / 13), 2, s) * 3);
      const id = hash(u, Math.floor((y - x * 0.35) / 10), s);
      return step(0.25 + id * 1.4 + (mod(x + (y >> 1), 7) ? 0 : 0.6));
    },
  },
  nebula: {
    name: '星空',
    group: '魔法',
    colors: ['#ff9be0', '#5a3fc0', '#100a35', '#ffffff'],
    outline: '#050217',
    shade: (x, y, _h, s) => {
      if (hash(x, y, s + 3) > 0.975) return 3;
      const v = noise(x / 9, y / 9, s) * 0.7 + noise(x / 4, y / 4, s + 1) * 0.3;
      return step(Math.max(0, v * 3.2 - 0.75), 6);
    },
  },
  rune: {
    name: '發光符文',
    group: '魔法',
    colors: ['#5d6b86', '#38425a', '#161b2a', '#5cf2ff'],
    outline: '#05070d',
    shade: (x, y, _h, s) => {
      /* 每一塊石磚刻一個左右對稱的小符號 */
      const [i, j] = [Math.floor(x / 9), Math.floor(y / 11)];
      const [u, v] = [mod(x, 9), mod(y, 11)];
      if (!u || !v) return 0.1;
      const m = Math.min(u - 2, 6 - u);
      const cut = hash(i * 7 + m, j * 11 + v, s) > 0.45 && hash(i, j, s) > 0.3;
      if (m >= 0 && v > 2 && v < 9 && cut) return 3;
      return step(1 + grain(x, y, s, 0.5), 4);
    },
  },
  flesh: {
    name: '血肉',
    group: '魔法',
    colors: ['#ff7a6b', '#b3151e', '#3d0410', '#ffd0b8'],
    outline: '#120004',
    shade: (x, y, h, s) => {
      const v = noise(x / 3 + noise(x / 8, y / 8, s) * 5, y / 6, s + 1);
      if (Math.abs(v - 0.5) < 0.035) return 0;
      return step(v * 1.5 + (0.6 - fall(y, h)) * 0.6 + 0.2);
    },
  },
  toxic: {
    name: '毒液',
    group: '魔法',
    colors: ['#f2ff70', '#9ad911', '#31450a', '#1a1f0a'],
    outline: '#0b0f03',
    shade: (x, y, h, s) => {
      const line = h * 0.42 + Math.sin(x / 3.2 + s) * 3 + Math.floor(noise(x / 2.4, 2, s) * 9);
      if (y > line) return y - line < 1 ? 0 : 3 + grain(x, y, s, 0.25);
      return hash(x >> 1, y >> 1, s) > 0.93 ? 2 : step(1.7 - fall(y, h) * 1.6);
    },
  },
  ember: {
    name: '餘燼',
    group: '魔法',
    colors: ['#ffb03b', '#a8371c', '#4a1a18', '#ffe9a0'],
    outline: '#080405',
    shade: (x, y, h, s) => {
      const heat = noise(x / 5, y / 5, s) * 0.8 + fall(y, h) * 0.75;
      if (heat > 1.22) return 3;
      return heat > 1 ? 2 : heat > 0.78 ? 1.1 : step(0.1 + hash(x >> 1, y >> 1, s) * 0.5, 4);
    },
  },
  circuit: {
    name: '電路板',
    group: '圖樣',
    colors: ['#3fb27a', '#146148', '#072a24', '#ffd95e'],
    outline: '#020f0d',
    shade: (x, y, _h, s) => {
      const [i, j] = [Math.floor(x / 6), Math.floor(y / 6)];
      const [u, v] = [mod(x, 6), mod(y, 6)];
      if (Math.abs(u - 3) + Math.abs(v - 3) < 2 && hash(i, j, s + 2) > 0.6) return 3;
      const across = v === 3 && hash(u >= 3 ? i : i - 1, j, s) > 0.45;
      const along = u === 3 && hash(i, v >= 3 ? j : j - 1, s + 1) > 0.5;
      return across || along ? 2 : step(0.7 + hash(x >> 1, y >> 1, s) * 0.3);
    },
  },
  hazard: {
    name: '警戒斜紋',
    group: '圖樣',
    colors: ['#ffdf3a', '#e0a400', '#1b1b1d', '#ffffff'],
    outline: '#000000',
    shade: (x, y, _h, s) => {
      const d = mod(x + y, 16);
      if (d < 8) return hash(x, y, s) > 0.95 ? 0.4 : 0;
      return d === 8 || hash(x, y, s) > 0.93 ? 1 : 2;
    },
  },
  candy: {
    name: '糖果條紋',
    group: '圖樣',
    colors: ['#ffffff', '#ff9ec7', '#e84a8a', '#ffe08a'],
    outline: '#5a1238',
    finish: ['bevel'],
    shade: (x, y) => [2, 2, 2, 1, 1, 0, 0, 1][mod((x - y) >> 1, 8)] ?? 1,
  },
  plaid: {
    name: '格子布',
    group: '圖樣',
    colors: ['#d9606a', '#a62b3c', '#3d1524', '#f4efe2'],
    outline: '#1c0710',
    shade: (x, y) => {
      const [u, v] = [mod(x, 12), mod(y, 12)];
      if (u === 9 || v === 9) return 3;
      return (u < 5 ? 0 : 0.85) + (v < 5 ? 0 : 0.85) + (mod(x + y, 2) ? 0.2 : 0);
    },
  },
  scale: {
    name: '龍鱗',
    group: '圖樣',
    colors: ['#8ff0c0', '#1f9070', '#073a3a', '#ffd35e'],
    outline: '#021a1c',
    shade: (x, y, _h, s) => {
      const row = Math.floor(y / 5);
      const px = x + (mod(row, 2) ? 4 : 0);
      const r = Math.hypot(mod(px, 8) - 3.5, mod(y, 5) * 1.1);
      if (r > 3.9) return 0;
      return hash(Math.floor(px / 8), row, s) > 0.93 ? 3 : step(2 - r * 0.38);
    },
  },
  check: {
    name: '棋盤',
    group: '圖樣',
    colors: ['#f7f7f2', '#b9b9c6', '#23232e', '#e34b4b'],
    outline: '#08080c',
    shade: (x, y) => (((x >> 2) + (y >> 2)) & 1 ? 2 : 0),
  },
  paper: {
    name: '舊報紙',
    group: '圖樣',
    colors: ['#f4ead2', '#d9c9a3', '#4b3f30', '#a8452f'],
    outline: '#1a130b',
    shade: (x, y, _h, s) => {
      const row = Math.floor(y / 3);
      const u = mod(x, 22);
      const ink = hash(x >> 1, row, s) > 0.3 && hash(Math.floor(x / 22), row >> 2, s) > 0.12;
      if (mod(y, 3) === 1 && u > 1 && u < 20 && ink) return 0.35;
      return step(1.7 + (noise(x / 8, y / 8, s) - 0.5) * 0.8, 4);
    },
  },
  gradient: {
    name: '漸層',
    group: '圖樣',
    colors: ['#ffd76a', '#ff7a3d', '#c42a3f', '#ffffff'],
    outline: '#2c0612',
    shade: (_x, y, h) => step(2 - fall(y, h - 1) * 2, 8),
  },
  flat: {
    name: '單色',
    group: '圖樣',
    colors: ['#ffffff', '#ffffff', '#d9dde5', '#ffffff'],
    outline: '#10131a',
    shade: () => 1,
  },
  image: {
    name: '自己的圖',
    group: '圖樣',
    colors: ['#ffffff', '#c9ced8', '#6a7280', '#ffffff'],
    outline: '#10131a',
    shade: (x, y) => (((x >> 2) + (y >> 2)) & 1 ? 1.4 : 0.8),
  },
} satisfies Record<string, TextureDef>;

export type TextureId = keyof typeof DEFS;
export const TEXTURES: Record<TextureId, TextureDef> = DEFS;
export const TEXTURE_IDS = Object.keys(DEFS) as TextureId[];
