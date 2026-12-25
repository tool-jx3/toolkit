/** 疊在正面的光澤與裝飾：看這一格離字的邊緣多遠，決定要疊多少顏色（0～1；負的是變暗）。 */
import { hash, mod, noise } from './textures';

export interface Spot {
  /** 整排字的格點座標 */
  x: number;
  y: number;
  /** 這個字裡的橫向座標 */
  u: number;
  h: number;
  /** 往四個方向走幾格會離開字（0＝就在邊上） */
  up: number;
  down: number;
  left: number;
  right: number;
  seed: number;
  size: number;
}
interface FinishDef {
  name: string;
  color: string;
  power: number;
  size: number;
  at: (p: Spot) => number;
}
const near = (p: Spot) => Math.min(p.up, p.down, p.left, p.right);
const DEFS = {
  shine: {
    name: '斜斜的反光',
    color: '#ffffff',
    power: 45,
    size: 5,
    at: (p) => {
      const d = mod(p.u + p.y * 0.6, p.size * 5.5);
      return d < p.size ? 1 : d > p.size * 1.5 && d < p.size * 1.9 ? 0.7 : 0;
    },
  },
  glint: {
    name: '不規則反光',
    color: '#ffffff',
    power: 45,
    size: 4,
    at: (p) => (hash(Math.floor((p.u + p.y * 0.6) / 2), p.x - p.u, p.seed) < p.size / 14 ? 1 : 0),
  },
  bevel: {
    name: '浮起的邊',
    color: '#ffffff',
    power: 55,
    size: 1,
    at: (p) => {
      if (p.up < p.size || p.left < p.size) return 1;
      return p.down < p.size || p.right < p.size ? -0.8 : 0;
    },
  },
  rim: {
    name: '內框線',
    color: '#ffffff',
    power: 60,
    size: 1,
    at: (p) => (near(p) < p.size ? 1 : 0),
  },
  aura: {
    name: '邊緣發光',
    color: '#9fe8ff',
    power: 80,
    size: 5,
    at: (p) => Math.max(0, 1 - near(p) / p.size),
  },
  crown: {
    name: '上緣亮線',
    color: '#ffffff',
    power: 70,
    size: 1,
    at: (p) => (p.up < p.size ? 1 : 0),
  },
  sole: {
    name: '下緣暗線',
    color: '#000000',
    power: 45,
    size: 2,
    at: (p) => (p.down < p.size ? 1 : 0),
  },
  dusk: {
    name: '往下變暗',
    color: '#120818',
    power: 70,
    size: 5,
    at: (p) => Math.max(0, Math.round((1 - (1 - p.y / p.h) / (p.size / 7)) * 6) / 6),
  },
  dawn: {
    name: '往上變亮',
    color: '#fff3c4',
    power: 60,
    size: 4,
    at: (p) => Math.max(0, Math.round((1 - p.y / p.h / (p.size / 7)) * 6) / 6),
  },
  split: {
    name: '上下兩色',
    color: '#ffffff',
    power: 40,
    size: 5,
    at: (p) => (p.y < (p.h * p.size) / 10 + Math.round(Math.sin(p.x / 5) * 3) ? 1 : 0),
  },
  snow: {
    name: '積雪',
    color: '#ffffff',
    power: 100,
    size: 4,
    at: (p) => (p.up < Math.round(p.size * (0.45 + noise(p.x / 2.5, 3, p.seed) * 1.1)) ? 1 : 0),
  },
  drip: {
    name: '往下滴',
    color: '#c1121f',
    power: 100,
    size: 4,
    at: (p) => {
      const long = hash(p.x >> 1, 7, p.seed);
      return p.up < 1 + p.size * (long > 0.6 ? 0.8 + long * 2.4 : long) ? 1 : 0;
    },
  },
  moss: {
    name: '長青苔',
    color: '#5f9e35',
    power: 90,
    size: 4,
    at: (p) => {
      const edge = Math.min(p.up * 0.7, p.down, p.left + 1, p.right + 1);
      const v = noise(p.x / 4, p.y / 4, p.seed) * 9 + hash(p.x, p.y, p.seed) * 2;
      return v < p.size * 1.5 - edge * 0.9 ? 1 : 0;
    },
  },
  crack: {
    name: '裂縫',
    color: '#0b0709',
    power: 85,
    size: 3,
    at: (p) => {
      const open = noise(p.x / 9, p.y / 9, p.seed + 12) < 0.25 + p.size * 0.06;
      const v = Math.abs(noise(p.x / 6, p.y / 7, p.seed + 11) - 0.5);
      return open && v < 0.022 + p.size * 0.004 ? 1 : 0;
    },
  },
  star: {
    name: '閃亮的星點',
    color: '#ffffff',
    power: 100,
    size: 3,
    at: (p) => {
      const n = 22 - p.size * 1.6;
      const [i, j] = [Math.floor(p.x / n), Math.floor(p.y / n)];
      const a = Math.abs(p.x - Math.floor((i + 0.25 + hash(i, j, p.seed) * 0.5) * n));
      const b = Math.abs(p.y - Math.floor((j + 0.25 + hash(i, j, p.seed + 1) * 0.5) * n));
      if (a && b) return 0;
      return [1, 0.8, 0.4][a + b] ?? 0;
    },
  },
  scan: {
    name: '掃描線',
    color: '#000000',
    power: 35,
    size: 2,
    at: (p) => (mod(p.y, p.size * 2) < p.size ? 1 : 0),
  },
  worn: {
    name: '磨損的邊角',
    color: '#e9e2d6',
    power: 80,
    size: 3,
    at: (p) => (near(p) < (noise(p.x / 3, p.y / 3, p.seed + 5) * 1.6 - 0.6) * p.size ? 1 : 0),
  },
} satisfies Record<string, FinishDef>;

export type FinishId = keyof typeof DEFS;
export const FINISH: Record<FinishId, FinishDef> = DEFS;
export const FINISH_IDS = Object.keys(DEFS) as FinishId[];
