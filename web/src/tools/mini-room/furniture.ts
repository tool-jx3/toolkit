/** 房間裡可以放的東西（規格 1.3）：每一樣的大小、預設顏色、會不會發光、怎麼拼。 */
import { createRandom as seeded } from '@/core/timeline/random';
import { Kit, type Shape, tone } from './geo';

export interface Glow {
  /** 光在哪裡（公尺，正面朝 +z） */
  at: readonly [number, number, number];
  color: string;
  power: number;
  /** 光照多遠（公尺） */
  range: number;
  /** 會搖的火光 */
  fire?: boolean;
}
export interface Flame {
  x: number;
  y: number;
  z: number;
  size: number;
  color?: string;
}
export interface Piece {
  name: string;
  group: string;
  w: number;
  h: number;
  d: number;
  color: string;
  /** 掛在牆上；數字是預設離地多高 */
  wall?: number;
  /** 從天花板垂下來 */
  hang?: boolean;
  /** 上面可以放小東西的面離地多高 */
  top?: number;
  /** 上面可以站人、放家具 */
  platform?: boolean;
  /** 窗：玻璃的顏色跟著時間變，光從這裡照進來 */
  pane?: boolean;
  /** 小東西：點桌面會放在桌面上 */
  small?: boolean;
  glow?: Glow;
  flames?: readonly Flame[];
  /** 可以放自己的圖 */
  picture?: { w: number; h: number; y: number; z: number; flat?: boolean };
  draw: (k: Kit, c: string) => void;
}

const createRandom = (seed: number) => seeded(seed).next;
const W = '#8a5a36';
const DW = '#5b3a24';
const LW = '#c79a63';
const IRON = '#3b3d42';
const STEEL = '#aeb4bb';
const BRASS = '#c9a04a';
const STONE = '#8f8d88';
const DSTONE = '#5f5e5c';
const WHITE = '#f1efe9';
const PAPER = '#efe4c8';
const GLASS = '#a9cfe0';
const LEAF = '#4f8a45';
const LAMP = '#ffd68a';
const BOOKS = ['#8e2f28', '#2f5270', '#50703c', '#a8752f', '#62406a', '#3f3a36', '#c8b489'];

function books(k: Kit, x0: number, x1: number, y: number, z: number, h: number, seed: number) {
  const r = createRandom(seed);
  let x = x0;
  while (x < x1 - 0.05) {
    if (r() < 0.1) {
      x += 0.05 + r() * 0.12;
      continue;
    }
    const w = 0.03 + r() * 0.035;
    const tall = h * (0.66 + r() * 0.3);
    k.box(w, tall, 0.16 + r() * 0.05, BOOKS[Math.floor(r() * BOOKS.length)], x + w / 2, y, z);
    x += w + 0.004;
  }
}
const chair = (k: Kit, c: string, back = 0.5) => {
  k.legs(0.42, 0.44, 0.42, 0.045, DW);
  k.box(0.44, 0.05, 0.44, c, 0, 0.44);
  k.box(0.045, back, 0.045, DW, -0.195, 0.48, -0.195);
  k.box(0.045, back, 0.045, DW, 0.195, 0.48, -0.195);
  k.box(0.36, 0.09, 0.03, c, 0, 0.44 + back - 0.08, -0.195);
  k.box(0.36, 0.06, 0.03, c, 0, 0.44 + back - 0.26, -0.195);
};
const pillow = (k: Kit, x: number, y: number, z: number, w = 0.5) =>
  k.ball(0.5, WHITE, x, y, z, [w, 0.16, 0.32]);
const candle = (k: Kit, x: number, y: number, z: number, h = 0.12) =>
  k.tube(0.018, 0.02, h, PAPER, x, y, z, 8);
const screen = (k: Kit, w: number, h: number, x: number, y: number, z: number, c = '#7fd0f0') =>
  k.glow().box(w, h, 0.01, c, x, y, z).glow(false);
const bush = (k: Kit, c: string, y: number, r: number, seed: number) => {
  const rand = createRandom(seed);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    const far = r * (0.25 + rand() * 0.6);
    k.ball(
      r * (0.45 + rand() * 0.3),
      tone(c, (rand() - 0.5) * 0.3),
      Math.cos(a) * far,
      y + rand() * r * 1.3,
      Math.sin(a) * far,
      undefined,
      1,
    );
  }
};
const legsDown = (k: Kit, w: number, d: number, h: number) => k.legs(w, h, d, 0.07, DW);

const G = {
  seat: '桌椅',
  sleep: '床與收納',
  cook: '廚房與浴室',
  light: '燈與火',
  wall: '掛在牆上',
  deco: '小東西',
  floor: '地毯與植物',
  myth: '地城與奇幻',
  modern: '現代與機械',
  folk: '人與立牌',
} as const;

export const PIECES = {
  /* ---------- 桌椅 ---------- */
  table: {
    name: '餐桌',
    group: G.seat,
    w: 1.6,
    h: 0.76,
    d: 0.9,
    color: W,
    top: 0.76,
    draw: (k, c) => {
      legsDown(k, 1.44, 0.74, 0.7);
      k.box(1.4, 0.08, 0.04, DW, 0, 0.6, -0.33).box(1.4, 0.08, 0.04, DW, 0, 0.6, 0.33);
      k.box(1.6, 0.06, 0.9, c, 0, 0.7);
    },
  },
  roundTable: {
    name: '圓桌',
    group: G.seat,
    w: 1.1,
    h: 0.76,
    d: 1.1,
    color: W,
    top: 0.76,
    draw: (k, c) => {
      k.tube(0.3, 0.34, 0.06, DW).tube(0.07, 0.1, 0.66, DW, 0, 0.05);
      k.tube(0.55, 0.53, 0.05, c, 0, 0.71, 0, 26);
    },
  },
  lowTable: {
    name: '矮桌',
    group: G.seat,
    w: 1.1,
    h: 0.36,
    d: 0.7,
    color: W,
    top: 0.36,
    draw: (k, c) => {
      k.legs(1, 0.31, 0.6, 0.06, DW);
      k.box(1.1, 0.05, 0.7, c, 0, 0.31);
    },
  },
  desk: {
    name: '書桌',
    group: G.seat,
    w: 1.4,
    h: 0.76,
    d: 0.65,
    color: W,
    top: 0.76,
    draw: (k, c) => {
      const s = tone(c, -0.18);
      k.box(1.4, 0.05, 0.65, c, 0, 0.71);
      k.box(0.42, 0.71, 0.58, s, 0.46);
      k.box(0.05, 0.71, 0.58, s, -0.62);
      k.box(1.1, 0.4, 0.03, s, -0.1, 0.3, -0.27);
      for (let i = 0; i < 3; i++) {
        k.box(0.36, 0.19, 0.02, c, 0.46, 0.06 + i * 0.22, 0.29);
        k.ball(0.018, BRASS, 0.46, 0.155 + i * 0.22, 0.31);
      }
    },
  },
  chair: {
    name: '椅子',
    group: G.seat,
    w: 0.46,
    h: 0.94,
    d: 0.46,
    color: W,
    draw: (k, c) => chair(k, c),
  },
  armchair: {
    name: '單人沙發',
    group: G.seat,
    w: 0.95,
    h: 0.95,
    d: 0.9,
    color: '#8c3b35',
    top: 0.52,
    draw: (k, c) => {
      const s = tone(c, -0.14);
      k.legs(0.85, 0.1, 0.8, 0.07, DW);
      k.box(0.95, 0.3, 0.86, s, 0, 0.1).box(0.64, 0.14, 0.66, tone(c, 0.08), 0, 0.38, 0.09);
      k.box(0.9, 0.62, 0.2, c, 0, 0.33, -0.34, [-0.1, 0, 0]);
      for (const x of [-1, 1]) {
        k.box(0.16, 0.3, 0.8, c, x * 0.4, 0.34, 0.03);
        k.tube(0.09, 0.09, 0.8, c, x * 0.4, 0.24, 0.03, 12, [Math.PI / 2, 0, 0]);
      }
    },
  },
  sofa: {
    name: '沙發',
    group: G.seat,
    w: 1.95,
    h: 0.85,
    d: 0.9,
    color: '#4d6a7c',
    top: 0.52,
    draw: (k, c) => {
      const s = tone(c, -0.14);
      k.legs(1.8, 0.1, 0.8, 0.07, DW).box(1.95, 0.28, 0.86, s, 0, 0.1);
      for (const x of [-0.41, 0.41]) {
        k.box(0.8, 0.15, 0.68, tone(c, 0.08), x, 0.37, 0.09);
        k.box(0.8, 0.42, 0.18, c, x, 0.46, -0.31, [-0.14, 0, 0]);
      }
      for (const x of [-1, 1]) k.box(0.15, 0.48, 0.86, c, x * 0.9, 0.12);
      k.box(0.34, 0.34, 0.1, '#e0b65a', -0.62, 0.52, -0.08, [-0.35, 0.2, 0.1]);
    },
  },
  bench: {
    name: '長凳',
    group: G.seat,
    w: 1.5,
    h: 0.46,
    d: 0.34,
    color: W,
    top: 0.46,
    draw: (k, c) => {
      for (const x of [-0.58, 0.58]) k.box(0.07, 0.4, 0.28, DW, x);
      k.box(1.1, 0.06, 0.05, DW, 0, 0.18).box(1.5, 0.06, 0.34, c, 0, 0.4);
    },
  },
  stool: {
    name: '圓凳',
    group: G.seat,
    w: 0.38,
    h: 0.48,
    d: 0.38,
    color: W,
    top: 0.48,
    draw: (k, c) => {
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        k.tube(0.02, 0.025, 0.44, DW, Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12, 8);
      }
      k.tube(0.19, 0.18, 0.05, c, 0, 0.43, 0, 18);
    },
  },
  counter: {
    name: '吧台',
    group: G.seat,
    w: 2.2,
    h: 1.08,
    d: 0.7,
    color: W,
    top: 1.08,
    draw: (k, c) => {
      k.box(2.1, 1, 0.55, tone(c, -0.35), 0, 0, -0.03);
      for (let i = 0; i < 4; i++)
        k.box(0.44, 0.7, 0.03, tone(c, -0.15), -0.78 + i * 0.52, 0.16, 0.26);
      k.box(2.2, 0.08, 0.7, c, 0, 1).tube(0.02, 0.02, 2, BRASS, 0, -0.84, 0.36, 8, [
        0,
        0,
        Math.PI / 2,
      ]);
    },
  },
  stage: {
    name: '舞台',
    group: G.seat,
    w: 2.6,
    h: 0.3,
    d: 1.6,
    color: LW,
    top: 0.3,
    platform: true,
    draw: (k, c) => {
      k.box(2.6, 0.26, 1.6, tone(c, -0.4)).box(2.6, 0.04, 1.6, c, 0, 0.26);
      for (let i = 1; i < 6; i++) k.box(0.012, 0.004, 1.58, tone(c, -0.35), -1.3 + i * 0.433, 0.3);
      k.box(0.6, 0.15, 0.3, tone(c, -0.2), 0, 0, 0.93);
    },
  },
  piano: {
    name: '鋼琴',
    group: G.seat,
    w: 1.5,
    h: 1.2,
    d: 0.65,
    color: '#2b2422',
    top: 1.2,
    draw: (k, c) => {
      k.box(1.5, 1.2, 0.36, c, 0, 0, -0.14).box(1.5, 0.1, 0.34, c, 0, 0.62, 0.16);
      k.box(0.09, 0.62, 0.28, c, -0.7, 0, 0.17).box(0.09, 0.62, 0.28, c, 0.7, 0, 0.17);
      k.box(1.32, 0.03, 0.15, WHITE, 0, 0.72, 0.23);
      for (let i = 0; i < 24; i++)
        if (i % 7 !== 2 && i % 7 !== 6)
          k.box(0.022, 0.02, 0.09, '#15110f', -0.63 + i * 0.054, 0.745, 0.2);
      k.box(0.6, 0.26, 0.02, PAPER, 0, 0.86, 0.06, [-0.2, 0, 0]);
    },
  },

  /* ---------- 床與收納 ---------- */
  bed: {
    name: '單人床',
    group: G.sleep,
    w: 1.05,
    h: 0.95,
    d: 2.05,
    color: '#5a7a9a',
    top: 0.56,
    draw: (k, c) => {
      k.box(1.05, 0.95, 0.07, W, 0, 0, -0.99).box(1.05, 0.5, 0.06, W, 0, 0, 0.99);
      k.box(1, 0.26, 1.92, DW, 0, 0.08).box(0.96, 0.18, 1.9, WHITE, 0, 0.34);
      k.box(1.02, 0.15, 1.25, c, 0, 0.42, 0.33).box(
        1.03,
        0.05,
        0.22,
        tone(c, 0.45),
        0,
        0.53,
        -0.28,
      );
      pillow(k, 0, 0.6, -0.72, 0.68);
    },
  },
  doubleBed: {
    name: '雙人床',
    group: G.sleep,
    w: 1.7,
    h: 1.15,
    d: 2.1,
    color: '#7d4a5c',
    top: 0.58,
    draw: (k, c) => {
      k.box(1.7, 1.15, 0.09, W, 0, 0, -1).box(1.5, 0.5, 0.03, tone(c, -0.15), 0, 0.55, -0.94);
      k.box(1.66, 0.28, 1.98, DW, 0, 0.06).box(1.6, 0.2, 1.94, WHITE, 0, 0.34);
      k.box(1.68, 0.17, 1.3, c, 0, 0.42, 0.34).box(1.69, 0.05, 0.24, tone(c, 0.45), 0, 0.55, -0.3);
      pillow(k, -0.4, 0.63, -0.72, 0.66);
      pillow(k, 0.4, 0.63, -0.72, 0.66);
    },
  },
  canopy: {
    name: '四柱床',
    group: G.sleep,
    w: 1.8,
    h: 2.2,
    d: 2.15,
    color: '#6b2f4a',
    draw: (k, c) => {
      k.legs(1.8, 2.15, 2.15, 0.09, DW)
        .box(1.8, 0.1, 2.15, DW, 0, 2.1)
        .box(1.7, 0.95, 0.06, W, 0, 0.1, -1);
      k.box(1.66, 0.4, 2, DW, 0, 0.08).box(1.62, 0.2, 1.96, WHITE, 0, 0.44);
      k.box(1.68, 0.16, 1.3, tone(c, 0.1), 0, 0.54, 0.34);
      pillow(k, -0.4, 0.74, -0.7, 0.66);
      pillow(k, 0.4, 0.74, -0.7, 0.66);
      for (const x of [-1, 1]) {
        k.box(0.03, 0.26, 2.1, c, x * 0.88, 1.86);
        for (const z of [-0.94, 0.94]) k.tube(0.06, 0.13, 1.8, c, x * 0.84, 0.28, z, 8);
      }
      k.box(1.76, 0.26, 0.03, c, 0, 1.86, 1.06);
    },
  },
  futon: {
    name: '地鋪',
    group: G.sleep,
    w: 1,
    h: 0.22,
    d: 2,
    color: '#8ea7b8',
    top: 0.18,
    draw: (k, c) => {
      k.box(1, 0.09, 2, WHITE)
        .box(1.02, 0.1, 1.35, c, 0, 0.08, 0.32)
        .box(1.03, 0.03, 0.2, WHITE, 0, 0.165, -0.3);
      pillow(k, 0, 0.16, -0.75, 0.55);
    },
  },
  coffin: {
    name: '棺材',
    group: G.sleep,
    w: 0.8,
    h: 0.55,
    d: 2.05,
    color: '#4a3226',
    top: 0.55,
    draw: (k, c) => {
      k.box(0.78, 0.46, 2, c).box(0.84, 0.09, 2.06, tone(c, 0.12), 0, 0.46);
      k.box(0.07, 0.03, 1, BRASS, 0, 0.55).box(0.44, 0.03, 0.07, BRASS, 0, 0.55, -0.22);
      for (const z of [-0.6, 0.6])
        for (const x of [-1, 1]) k.ring(0.06, 0.012, BRASS, x * 0.4, 0.26, z, [0, Math.PI / 2, 0]);
    },
  },
  bookshelf: {
    name: '書櫃',
    group: G.sleep,
    w: 1.2,
    h: 2.1,
    d: 0.34,
    color: DW,
    draw: (k, c) => {
      k.box(1.2, 2.1, 0.03, tone(c, -0.3), 0, 0, -0.15);
      for (const x of [-1, 1]) k.box(0.05, 2.1, 0.34, c, x * 0.575);
      for (let i = 0; i < 6; i++) {
        k.box(1.12, 0.04, 0.32, c, 0, 0.04 + i * 0.404);
        if (i < 5) books(k, -0.53, 0.53, 0.08 + i * 0.404, 0.02, 0.32, 31 + i * 7);
      }
      k.box(1.26, 0.06, 0.38, tone(c, 0.12), 0, 2.08);
    },
  },
  lowShelf: {
    name: '矮書櫃',
    group: G.sleep,
    w: 1.2,
    h: 0.86,
    d: 0.34,
    color: W,
    top: 0.87,
    draw: (k, c) => {
      k.box(1.2, 0.84, 0.03, tone(c, -0.3), 0, 0, -0.15);
      for (const x of [-0.575, 0, 0.575]) k.box(0.04, 0.84, 0.34, c, x);
      for (const y of [0.04, 0.42]) {
        k.box(1.12, 0.04, 0.32, c, 0, y);
        books(k, -0.53, -0.04, y + 0.04, 0.02, 0.32, 5 + y * 100);
        books(k, 0.04, 0.53, y + 0.04, 0.02, 0.32, 17 + y * 100);
      }
      k.box(1.24, 0.05, 0.38, tone(c, 0.12), 0, 0.82);
    },
  },
  wardrobe: {
    name: '衣櫃',
    group: G.sleep,
    w: 1.2,
    h: 2,
    d: 0.6,
    color: W,
    draw: (k, c) => {
      k.box(1.16, 1.9, 0.56, tone(c, -0.18), 0, 0.06)
        .box(1.26, 0.09, 0.64, c, 0, 1.94)
        .box(1.22, 0.1, 0.6, tone(c, -0.3));
      for (const x of [-1, 1]) {
        k.box(0.54, 1.72, 0.03, c, x * 0.285, 0.16, 0.285);
        k.box(0.38, 0.66, 0.02, tone(c, 0.12), x * 0.285, 1.08, 0.3).box(
          0.38,
          0.6,
          0.02,
          tone(c, 0.12),
          x * 0.285,
          0.3,
          0.3,
        );
        k.ball(0.025, BRASS, x * 0.05, 1, 0.325);
      }
    },
  },
  drawers: {
    name: '抽屜櫃',
    group: G.sleep,
    w: 1,
    h: 0.92,
    d: 0.48,
    color: LW,
    top: 0.93,
    draw: (k, c) => {
      k.legs(0.94, 0.12, 0.42, 0.06, DW)
        .box(1, 0.76, 0.46, tone(c, -0.2), 0, 0.12)
        .box(1.06, 0.05, 0.5, c, 0, 0.88);
      for (let i = 0; i < 3; i++)
        for (const x of [-1, 1]) {
          k.box(0.45, 0.21, 0.02, c, x * 0.24, 0.16 + i * 0.24, 0.235);
          k.ball(0.02, BRASS, x * 0.24, 0.265 + i * 0.24, 0.255);
        }
    },
  },
  chest: {
    name: '寶箱',
    group: G.sleep,
    w: 0.86,
    h: 0.58,
    d: 0.52,
    color: W,
    small: true,
    top: 0.55,
    draw: (k, c) => {
      k.box(0.84, 0.34, 0.5, c).tube(0.25, 0.25, 0.84, tone(c, 0.08), 0, -0.08, 0, 18, [
        0,
        0,
        Math.PI / 2,
      ]);
      for (const x of [-0.34, 0, 0.34]) {
        k.box(0.07, 0.35, 0.52, IRON, x).tube(0.262, 0.262, 0.07, IRON, x, 0.305, 0, 18, [
          0,
          0,
          Math.PI / 2,
        ]);
      }
      k.box(0.13, 0.15, 0.04, BRASS, 0, 0.26, 0.265).box(
        0.02,
        0.06,
        0.01,
        '#241a12',
        0,
        0.29,
        0.288,
      );
    },
  },
  crate: {
    name: '木箱',
    group: G.sleep,
    w: 0.6,
    h: 0.6,
    d: 0.6,
    color: LW,
    small: true,
    top: 0.6,
    draw: (k, c) => {
      const s = tone(c, -0.25);
      k.box(0.56, 0.58, 0.56, c, 0, 0.01);
      for (const y of [0, 0.53]) {
        for (const z of [-1, 1]) k.box(0.6, 0.07, 0.05, s, 0, y, z * 0.275);
        for (const x of [-1, 1]) k.box(0.05, 0.07, 0.5, s, x * 0.275, y);
      }
      for (const z of [-1, 1]) k.box(0.07, 0.66, 0.02, s, 0, -0.03, z * 0.285, [0, 0, 0.76]);
      for (const x of [-1, 1]) k.box(0.02, 0.66, 0.07, s, x * 0.285, -0.03, 0, [0.76, 0, 0]);
    },
  },
  barrel: {
    name: '木桶',
    group: G.sleep,
    w: 0.6,
    h: 0.8,
    d: 0.6,
    color: W,
    top: 0.8,
    draw: (k, c) => {
      k.tube(0.3, 0.24, 0.4, c, 0, 0, 0, 16).tube(0.24, 0.3, 0.4, c, 0, 0.4, 0, 16);
      for (const y of [0.08, 0.68]) k.tube(0.266, 0.266, 0.05, IRON, 0, y, 0, 16);
      for (const y of [0.28, 0.48]) k.tube(0.302, 0.302, 0.04, IRON, 0, y, 0, 16);
      k.tube(0.215, 0.215, 0.012, tone(c, -0.3), 0, 0.795, 0, 16);
    },
  },
  safe: {
    name: '保險箱',
    group: G.sleep,
    w: 0.6,
    h: 0.7,
    d: 0.55,
    color: '#4b5259',
    top: 0.7,
    draw: (k, c) => {
      k.box(0.6, 0.68, 0.52, c, 0, 0.02).box(0.5, 0.56, 0.03, tone(c, 0.16), 0, 0.08, 0.265);
      k.tube(0.07, 0.07, 0.04, STEEL, 0.02, 0.38, 0.29, 18, [Math.PI / 2, 0, 0]);
      k.box(0.2, 0.02, 0.02, STEEL, -0.02, 0.24, 0.31).box(
        0.02,
        0.2,
        0.02,
        STEEL,
        -0.02,
        0.15,
        0.31,
      );
    },
  },

  /* ---------- 廚房與浴室 ---------- */
  kitchen: {
    name: '流理台',
    group: G.cook,
    w: 1.8,
    h: 1.1,
    d: 0.62,
    color: '#dfe3df',
    top: 0.89,
    draw: (k, c) => {
      k.box(1.8, 0.1, 0.52, '#3b3b3b')
        .box(1.8, 0.75, 0.58, c, 0, 0.09)
        .box(1.84, 0.05, 0.64, STONE, 0, 0.84);
      for (let i = 0; i < 4; i++)
        k.box(0.42, 0.68, 0.02, tone(c, 0.35), -0.675 + i * 0.45, 0.13, 0.29).box(
          0.16,
          0.015,
          0.02,
          STEEL,
          -0.675 + i * 0.45,
          0.76,
          0.31,
        );
      k.box(0.58, 0.012, 0.4, STEEL, -0.42, 0.885).box(0.5, 0.014, 0.32, '#6d747a', -0.42, 0.886);
      k.tube(0.015, 0.018, 0.26, STEEL, -0.42, 0.88, -0.24, 8).box(
        0.03,
        0.02,
        0.18,
        STEEL,
        -0.42,
        1.12,
        -0.16,
      );
    },
  },
  stove: {
    name: '爐台',
    group: G.cook,
    w: 0.75,
    h: 0.95,
    d: 0.62,
    color: '#34373b',
    draw: (k, c) => {
      k.box(0.75, 0.88, 0.6, c).box(0.77, 0.03, 0.62, tone(c, 0.2), 0, 0.88);
      for (const x of [-0.18, 0.18])
        for (const z of [-0.14, 0.14])
          k.ring(0.085, 0.012, '#17181a', x, 0.92, z, [Math.PI / 2, 0, 0]);
      k.box(0.58, 0.4, 0.02, '#17181a', 0, 0.2, 0.305).box(0.56, 0.02, 0.03, STEEL, 0, 0.66, 0.325);
      for (let i = 0; i < 4; i++)
        k.tube(0.025, 0.025, 0.03, STEEL, -0.24 + i * 0.16, 0.76, 0.31, 10, [Math.PI / 2, 0, 0]);
      k.tube(0.13, 0.12, 0.14, '#b8553a', 0.18, 0.92, -0.14, 16).tube(
        0.135,
        0.135,
        0.015,
        tone('#b8553a', 0.2),
        0.18,
        1.06,
        -0.14,
        16,
      );
    },
  },
  oven: {
    name: '磚灶',
    group: G.cook,
    w: 1.2,
    h: 1.5,
    d: 0.9,
    color: '#a2664a',
    glow: { at: [0, 0.5, 0.6], color: '#ff8a3a', power: 7, range: 4, fire: true },
    flames: [
      { x: -0.1, y: 0.3, z: 0.3, size: 0.2 },
      { x: 0.1, y: 0.3, z: 0.28, size: 0.26 },
    ],
    top: 1.01,
    draw: (k, c) => {
      k.box(1.2, 0.95, 0.9, c)
        .box(1.28, 0.08, 0.98, tone(c, -0.25), 0, 0.93)
        .box(0.6, 0.6, 0.5, tone(c, -0.08), 0, 0.98, -0.18);
      k.box(0.56, 0.5, 0.06, '#1a0f0b', 0, 0.2, 0.43);
      for (let y = 0; y < 4; y++)
        for (let i = 0; i < 2; i++)
          k.box(
            0.22,
            0.09,
            0.02,
            tone(c, y % 2 ? 0.14 : -0.12),
            (i ? 1 : -1) * (0.42 + (y % 2) * 0.04),
            0.1 + y * 0.22,
            0.45,
          );
      k.glow().box(0.44, 0.06, 0.02, '#ff8a2e', 0, 0.24, 0.465).glow(false);
      k.tube(0.2, 0.16, 0.2, IRON, 0.32, 1.01, 0.18, 16);
    },
  },
  fridge: {
    name: '冰箱',
    group: G.cook,
    w: 0.7,
    h: 1.75,
    d: 0.65,
    color: '#cfd8dc',
    top: 1.75,
    draw: (k, c) => {
      k.box(0.7, 1.72, 0.58, tone(c, -0.1), 0, 0.03, -0.03);
      k.box(0.68, 0.98, 0.06, c, 0, 0.05, 0.29).box(0.68, 0.66, 0.06, c, 0, 1.07, 0.29);
      k.box(0.025, 0.4, 0.03, STEEL, -0.28, 0.56, 0.335).box(
        0.025,
        0.3,
        0.03,
        STEEL,
        -0.28,
        1.12,
        0.335,
      );
    },
  },
  shelfFood: {
    name: '食材架',
    group: G.cook,
    w: 1.1,
    h: 1.7,
    d: 0.4,
    color: LW,
    draw: (k, c) => {
      const r = createRandom(8);
      k.legs(1.1, 1.7, 0.4, 0.05, tone(c, -0.35));
      for (let y = 0; y < 4; y++) {
        k.box(1.08, 0.04, 0.38, c, 0, 0.16 + y * 0.46);
        for (let i = 0; i < 6; i++) {
          const col = ['#b5533c', '#d9a441', '#6d8a3e', '#7a93a8', '#e6d9b8', '#7a4a6a'][
            Math.floor(r() * 6)
          ];
          const x = -0.43 + i * 0.17;
          if (r() < 0.55)
            k.tube(0.055, 0.06, 0.17 + r() * 0.08, col, x, 0.2 + y * 0.46, 0, 10).tube(
              0.03,
              0.03,
              0.05,
              '#caa56a',
              x,
              0.37 + y * 0.46,
              0,
              8,
            );
          else if (r() < 0.6) k.box(0.13, 0.15 + r() * 0.08, 0.2, col, x, 0.2 + y * 0.46);
        }
      }
    },
  },
  bathtub: {
    name: '浴缸',
    group: G.cook,
    w: 0.85,
    h: 0.65,
    d: 1.7,
    color: WHITE,
    draw: (k, c) => {
      for (const x of [-1, 1])
        for (const z of [-1, 1]) k.ball(0.06, BRASS, x * 0.28, 0.06, z * 0.6);
      k.box(0.6, 0.12, 1.38, tone(c, -0.08), 0, 0.1).box(0.7, 0.4, 1.54, c, 0, 0.2);
      k.box(0.82, 0.06, 1.68, c, 0, 0.58).box(0.62, 0.012, 1.46, '#8fd0e0', 0, 0.635);
      k.tube(0.02, 0.02, 0.3, BRASS, 0, 0.62, -0.79, 8).box(
        0.03,
        0.03,
        0.16,
        BRASS,
        0,
        0.88,
        -0.79,
      );
    },
  },
  toilet: {
    name: '馬桶',
    group: G.cook,
    w: 0.42,
    h: 0.8,
    d: 0.7,
    color: WHITE,
    draw: (k, c) => {
      k.box(0.42, 0.42, 0.18, c, 0, 0.38, -0.25).box(
        0.44,
        0.04,
        0.2,
        tone(c, -0.06),
        0,
        0.8,
        -0.25,
      );
      k.tube(0.17, 0.12, 0.36, c, 0, 0, 0.04, 16).tube(
        0.21,
        0.18,
        0.05,
        tone(c, -0.05),
        0,
        0.36,
        0.08,
        20,
      );
      k.box(0.05, 0.02, 0.02, STEEL, -0.12, 0.7, -0.15);
    },
  },
  basin: {
    name: '洗手台',
    group: G.cook,
    w: 0.7,
    h: 1.65,
    d: 0.45,
    color: WHITE,
    draw: (k, c) => {
      k.box(0.66, 0.74, 0.4, tone('#7c93a0', 0.1))
        .box(0.7, 0.1, 0.45, c, 0, 0.74)
        .box(0.5, 0.012, 0.28, tone(c, -0.18), 0, 0.835, 0.03);
      k.tube(0.014, 0.014, 0.14, STEEL, 0, 0.84, -0.15, 8).box(
        0.02,
        0.02,
        0.12,
        STEEL,
        0,
        0.96,
        -0.1,
      );
      k.box(0.6, 0.62, 0.03, W, 0, 1.03, -0.2).box(0.54, 0.56, 0.01, GLASS, 0, 1.06, -0.18);
    },
  },

  /* ---------- 燈與火 ---------- */
  fireplace: {
    name: '壁爐',
    group: G.light,
    w: 1.7,
    h: 2.3,
    d: 0.6,
    color: STONE,
    glow: { at: [0, 0.6, 0.65], color: '#ff8a3a', power: 16, range: 7, fire: true },
    flames: [
      { x: -0.17, y: 0.2, z: 0.1, size: 0.3 },
      { x: 0.02, y: 0.2, z: 0.12, size: 0.46 },
      { x: 0.2, y: 0.2, z: 0.1, size: 0.27 },
    ],
    draw: (k, c) => {
      const r = createRandom(4);
      for (const x of [-1, 1]) {
        k.box(0.42, 1.15, 0.55, c, x * 0.62);
        for (let y = 0; y < 5; y++)
          k.box(
            0.2 + r() * 0.17,
            0.17,
            0.03,
            tone(c, (r() - 0.5) * 0.35),
            x * (0.6 + (r() - 0.5) * 0.08),
            0.05 + y * 0.215,
            0.275,
          );
      }
      k.box(1.66, 0.3, 0.55, c, 0, 1.12)
        .box(1.86, 0.09, 0.68, DW, 0, 1.42)
        .box(1.1, 0.82, 0.42, tone(c, -0.06), 0, 1.5, -0.08);
      for (let y = 0; y < 3; y++)
        for (let i = 0; i < 3; i++)
          k.box(
            0.26,
            0.17,
            0.03,
            tone(c, (r() - 0.5) * 0.35),
            -0.34 + i * 0.32 + (y % 2) * 0.06,
            1.56 + y * 0.25,
            0.13,
          );
      k.box(0.86, 1.12, 0.06, '#160d0a', 0, 0, -0.2)
        .box(0.86, 0.06, 0.5, '#2a1a12')
        .box(1.7, 0.06, 0.9, tone(c, -0.2), 0, -0.005, 0.15);
      for (const [x, a] of [
        [-0.14, 0.2],
        [0.14, -0.24],
        [0, 0.05],
      ] as const)
        k.tube(0.055, 0.055, 0.52, DW, x, -0.12, 0.1, 9, [0, a, Math.PI / 2]);
      k.glow().ball(0.12, '#ff7a1e', 0, 0.09, 0.08, [2.4, 0.4, 1], 1).glow(false);
    },
  },
  campfire: {
    name: '營火',
    group: G.light,
    w: 0.9,
    h: 0.5,
    d: 0.9,
    color: DW,
    glow: { at: [0, 0.6, 0], color: '#ff8a3a', power: 14, range: 7, fire: true },
    flames: [
      { x: 0, y: 0.1, z: 0, size: 0.5 },
      { x: 0.1, y: 0.1, z: 0.08, size: 0.32 },
      { x: -0.1, y: 0.1, z: -0.05, size: 0.3 },
    ],
    draw: (k, c) => {
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        k.ball(
          0.1,
          i % 2 ? STONE : DSTONE,
          Math.cos(a) * 0.38,
          0.05,
          Math.sin(a) * 0.38,
          [1, 0.8, 1.1],
          1,
        );
      }
      for (let i = 0; i < 5; i++) k.tube(0.035, 0.045, 0.5, c, 0, 0, 0, 8, [0.95, i * 1.26, 0]);
    },
  },
  torch: {
    name: '火把',
    group: G.light,
    w: 0.18,
    h: 0.6,
    d: 0.3,
    color: DW,
    wall: 1.35,
    glow: { at: [0, 0.66, 0.24], color: '#ff9440', power: 8, range: 5.5, fire: true },
    flames: [{ x: 0, y: 0.5, z: 0.21, size: 0.26 }],
    draw: (k, c) => {
      k.box(0.09, 0.2, 0.03, IRON, 0, 0.1, 0.015).box(0.03, 0.03, 0.16, IRON, 0, 0.2, 0.08);
      k.tube(0.035, 0.02, 0.46, c, 0, 0.02, 0.12, 9, [0.35, 0, 0]).tube(
        0.06,
        0.045,
        0.09,
        IRON,
        0,
        0.42,
        0.2,
        10,
      );
    },
  },
  brazier: {
    name: '火盆',
    group: G.light,
    w: 0.6,
    h: 0.95,
    d: 0.6,
    color: IRON,
    glow: { at: [0, 1.3, 0], color: '#ff8f3e', power: 11, range: 6.5, fire: true },
    flames: [
      { x: 0, y: 0.86, z: 0, size: 0.42 },
      { x: 0.1, y: 0.86, z: 0.05, size: 0.27 },
      { x: -0.09, y: 0.86, z: 0.02, size: 0.26 },
    ],
    draw: (k, c) => {
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        k.tube(0.018, 0.018, 0.86, c, Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12, 6, [
          Math.sin(a) * 0.2,
          0,
          -Math.cos(a) * 0.2,
        ]);
      }
      k.tube(0.3, 0.16, 0.2, c, 0, 0.72, 0, 14).ring(0.3, 0.018, tone(c, 0.25), 0, 0.92, 0, [
        Math.PI / 2,
        0,
        0,
      ]);
      k.glow().tube(0.26, 0.24, 0.02, '#ff7a1e', 0, 0.9, 0, 12).glow(false);
    },
  },
  floorLamp: {
    name: '立燈',
    group: G.light,
    w: 0.44,
    h: 1.65,
    d: 0.44,
    color: '#f3dfb4',
    glow: { at: [0, 1.45, 0], color: '#ffd08a', power: 9, range: 6 },
    draw: (k, c) => {
      k.tube(0.15, 0.17, 0.03, IRON, 0, 0, 0, 18).tube(0.014, 0.014, 1.35, IRON, 0, 0.02, 0, 8);
      k.glow().tube(0.13, 0.22, 0.3, c, 0, 1.34, 0, 20).glow(false);
    },
  },
  deskLamp: {
    name: '檯燈',
    group: G.light,
    w: 0.28,
    h: 0.46,
    d: 0.28,
    color: '#3f7a58',
    small: true,
    glow: { at: [0, 0.3, 0.05], color: '#ffd691', power: 4, range: 3.4 },
    draw: (k, c) => {
      k.tube(0.08, 0.09, 0.02, BRASS, 0, 0, 0, 16).tube(0.01, 0.01, 0.34, BRASS, 0, 0.01, 0, 8);
      k.box(0.3, 0.09, 0.15, c, 0, 0.33, 0.03)
        .glow()
        .box(0.27, 0.012, 0.12, LAMP, 0, 0.32, 0.03)
        .glow(false);
    },
  },
  candle: {
    name: '燭台',
    group: G.light,
    w: 0.24,
    h: 0.36,
    d: 0.1,
    color: BRASS,
    small: true,
    glow: { at: [0, 0.45, 0], color: '#ffb866', power: 4, range: 4, fire: true },
    flames: [
      { x: 0, y: 0.345, z: 0, size: 0.07 },
      { x: -0.1, y: 0.285, z: 0, size: 0.06 },
      { x: 0.1, y: 0.285, z: 0, size: 0.06 },
    ],
    draw: (k, c) => {
      k.tube(0.05, 0.065, 0.02, c, 0, 0, 0, 14)
        .tube(0.01, 0.014, 0.2, c, 0, 0.02, 0, 8)
        .box(0.2, 0.014, 0.014, c, 0, 0.15);
      for (const x of [-0.1, 0.1]) {
        k.tube(0.022, 0.012, 0.02, c, x, 0.155, 0, 10);
        candle(k, x, 0.17, 0, 0.11);
      }
      candle(k, 0, 0.22, 0, 0.12);
    },
  },
  lantern: {
    name: '提燈',
    group: G.light,
    w: 0.2,
    h: 0.36,
    d: 0.2,
    color: IRON,
    small: true,
    glow: { at: [0, 0.2, 0], color: '#ffc06a', power: 5, range: 4.4, fire: true },
    draw: (k, c) => {
      k.box(0.18, 0.03, 0.18, c)
        .legs(0.18, 0.22, 0.18, 0.018, c, 0.03)
        .box(0.2, 0.025, 0.2, c, 0, 0.24)
        .cone(0.11, 0.07, c, 0, 0.26, 0, 4, [0, Math.PI / 4, 0]);
      k.ring(0.05, 0.007, c, 0, 0.35)
        .glow()
        .ball(0.05, '#ffd27a', 0, 0.13, 0, [1, 1.4, 1])
        .glow(false);
    },
  },
  chandelier: {
    name: '吊燈',
    group: G.light,
    w: 1.1,
    h: 0.9,
    d: 1.1,
    color: IRON,
    hang: true,
    glow: { at: [0, 0.05, 0], color: '#ffc67a', power: 13, range: 8, fire: true },
    flames: Array.from({ length: 8 }, (_, i) => ({
      x: Math.cos((i / 8) * Math.PI * 2) * 0.5,
      y: 0.18,
      z: Math.sin((i / 8) * Math.PI * 2) * 0.5,
      size: 0.075,
    })),
    draw: (k, c) => {
      k.tube(0.012, 0.012, 0.82, c, 0, 0.06, 0, 6).ring(0.5, 0.022, c, 0, 0.03, 0, [
        Math.PI / 2,
        0,
        0,
      ]);
      k.box(1, 0.03, 0.03, c, 0, 0.015).box(0.03, 0.03, 1, c, 0, 0.015);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        k.tube(0.035, 0.02, 0.03, c, Math.cos(a) * 0.5, 0.04, Math.sin(a) * 0.5, 8);
        candle(k, Math.cos(a) * 0.5, 0.06, Math.sin(a) * 0.5, 0.11);
      }
    },
  },
  pendant: {
    name: '垂吊燈',
    group: G.light,
    w: 0.46,
    h: 1.1,
    d: 0.46,
    color: '#e8a33d',
    hang: true,
    glow: { at: [0, -0.1, 0], color: '#ffd89a', power: 10, range: 6.5 },
    draw: (k, c) => {
      k.tube(0.006, 0.006, 0.86, '#2a2a2a', 0, 0.24, 0, 6).tube(0.05, 0.23, 0.2, c, 0, 0.05, 0, 20);
      k.glow().ball(0.075, '#fff0c4', 0, 0.06).glow(false);
    },
  },
  paperLamp: {
    name: '紙燈籠',
    group: G.light,
    w: 0.5,
    h: 0.95,
    d: 0.5,
    color: '#e0533a',
    hang: true,
    glow: { at: [0, 0.15, 0], color: '#ff9a62', power: 7, range: 5.5 },
    draw: (k, c) => {
      k.tube(0.006, 0.006, 0.5, '#2a2a2a', 0, 0.45, 0, 6)
        .tube(0.09, 0.09, 0.03, '#2a2320', 0, 0.43, 0, 14)
        .tube(0.09, 0.09, 0.03, '#2a2320', 0, -0.02, 0, 14);
      k.glow();
      for (const [y, a, b] of [
        [0, 0.1, 0.19],
        [0.1, 0.19, 0.225],
        [0.2, 0.225, 0.225],
        [0.26, 0.225, 0.19],
        [0.34, 0.19, 0.1],
      ] as const)
        k.tube(b, a, 0.1, c, 0, y, 0, 18);
      k.glow(false).box(0.02, 0.16, 0.02, '#d8b25c', 0, -0.17);
    },
  },
  ceilingLight: {
    name: '日光燈',
    group: G.light,
    w: 1.3,
    h: 0.1,
    d: 0.22,
    color: '#eef6ff',
    hang: true,
    glow: { at: [0, -0.2, 0], color: '#dcebff', power: 8, range: 8 },
    draw: (k, c) => {
      k.box(1.3, 0.05, 0.22, '#c8ccd0', 0, 0.05).glow();
      for (const z of [-0.05, 0.05]) k.box(1.22, 0.04, 0.05, c, 0, 0.012, z);
      k.glow(false);
    },
  },

  /* ---------- 掛在牆上 ---------- */
  window: {
    name: '窗戶',
    group: G.wall,
    w: 1.1,
    h: 1.2,
    d: 0.12,
    color: WHITE,
    wall: 0.95,
    pane: true,
    draw: (k, c) => {
      k.glow().box(1, 1.1, 0.02, '#bfe2f5', 0, 0.05, 0.015).glow(false);
      for (const x of [-0.52, 0.52]) k.box(0.07, 1.2, 0.08, c, x, 0, 0.04);
      for (const y of [0, 1.13]) k.box(1.11, 0.07, 0.08, c, 0, y, 0.04);
      k.box(0.04, 1.1, 0.05, c, 0, 0.04, 0.035)
        .box(1, 0.04, 0.05, c, 0, 0.66, 0.035)
        .box(1.22, 0.05, 0.16, c, 0, -0.04, 0.07);
    },
  },
  curtainWindow: {
    name: '有窗簾的窗戶',
    group: G.wall,
    w: 1.9,
    h: 1.8,
    d: 0.2,
    color: '#a4453f',
    wall: 0.5,
    pane: true,
    draw: (k, c) => {
      k.glow().box(1.1, 1.3, 0.02, '#bfe2f5', 0, 0.32, 0.015).glow(false);
      for (const x of [-0.57, 0, 0.57]) k.box(0.06, 1.36, 0.06, WHITE, x, 0.29, 0.03);
      for (const y of [0.29, 0.98, 1.6]) k.box(1.2, 0.05, 0.06, WHITE, 0, y, 0.03);
      k.tube(0.02, 0.02, 1.9, BRASS, 0, 0.8, 0.12, 8, [0, 0, Math.PI / 2]);
      for (const s of [-1, 1])
        for (let i = 0; i < 6; i++)
          k.tube(
            0.055,
            0.06,
            1.68,
            tone(c, i % 2 ? -0.1 : 0.06),
            s * (0.5 + i * 0.078),
            0.06,
            0.12,
            8,
          );
      k.box(1.86, 0.16, 0.1, tone(c, -0.18), 0, 1.66, 0.13);
    },
  },
  archWindow: {
    name: '彩繪窗',
    group: G.wall,
    w: 1,
    h: 1.9,
    d: 0.12,
    color: DSTONE,
    wall: 0.8,
    pane: true,
    draw: (k, c) => {
      const hues = ['#d8574a', '#e8b23f', '#4c9bd0', '#58a86a', '#9a63c0', '#e07fae'];
      k.glow();
      for (let y = 0; y < 5; y++)
        for (let x = 0; x < 3; x++)
          k.box(
            0.255,
            0.25,
            0.02,
            hues[(x * 2 + y * 5) % 6],
            -0.27 + x * 0.27,
            0.07 + y * 0.265,
            0.02,
          );
      for (let i = 0; i < 6; i++)
        k.box(
          0.18,
          0.24,
          0.02,
          hues[(i * 5 + 1) % 6],
          Math.cos(((i + 0.5) / 6) * Math.PI) * 0.26,
          1.36 + Math.sin(((i + 0.5) / 6) * Math.PI) * 0.26 - 0.12 + 0.06,
          0.02,
          [0, 0, ((i + 0.5) / 6) * Math.PI - Math.PI / 2],
        );
      k.glow(false)
        .box(0.1, 1.4, 0.1, c, -0.46, 0, 0.05)
        .box(0.1, 1.4, 0.1, c, 0.46, 0, 0.05)
        .box(1.02, 0.08, 0.12, c, 0, -0.02, 0.06);
      for (let i = 0; i < 9; i++)
        k.box(
          0.19,
          0.1,
          0.1,
          c,
          Math.cos(((i + 0.5) / 9) * Math.PI) * 0.46,
          1.36 + Math.sin(((i + 0.5) / 9) * Math.PI) * 0.46,
          0.05,
          [0, 0, ((i + 0.5) / 9) * Math.PI - Math.PI / 2],
        );
    },
  },
  shoji: {
    name: '和紙窗',
    group: G.wall,
    w: 1.7,
    h: 1.8,
    d: 0.08,
    color: DW,
    wall: 0,
    pane: true,
    draw: (k, c) => {
      k.glow().box(1.6, 1.72, 0.02, '#fbf3df', 0, 0.04, 0.02).glow(false);
      for (let i = 0; i <= 8; i++)
        k.box(i % 4 ? 0.018 : 0.06, 1.8, 0.05, c, -0.82 + i * 0.205, 0, 0.03);
      for (let i = 0; i <= 6; i++) k.box(1.7, i % 6 ? 0.018 : 0.06, 0.05, c, 0, i * 0.29, 0.03);
    },
  },
  door: {
    name: '木門',
    group: G.wall,
    w: 1.05,
    h: 2.1,
    d: 0.14,
    color: W,
    wall: 0,
    draw: (k, c) => {
      const f = tone(c, -0.35);
      for (const x of [-0.48, 0.48]) k.box(0.1, 2.1, 0.12, f, x, 0, 0.06);
      k.box(1.06, 0.1, 0.12, f, 0, 2, 0.06).box(0.88, 2, 0.06, c, 0, 0, 0.04);
      for (const [y, h] of [
        [0.16, 0.7],
        [1, 0.84],
      ] as const)
        for (const x of [-0.21, 0.21]) k.box(0.32, h, 0.02, tone(c, 0.12), x, y, 0.075);
      k.ball(0.035, BRASS, 0.36, 0.95, 0.11);
    },
  },
  ironDoor: {
    name: '鐵柵門',
    group: G.wall,
    w: 1.15,
    h: 2.1,
    d: 0.14,
    color: IRON,
    wall: 0,
    draw: (k, c) => {
      k.box(0.98, 2, 0.02, '#120f10', 0, 0, 0.012);
      for (const x of [-0.53, 0.53]) k.box(0.1, 2.1, 0.12, DSTONE, x, 0, 0.06);
      k.box(1.16, 0.12, 0.12, DSTONE, 0, 1.98, 0.06);
      for (let i = 0; i < 7; i++) k.tube(0.018, 0.018, 1.96, c, -0.42 + i * 0.14, 0.01, 0.07, 8);
      for (const y of [0.3, 1, 1.7]) k.box(0.96, 0.05, 0.03, c, 0, y, 0.075);
      k.box(0.13, 0.16, 0.05, tone(c, 0.25), 0.36, 0.95, 0.1);
    },
  },
  slideDoor: {
    name: '自動門',
    group: G.wall,
    w: 1.4,
    h: 2.15,
    d: 0.14,
    color: '#7f8a96',
    wall: 0,
    draw: (k, c) => {
      for (const x of [-0.64, 0.64]) k.box(0.13, 2.15, 0.14, tone(c, -0.35), x, 0, 0.07);
      k.box(1.4, 0.16, 0.14, tone(c, -0.35), 0, 2, 0.07);
      for (const x of [-0.29, 0.29])
        k.box(0.56, 2, 0.06, c, x, 0, 0.04)
          .box(0.4, 0.55, 0.02, tone(c, 0.2), x, 0.2, 0.075)
          .box(0.4, 0.8, 0.02, tone(c, -0.15), x, 1, 0.075);
      k.glow()
        .box(0.5, 0.035, 0.02, '#6ff0c8', 0, 2.06, 0.145)
        .box(0.012, 1.98, 0.01, '#6fd8f0', 0, 0, 0.075)
        .glow(false);
    },
  },
  frame: {
    name: '掛畫',
    group: G.wall,
    w: 0.9,
    h: 0.7,
    d: 0.06,
    color: BRASS,
    wall: 1.3,
    picture: { w: 0.76, h: 0.56, y: 0.07, z: 0.045 },
    draw: (k, c) => {
      k.box(0.9, 0.7, 0.03, c, 0, 0, 0.015).box(0.76, 0.56, 0.02, '#7fa6b8', 0, 0.07, 0.03);
      k.box(0.76, 0.2, 0.006, '#6b8a52', 0, 0.07, 0.041).ball(
        0.08,
        '#f3d38a',
        0.2,
        0.47,
        0.04,
        [1, 1, 0.05],
      );
      k.cone(0.16, 0.22, '#5c6f7a', -0.14, 0.25, 0.04, 3, [0, 0, 0]);
      for (const x of [-0.43, 0.43]) k.box(0.045, 0.7, 0.05, tone(c, 0.15), x, 0, 0.025);
      for (const y of [0, 0.655]) k.box(0.9, 0.045, 0.05, tone(c, 0.15), 0, y, 0.025);
    },
  },
  banner: {
    name: '旗幟',
    group: G.wall,
    w: 0.7,
    h: 1.5,
    d: 0.08,
    color: '#7a2734',
    wall: 1.05,
    picture: { w: 0.44, h: 0.44, y: 0.72, z: 0.055 },
    draw: (k, c) => {
      k.tube(0.02, 0.02, 0.84, BRASS, 0, 1.06, 0.05, 8, [0, 0, Math.PI / 2]).box(
        0.66,
        1.2,
        0.02,
        c,
        0,
        0.28,
        0.035,
      );
      for (const x of [-1, 1]) k.box(0.03, 1.2, 0.006, BRASS, x * 0.29, 0.28, 0.047);
      k.box(0.34, 0.34, 0.02, c, -0.16, 0.14, 0.035, [0, 0, 0.78]).box(
        0.34,
        0.34,
        0.02,
        c,
        0.16,
        0.14,
        0.035,
        [0, 0, 0.78],
      );
      k.ring(0.13, 0.02, BRASS, 0, 0.94, 0.05).box(
        0.2,
        0.2,
        0.008,
        BRASS,
        0,
        0.84,
        0.05,
        [0, 0, 0.785],
      );
    },
  },
  clock: {
    name: '時鐘',
    group: G.wall,
    w: 0.44,
    h: 0.44,
    d: 0.06,
    color: DW,
    wall: 1.65,
    draw: (k, c) => {
      k.tube(0.22, 0.22, 0.05, c, 0, 0.195, 0.025, 26, [Math.PI / 2, 0, 0]).tube(
        0.18,
        0.18,
        0.012,
        PAPER,
        0,
        0.214,
        0.054,
        26,
        [Math.PI / 2, 0, 0],
      );
      for (let i = 0; i < 12; i++)
        k.box(
          0.012,
          0.03,
          0.006,
          '#222222',
          Math.sin((i / 6) * Math.PI) * 0.15,
          0.205 + Math.cos((i / 6) * Math.PI) * 0.15,
          0.062,
        );
      k.box(0.014, 0.12, 0.006, '#222222', 0.03, 0.21, 0.066, [0, 0, -0.5]).box(
        0.018,
        0.09,
        0.006,
        '#222222',
        -0.03,
        0.205,
        0.066,
        [0, 0, 0.9],
      );
    },
  },
  mirror: {
    name: '鏡子',
    group: G.wall,
    w: 0.7,
    h: 1,
    d: 0.05,
    color: BRASS,
    wall: 0.95,
    draw: (k, c) => {
      k.ball(0.5, c, 0, 0.5, 0.01, [0.7, 1, 0.08], 3)
        .ball(0.5, '#cfe6ee', 0, 0.5, 0.03, [0.58, 0.86, 0.06], 3)
        .ball(0.05, c, 0, 1, 0.03);
    },
  },
  wallShelf: {
    name: '壁架',
    group: G.wall,
    w: 1,
    h: 0.5,
    d: 0.24,
    color: W,
    wall: 1.35,
    draw: (k, c) => {
      k.box(1, 0.035, 0.24, c, 0, 0.12, 0.12);
      for (const x of [-0.4, 0.4]) k.box(0.03, 0.13, 0.18, DW, x, 0, 0.09);
      books(k, -0.44, -0.05, 0.155, 0.11, 0.26, 3);
      k.tube(0.05, 0.035, 0.09, '#b8694a', 0.14, 0.155, 0.12, 12).ball(
        0.09,
        LEAF,
        0.14,
        0.32,
        0.12,
        [1, 1.1, 1],
        1,
      );
      k.tube(0.035, 0.04, 0.14, '#6a94b0', 0.33, 0.155, 0.12, 12);
    },
  },
  swords: {
    name: '交叉的劍',
    group: G.wall,
    w: 0.9,
    h: 0.9,
    d: 0.08,
    color: '#7a2734',
    wall: 1.3,
    draw: (k, c) => {
      for (const s of [-1, 1]) {
        k.at(0, 0.45, 0.04 + s * 0.008, [0, 0, s * 0.78]);
        k.box(0.05, 0.72, 0.012, STEEL, 0, -0.2)
          .cone(0.035, 0.08, STEEL, 0, 0.52, 0, 4)
          .box(0.2, 0.03, 0.03, BRASS, 0, -0.23)
          .box(0.03, 0.15, 0.03, DW, 0, -0.38)
          .ball(0.028, BRASS, 0, -0.4);
      }
      k.at()
        .tube(0.19, 0.19, 0.04, c, 0, 0.43, 0.06, 6, [Math.PI / 2, 0, 0])
        .tube(0.1, 0.1, 0.02, BRASS, 0, 0.44, 0.085, 6, [Math.PI / 2, 0, 0]);
    },
  },
  trophy: {
    name: '鹿頭',
    group: G.wall,
    w: 0.8,
    h: 0.9,
    d: 0.45,
    color: '#9a6b42',
    wall: 1.35,
    draw: (k, c) => {
      k.box(0.34, 0.42, 0.04, DW, 0, 0.02, 0.02)
        .ball(0.13, c, 0, 0.26, 0.12, [0.9, 1.2, 1.1])
        .ball(0.1, c, 0, 0.4, 0.24, [0.9, 0.95, 1.4])
        .ball(0.055, tone(c, -0.5), 0, 0.365, 0.37);
      for (const s of [-1, 1]) {
        k.ball(0.05, c, s * 0.12, 0.47, 0.18, [1.5, 0.6, 0.5]).ball(
          0.014,
          '#1a1410',
          s * 0.075,
          0.43,
          0.3,
        );
        k.tube(0.012, 0.018, 0.32, PAPER, s * 0.15, 0.46, 0.18, 6, [0, 0, -s * 0.7])
          .tube(0.008, 0.013, 0.26, PAPER, s * 0.27, 0.62, 0.18, 6, [0, 0, s * 0.15])
          .tube(0.007, 0.01, 0.16, PAPER, s * 0.19, 0.6, 0.18, 6, [0, 0, s * 0.3])
          .tube(0.007, 0.01, 0.14, PAPER, s * 0.33, 0.6, 0.18, 6, [0, 0, -s * 0.6]);
      }
    },
  },
  blackboard: {
    name: '黑板',
    group: G.wall,
    w: 2.4,
    h: 1.1,
    d: 0.1,
    color: '#2f5547',
    wall: 0.85,
    picture: { w: 2.3, h: 1, y: 0.05, z: 0.04 },
    draw: (k, c) => {
      k.box(2.4, 1.1, 0.03, W, 0, 0, 0.015)
        .box(2.3, 1, 0.01, c, 0, 0.05, 0.033)
        .box(2.4, 0.03, 0.09, W, 0, 0, 0.05)
        .box(0.14, 0.04, 0.05, '#3b5b8a', 0.8, 0.03, 0.06);
      for (const [x, y, w] of [
        [-0.7, 0.8, 0.6],
        [-0.76, 0.68, 0.48],
        [-0.62, 0.56, 0.76],
        [0.5, 0.75, 0.3],
      ] as const)
        k.box(w, 0.02, 0.004, '#dfe8e0', x, y, 0.04);
      k.ring(0.16, 0.008, '#dfe8e0', 0.62, 0.42, 0.04);
    },
  },
  noticeBoard: {
    name: '告示板',
    group: G.wall,
    w: 1.3,
    h: 0.95,
    d: 0.06,
    color: '#b98a5a',
    wall: 1,
    draw: (k, c) => {
      k.box(1.3, 0.95, 0.03, DW, 0, 0, 0.015).box(1.2, 0.85, 0.01, c, 0, 0.05, 0.032);
      const r = createRandom(12);
      for (let i = 0; i < 8; i++) {
        const x = -0.46 + (i % 4) * 0.3 + (r() - 0.5) * 0.06;
        const y = 0.12 + Math.floor(i / 4) * 0.4 + r() * 0.05;
        k.box(0.2 + r() * 0.05, 0.26 + r() * 0.05, 0.004, i % 3 ? PAPER : '#d9c08a', x, y, 0.04, [
          0,
          0,
          (r() - 0.5) * 0.2,
        ]).ball(0.014, '#c0392b', x, y + 0.26, 0.045);
      }
    },
  },
  vines: {
    name: '藤蔓',
    group: G.wall,
    w: 1.2,
    h: 1.8,
    d: 0.14,
    color: LEAF,
    wall: 0.9,
    draw: (k, c) => {
      const r = createRandom(77);
      for (let i = 0; i < 7; i++) {
        const x = -0.52 + i * 0.17;
        const long = 0.6 + r() * 1.1;
        k.box(0.012, long, 0.012, tone(c, -0.35), x, 1.8 - long, 0.03);
        for (let y = 0; y < long; y += 0.1)
          k.ball(
            0.055,
            tone(c, (r() - 0.5) * 0.4),
            x + (r() - 0.5) * 0.12,
            1.8 - y,
            0.05 + r() * 0.03,
            [1, 0.8, 0.5],
            1,
          );
      }
    },
  },

  /* ---------- 小東西 ---------- */
  bookPile: {
    name: '一疊書',
    group: G.deco,
    w: 0.26,
    h: 0.22,
    d: 0.2,
    color: '#8e2f28',
    small: true,
    draw: (k, c) => {
      for (let i = 0; i < 4; i++) {
        const col = i ? BOOKS[(i * 2 + 1) % 6] : c;
        k.box(0.24 - i * 0.015, 0.05, 0.18, col, 0, i * 0.052, 0, [
          0,
          [0, 0.3, -0.2, 0.5][i],
          0,
        ]).box(0.225 - i * 0.015, 0.034, 0.182, PAPER, 0.006, i * 0.052 + 0.008, 0, [
          0,
          [0, 0.3, -0.2, 0.5][i],
          0,
        ]);
      }
    },
  },
  openBook: {
    name: '攤開的書',
    group: G.deco,
    w: 0.46,
    h: 0.06,
    d: 0.32,
    color: '#5a2f3c',
    small: true,
    draw: (k, c) => {
      k.box(0.46, 0.012, 0.32, c);
      for (const s of [-1, 1]) {
        k.box(0.215, 0.028, 0.29, PAPER, s * 0.108, 0.012, 0, [0, 0, s * 0.1]);
        for (let i = 0; i < 5; i++)
          k.box(0.15, 0.002, 0.012, '#8a7a5c', s * 0.11, 0.0415 + 0, -0.09 + i * 0.045, [
            0,
            0,
            s * 0.1,
          ]);
      }
    },
  },
  papers: {
    name: '散落的紙',
    group: G.deco,
    w: 0.6,
    h: 0.01,
    d: 0.5,
    color: PAPER,
    small: true,
    draw: (k, c) => {
      const r = createRandom(5);
      for (let i = 0; i < 6; i++)
        k.box(
          0.2,
          0.003,
          0.28,
          tone(c, r() * 0.4),
          (r() - 0.5) * 0.36,
          i * 0.003,
          (r() - 0.5) * 0.26,
          [0, r() * 3, 0],
        );
    },
  },
  map: {
    name: '地圖',
    group: G.deco,
    w: 0.7,
    h: 0.03,
    d: 0.5,
    color: '#e2cfa0',
    small: true,
    picture: { w: 0.66, h: 0.46, y: 0.012, z: 0, flat: true },
    draw: (k, c) => {
      k.box(0.7, 0.008, 0.5, c)
        .ball(0.12, '#a9b98a', -0.12, 0.006, -0.05, [1.3, 0.04, 0.8], 1)
        .ball(0.09, '#a9b98a', 0.17, 0.006, 0.09, [1, 0.04, 0.8], 1)
        .box(0.05, 0.003, 0.012, '#b3372c', 0.18, 0.01, 0.08, [0, 0.8, 0])
        .box(0.05, 0.003, 0.012, '#b3372c', 0.18, 0.01, 0.08, [0, -0.8, 0]);
    },
  },
  dishes: {
    name: '餐具',
    group: G.deco,
    w: 0.7,
    h: 0.16,
    d: 0.4,
    color: WHITE,
    small: true,
    draw: (k, c) => {
      for (const x of [-0.2, 0.2])
        k.tube(0.12, 0.08, 0.015, c, x, 0, 0.04, 20)
          .ball(0.055, x < 0 ? '#c4823f' : '#7f9a4a', x, 0.03, 0.04, [1.2, 0.7, 1], 1)
          .box(0.012, 0.006, 0.16, STEEL, x + 0.15, 0, 0.04)
          .tube(0.035, 0.028, 0.1, '#a7c7d6', x + 0.05, 0, -0.14, 12);
    },
  },
  mugs: {
    name: '酒杯與酒壺',
    group: G.deco,
    w: 0.5,
    h: 0.28,
    d: 0.3,
    color: '#a06a3c',
    small: true,
    draw: (k, c) => {
      k.tube(0.05, 0.08, 0.2, '#7a4a3a', 0, 0, -0.05, 14).tube(
        0.03,
        0.05,
        0.07,
        '#7a4a3a',
        0,
        0.2,
        -0.05,
        12,
      );
      for (const [x, z] of [
        [-0.17, 0.05],
        [0.16, 0.07],
        [0.05, 0.12],
      ] as const) {
        k.tube(0.05, 0.05, 0.12, c, x, 0, z, 12)
          .tube(0.054, 0.054, 0.012, IRON, x, 0.03, z, 12)
          .ball(0.046, '#fff6e0', x, 0.12, z, [1, 0.45, 1], 1)
          .ring(0.032, 0.009, c, x + 0.06, 0.06, z);
      }
    },
  },
  tea: {
    name: '茶具',
    group: G.deco,
    w: 0.4,
    h: 0.16,
    d: 0.28,
    color: '#5f8f86',
    small: true,
    draw: (k, c) => {
      k.box(0.4, 0.014, 0.28, DW)
        .ball(0.065, c, -0.07, 0.075, -0.02, [1.1, 0.9, 1.1])
        .ball(0.015, c, -0.07, 0.14, -0.02)
        .tube(0.01, 0.014, 0.08, c, 0.01, 0.055, -0.02, 8, [0, 0, -0.9])
        .ring(0.04, 0.008, c, -0.15, 0.08, -0.02);
      for (const z of [-0.06, 0.07]) k.tube(0.03, 0.022, 0.05, WHITE, 0.12, 0.014, z, 12);
    },
  },
  potions: {
    name: '藥水瓶',
    group: G.deco,
    w: 0.6,
    h: 0.28,
    d: 0.2,
    color: '#57d8a4',
    small: true,
    draw: (k, c) => {
      const list = [c, '#ff7a94', '#79a7ff', '#ffc35a'];
      k.glow();
      list.forEach((v, i) => {
        const x = -0.22 + i * 0.15;
        if (i % 2) k.tube(0.045, 0.045, 0.13, v, x, 0, 0, 12);
        else k.ball(0.06, v, x, 0.058, 0.02);
      });
      k.glow(false);
      list.forEach((_, i) => {
        const x = -0.22 + i * 0.15;
        const y = i % 2 ? 0.13 : 0.11;
        k.tube(0.018, 0.024, 0.06, '#d6e8ec', x, y, i % 2 ? 0 : 0.02, 10).tube(
          0.02,
          0.016,
          0.025,
          LW,
          x,
          y + 0.055,
          i % 2 ? 0 : 0.02,
          8,
        );
      });
    },
  },
  crystalBall: {
    name: '水晶球',
    group: G.deco,
    w: 0.24,
    h: 0.3,
    d: 0.24,
    color: '#b79cff',
    small: true,
    glow: { at: [0, 0.25, 0], color: '#b79cff', power: 2.6, range: 3 },
    draw: (k, c) => {
      k.tube(0.07, 0.1, 0.07, BRASS, 0, 0, 0, 14)
        .glow()
        .ball(0.115, c, 0, 0.17, 0, undefined, 3)
        .glow(false);
    },
  },
  globe: {
    name: '地球儀',
    group: G.deco,
    w: 0.32,
    h: 0.44,
    d: 0.32,
    color: '#4a86a8',
    small: true,
    draw: (k, c) => {
      k.tube(0.09, 0.1, 0.03, DW, 0, 0, 0, 16)
        .tube(0.014, 0.014, 0.1, BRASS, 0, 0.03, 0, 8)
        .ring(0.155, 0.008, BRASS, 0, 0.27, 0, [0, 0, 0.4])
        .ball(0.14, c, 0, 0.27, 0, undefined, 3);
      for (const [x, y, z] of [
        [0.6, 0.5, 0.62],
        [-0.5, 0.1, 0.86],
        [0.2, -0.6, 0.77],
        [-0.8, 0.5, -0.3],
        [0.7, -0.2, -0.7],
      ] as const)
        k.ball(0.055, '#8fae62', x * 0.108, 0.27 + y * 0.108, z * 0.108, undefined, 1);
    },
  },
  vase: {
    name: '花瓶',
    group: G.deco,
    w: 0.3,
    h: 0.52,
    d: 0.3,
    color: '#e0708c',
    small: true,
    draw: (k, c) => {
      k.tube(0.07, 0.04, 0.1, '#dfe9ee', 0, 0, 0, 14).tube(
        0.04,
        0.07,
        0.1,
        '#dfe9ee',
        0,
        0.1,
        0,
        14,
      );
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4;
        const x = Math.cos(a) * 0.09 * (i ? 1 : 0);
        const z = Math.sin(a) * 0.09 * (i ? 1 : 0);
        k.box(0.007, 0.22, 0.007, LEAF, x * 0.5, 0.18, z * 0.5, [z * 2, 0, -x * 2]).ball(
          0.042,
          tone(c, (i % 3) * 0.2 - 0.1),
          x,
          0.41 + (i % 2) * 0.05,
          z,
          undefined,
          1,
        );
      }
    },
  },
  skull: {
    name: '頭骨',
    group: G.deco,
    w: 0.2,
    h: 0.2,
    d: 0.22,
    color: '#e8dfc8',
    small: true,
    draw: (k, c) => {
      k.ball(0.09, c, 0, 0.12, -0.01, [1, 1, 1.15]).box(0.1, 0.06, 0.08, c, 0, 0.01, 0.045);
      for (const s of [-1, 1]) k.ball(0.024, '#1c1512', s * 0.036, 0.11, 0.08);
      k.cone(0.014, 0.026, '#1c1512', 0, 0.07, 0.09, 3).box(
        0.08,
        0.006,
        0.005,
        '#1c1512',
        0,
        0.035,
        0.086,
      );
    },
  },
  gold: {
    name: '一堆金幣',
    group: G.deco,
    w: 0.7,
    h: 0.3,
    d: 0.6,
    color: '#e8b93c',
    small: true,
    draw: (k, c) => {
      const r = createRandom(21);
      k.cone(0.3, 0.22, tone(c, -0.12), 0, 0, 0, 16);
      for (let i = 0; i < 80; i++) {
        const a = r() * 7;
        const far = Math.sqrt(r()) * 0.33;
        k.tube(
          0.03,
          0.03,
          0.008,
          tone(c, (r() - 0.4) * 0.5),
          Math.cos(a) * far,
          Math.max(0, 0.22 * (1 - far / 0.3)),
          Math.sin(a) * far,
          10,
          [r() - 0.5, 0, r() - 0.5],
        );
      }
      k.ball(0.03, '#d8423e', 0.08, 0.2, 0.06, undefined, 0).ball(
        0.03,
        '#4aa3e0',
        -0.11,
        0.15,
        0.08,
        undefined,
        0,
      );
    },
  },
  phone: {
    name: '古董電話',
    group: G.deco,
    w: 0.24,
    h: 0.18,
    d: 0.2,
    color: '#26221f',
    small: true,
    draw: (k, c) => {
      k.box(0.2, 0.05, 0.17, c)
        .tube(0.06, 0.09, 0.05, c, 0, 0.05, 0, 14)
        .tube(0.045, 0.045, 0.012, BRASS, 0, 0.055, 0.075, 16, [Math.PI / 2 - 0.5, 0, 0]);
      k.tube(0.016, 0.016, 0.2, c, 0, 0.03, -0.01, 8, [0, 0, Math.PI / 2])
        .ball(0.032, c, -0.1, 0.12, -0.01)
        .ball(0.032, c, 0.1, 0.12, -0.01);
    },
  },
  radio: {
    name: '收音機',
    group: G.deco,
    w: 0.36,
    h: 0.3,
    d: 0.16,
    color: W,
    small: true,
    draw: (k, c) => {
      k.box(0.36, 0.22, 0.15, c)
        .tube(0.075, 0.075, 0.152, c, 0, 0.145, 0, 20, [Math.PI / 2, 0, 0])
        .tube(0.075, 0.075, 0.01, '#d8c49a', -0.07, 0.105, 0.078, 20, [Math.PI / 2, 0, 0]);
      k.glow().box(0.1, 0.05, 0.006, LAMP, 0.09, 0.12, 0.078).glow(false);
      for (const x of [0.06, 0.12])
        k.tube(0.016, 0.016, 0.02, BRASS, x, 0.045, 0.08, 10, [Math.PI / 2, 0, 0]);
    },
  },
  cage: {
    name: '鳥籠',
    group: G.deco,
    w: 0.36,
    h: 0.62,
    d: 0.36,
    color: BRASS,
    small: true,
    draw: (k, c) => {
      k.tube(0.17, 0.18, 0.04, c, 0, 0, 0, 18);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        k.tube(0.004, 0.004, 0.34, c, Math.cos(a) * 0.16, 0.04, Math.sin(a) * 0.16, 5).tube(
          0.004,
          0.004,
          0.2,
          c,
          Math.cos(a) * 0.08,
          0.35,
          Math.sin(a) * 0.08,
          5,
          [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9].map((v) => -v) as [number, number, number],
        );
      }
      k.ring(0.16, 0.006, c, 0, 0.38, 0, [Math.PI / 2, 0, 0])
        .ring(0.035, 0.006, c, 0, 0.55)
        .ball(0.04, '#5fb0d8', 0, 0.2, 0, [1, 1.1, 1.4])
        .ball(0.026, '#5fb0d8', 0, 0.25, 0.035);
    },
  },
  bear: {
    name: '玩偶熊',
    group: G.deco,
    w: 0.36,
    h: 0.46,
    d: 0.34,
    color: '#b0794a',
    small: true,
    draw: (k, c) => {
      k.ball(0.13, c, 0, 0.14, 0, [1, 1.05, 0.9])
        .ball(0.115, c, 0, 0.33, 0.01)
        .ball(0.05, tone(c, 0.4), 0, 0.3, 0.1);
      for (const s of [-1, 1])
        k.ball(0.042, c, s * 0.085, 0.43, 0)
          .ball(0.05, c, s * 0.14, 0.18, 0.05, [0.8, 1.3, 0.9])
          .ball(0.058, c, s * 0.09, 0.05, 0.13, [0.9, 0.9, 1.3])
          .ball(0.012, '#1c1512', s * 0.045, 0.35, 0.115);
      k.ball(0.016, '#1c1512', 0, 0.32, 0.147).box(0.1, 0.05, 0.02, '#c23b45', 0, 0.21, 0.12);
    },
  },
  cat: {
    name: '貓',
    group: G.deco,
    w: 0.24,
    h: 0.42,
    d: 0.5,
    color: '#2f2b2e',
    small: true,
    draw: (k, c) => {
      k.ball(0.11, c, 0, 0.12, -0.03, [1, 1.15, 1.25])
        .ball(0.08, c, 0, 0.22, 0.05, [0.95, 1.2, 0.9])
        .ball(0.078, c, 0, 0.34, 0.08);
      for (const s of [-1, 1])
        k.cone(0.03, 0.07, c, s * 0.045, 0.385, 0.07, 4)
          .tube(0.022, 0.024, 0.2, c, s * 0.045, 0, 0.09, 8)
          .ball(0.013, '#e9c54a', s * 0.03, 0.355, 0.15);
      for (let i = 0; i < 6; i++) k.ball(0.022, c, 0.1 + i * 0.008, 0.03, -0.16 + i * 0.05);
    },
  },

  /* ---------- 地毯與植物 ---------- */
  rug: {
    name: '長方形地毯',
    group: G.floor,
    w: 2.4,
    h: 0.02,
    d: 1.6,
    color: '#7f2d2a',
    picture: { w: 2.36, h: 1.56, y: 0.021, z: 0, flat: true },
    draw: (k, c) => {
      const gold = '#c99a4d';
      k.box(2.4, 0.012, 1.6, c)
        .box(2.24, 0.004, 1.44, gold, 0, 0.012)
        .box(2.16, 0.004, 1.36, tone(c, -0.35), 0, 0.0135)
        .box(2, 0.004, 1.2, tone(c, 0.08), 0, 0.0145);
      for (const x of [-0.62, 0, 0.62])
        k.box(0.44, 0.004, 0.44, gold, x, 0.0155, 0, [0, 0.785, 0]).box(
          0.33,
          0.004,
          0.33,
          tone(c, -0.25),
          x,
          0.0165,
          0,
          [0, 0.785, 0],
        );
      for (let i = 0; i < 26; i++)
        for (const s of [-1, 1]) k.box(0.06, 0.006, 0.012, PAPER, s * 1.23, 0, -0.76 + i * 0.061);
    },
  },
  roundRug: {
    name: '圓地毯',
    group: G.floor,
    w: 1.8,
    h: 0.02,
    d: 1.8,
    color: '#4f7a86',
    draw: (k, c) => {
      [0.9, 0.8, 0.74, 0.5, 0.44].forEach((r, i) => {
        const col = [c, PAPER, tone(c, 0.15), PAPER, tone(c, -0.2)][i];
        k.tube(r, r, 0.004, col, 0, 0.002 + i * 0.0035, 0, 40);
      });
    },
  },
  plant: {
    name: '大盆栽',
    group: G.floor,
    w: 0.75,
    h: 1.35,
    d: 0.75,
    color: LEAF,
    draw: (k, c) => {
      k.tube(0.2, 0.14, 0.32, '#b8694a', 0, 0, 0, 16)
        .tube(0.22, 0.22, 0.05, '#c67a58', 0, 0.29, 0, 16)
        .tube(0.18, 0.18, 0.01, '#3d2b20', 0, 0.335, 0, 16);
      for (let i = 0; i < 13; i++) {
        const a = i * 2.4;
        const lean = 0.25 + (i / 13) * 0.75;
        const h = 0.95 - lean * 0.35;
        k.at(0, 0.32, 0, [0, a, 0])
          .box(0.012, h, 0.012, tone(c, -0.25), 0, 0, 0.1 * lean, [lean * 0.6, 0, 0])
          .ball(
            0.5,
            tone(c, (i % 3) * 0.1 - 0.1),
            0,
            h * 0.86,
            0.12 + lean * 0.27,
            [0.2, 0.05, 0.36],
            1,
          );
      }
      k.at();
    },
  },
  smallPlant: {
    name: '小盆栽',
    group: G.floor,
    w: 0.3,
    h: 0.4,
    d: 0.3,
    color: LEAF,
    small: true,
    draw: (k, c) => {
      k.tube(0.09, 0.065, 0.13, WHITE, 0, 0, 0, 14);
      bush(k, c, 0.16, 0.12, 5);
    },
  },
  cactus: {
    name: '仙人掌',
    group: G.floor,
    w: 0.4,
    h: 0.95,
    d: 0.3,
    color: '#5c9a5a',
    draw: (k, c) => {
      k.tube(0.15, 0.11, 0.22, '#c98a5a', 0, 0, 0, 14)
        .tube(0.1, 0.1, 0.55, c, 0, 0.2, 0, 10)
        .ball(0.1, c, 0, 0.75, 0);
      for (const s of [-1, 1])
        k.tube(0.045, 0.045, 0.14, c, s * 0.15, 0.39 + s * 0.06, 0, 8, [0, 0, Math.PI / 2])
          .tube(0.045, 0.045, 0.18, c, s * 0.2, 0.46 + s * 0.06, 0, 8)
          .ball(0.045, c, s * 0.2, 0.64 + s * 0.06, 0)
          .ball(0.045, c, s * 0.2, 0.46 + s * 0.06, 0);
      k.ball(0.04, '#f08aa8', 0, 0.86, 0, undefined, 1);
    },
  },
  tree: {
    name: '室內樹',
    group: G.floor,
    w: 1.4,
    h: 2.4,
    d: 1.4,
    color: '#58914c',
    draw: (k, c) => {
      k.box(0.6, 0.4, 0.6, LW)
        .box(0.54, 0.01, 0.54, '#3d2b20', 0, 0.4)
        .tube(0.05, 0.08, 1.2, DW, 0, 0.4, 0, 9);
      k.at(0, 1.65, 0);
      bush(k, c, 0, 0.5, 9);
      k.at();
    },
  },
  cherry: {
    name: '櫻花樹',
    group: G.floor,
    w: 1.8,
    h: 2.6,
    d: 1.8,
    color: '#f3b6c8',
    draw: (k, c) => {
      k.tube(0.07, 0.13, 1.4, '#5a3f38', 0, 0, 0, 9, [0, 0, 0.06])
        .tube(0.03, 0.06, 0.8, '#5a3f38', 0.25, 1, 0, 8, [0, 0, -0.8])
        .tube(0.03, 0.06, 0.7, '#5a3f38', -0.28, 1.1, 0.1, 8, [0.2, 0, 0.8]);
      k.at(0.05, 1.6, 0);
      bush(k, c, 0, 0.62, 33);
      k.at();
      const r = createRandom(3);
      for (let i = 0; i < 24; i++)
        k.box(0.05, 0.004, 0.04, tone(c, r() * 0.3), (r() - 0.5) * 1.7, 0.003, (r() - 0.5) * 1.7, [
          0,
          r() * 6,
          0,
        ]);
    },
  },
  zabuton: {
    name: '坐墊',
    group: G.floor,
    w: 0.6,
    h: 0.1,
    d: 0.6,
    color: '#a44a4a',
    draw: (k, c) => {
      k.ball(0.5, c, 0, 0.05, 0, [0.62, 0.1, 0.62], 2)
        .box(0.5, 0.05, 0.5, c, 0, 0.02)
        .ball(0.02, PAPER, 0, 0.1, 0);
    },
  },
  pond: {
    name: '水池',
    group: G.floor,
    w: 2,
    h: 0.3,
    d: 1.5,
    color: '#4fa3b8',
    draw: (k, c) => {
      const r = createRandom(19);
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        k.ball(
          0.15,
          tone(STONE, (r() - 0.5) * 0.4),
          Math.cos(a) * 0.92,
          0.07,
          Math.sin(a) * 0.68,
          [1, 0.75 + r() * 0.4, 1],
          1,
        );
      }
      k.at(0, 0, 0).glow().ball(0.9, c, 0, 0.07, 0, [1, 0.02, 0.74], 3).glow(false);
      for (const [x, z] of [
        [-0.3, 0.2],
        [0.4, -0.15],
        [0.2, 0.32],
      ] as const)
        k.tube(0.1, 0.1, 0.008, '#5f9a4a', x, 0.09, z, 12).ball(
          0.035,
          '#f6c3d4',
          x,
          0.12,
          z,
          undefined,
          1,
        );
    },
  },

  /* ---------- 地城與奇幻 ---------- */
  pillar: {
    name: '石柱',
    group: G.myth,
    w: 0.7,
    h: 2.8,
    d: 0.7,
    color: STONE,
    draw: (k, c) => {
      k.box(0.7, 0.18, 0.7, tone(c, -0.15))
        .tube(0.27, 0.3, 0.1, c, 0, 0.18, 0, 14)
        .tube(0.22, 0.25, 2.2, tone(c, 0.05), 0, 0.28, 0, 12)
        .tube(0.3, 0.24, 0.12, c, 0, 2.48, 0, 14)
        .box(0.7, 0.2, 0.7, tone(c, -0.1), 0, 2.6);
    },
  },
  brokenPillar: {
    name: '斷掉的石柱',
    group: G.myth,
    w: 1.4,
    h: 1.1,
    d: 0.8,
    color: STONE,
    draw: (k, c) => {
      k.at(-0.3)
        .box(0.7, 0.18, 0.7, tone(c, -0.15))
        .tube(0.27, 0.3, 0.1, c, 0, 0.18, 0, 14)
        .tube(0.23, 0.25, 0.6, tone(c, 0.05), 0, 0.28, 0, 12)
        .tube(0.12, 0.23, 0.18, tone(c, 0.05), 0.04, 0.88, 0, 7);
      k.at(0.45, 0.2, 0.1, [0, 0.5, Math.PI / 2]).tube(0.2, 0.22, 0.6, c, 0, -0.3, 0, 12);
      k.at();
      for (const [x, z, s] of [
        [0.1, 0.35, 0.1],
        [0.6, -0.3, 0.13],
        [-0.1, -0.4, 0.08],
      ] as const)
        k.ball(s, tone(c, -0.1), x, s * 0.6, z, undefined, 0);
    },
  },
  altar: {
    name: '祭壇',
    group: G.myth,
    w: 1.6,
    h: 1.05,
    d: 0.8,
    color: STONE,
    top: 1.01,
    draw: (k, c) => {
      k.box(1.6, 0.14, 0.8, tone(c, -0.2))
        .box(1.3, 0.72, 0.56, c, 0, 0.14)
        .box(1.55, 0.14, 0.75, tone(c, 0.08), 0, 0.86)
        .box(0.5, 0.012, 0.76, '#7a2734', 0, 1)
        .box(0.5, 0.42, 0.012, '#7a2734', 0, 0.58, 0.382);
      k.ring(0.12, 0.018, BRASS, 0, 0.42, 0.29);
    },
  },
  sarcophagus: {
    name: '石棺',
    group: G.myth,
    w: 1.2,
    h: 1.05,
    d: 2.3,
    color: '#a5a297',
    top: 0.9,
    draw: (k, c) => {
      k.box(1.2, 0.14, 2.3, tone(c, -0.25))
        .box(0.98, 0.62, 2.05, c, 0, 0.14)
        .box(1.14, 0.14, 2.2, tone(c, 0.08), 0, 0.76)
        .ball(0.13, tone(c, 0.12), 0, 0.95, -0.72)
        .box(0.42, 0.13, 1.2, tone(c, 0.12), 0, 0.88, 0.05)
        .box(0.06, 0.03, 0.8, BRASS, 0, 1, 0)
        .box(0.24, 0.03, 0.05, BRASS, 0, 1, -0.28);
    },
  },
  statue: {
    name: '天使像',
    group: G.myth,
    w: 1.1,
    h: 2.1,
    d: 0.6,
    color: '#c4c2ba',
    draw: (k, c) => {
      k.box(0.6, 0.5, 0.6, tone(c, -0.2))
        .box(0.7, 0.07, 0.7, tone(c, -0.1), 0, 0.5)
        .cone(0.26, 1, c, 0, 0.57, 0, 10)
        .tube(0.13, 0.17, 0.42, c, 0, 1.18, 0, 10)
        .ball(0.12, c, 0, 1.76, 0)
        .ball(0.13, tone(c, -0.08), 0, 1.79, -0.03);
      for (const s of [-1, 1]) {
        k.tube(0.035, 0.045, 0.4, c, s * 0.13, 1.18, 0.1, 8, [-0.8, 0, s * 0.35]);
        for (let i = 0; i < 5; i++)
          k.ball(
            0.5,
            tone(c, 0.06),
            s * (0.24 + i * 0.055),
            1.5 - i * 0.05,
            -0.12,
            [0.1, 0.75 - i * 0.12, 0.05],
            1,
          );
      }
      k.ball(0.055, c, 0, 1.48, 0.2);
    },
  },
  portal: {
    name: '傳送門',
    group: G.myth,
    w: 1.7,
    h: 2.2,
    d: 0.5,
    color: '#9a7bff',
    glow: { at: [0, 1.1, 0.5], color: '#9a7bff', power: 10, range: 6 },
    draw: (k, c) => {
      k.box(1.7, 0.16, 0.6, DSTONE);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        k.box(
          0.36,
          0.2,
          0.3,
          i % 2 ? STONE : DSTONE,
          Math.cos(a) * 0.86,
          1.1 + Math.sin(a) * 0.94 - 0.1,
          0,
          [0, 0, a + Math.PI / 2],
        );
      }
      k.glow()
        .ball(0.76, c, 0, 1.1, 0, [1, 1.12, 0.05], 3)
        .ball(0.5, tone(c, 0.5), 0, 1.1, 0.02, [1, 1.12, 0.06], 3)
        .glow(false);
    },
  },
  circle: {
    name: '魔法陣',
    group: G.myth,
    w: 2.2,
    h: 0.02,
    d: 2.2,
    color: '#ff5c7a',
    glow: { at: [0, 0.4, 0], color: '#ff5c7a', power: 5, range: 4.5 },
    draw: (k, c) => {
      const flat = [Math.PI / 2, 0, 0] as const;
      k.glow()
        .ring(1.06, 0.012, c, 0, 0.012, 0, flat)
        .ring(0.9, 0.008, c, 0, 0.012, 0, flat)
        .ring(0.36, 0.008, c, 0, 0.012, 0, flat);
      for (let t = 0; t < 2; t++)
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2 + t * Math.PI;
          k.at(0, 0, 0, [0, a, 0]).box(1.54, 0.01, 0.016, c, 0, 0.006, 0.445);
        }
      for (let i = 0; i < 24; i++)
        k.at(0, 0, 0, [0, (i / 24) * Math.PI * 2, 0]).box(
          0.025,
          0.01,
          i % 3 ? 0.05 : 0.1,
          c,
          0,
          0.006,
          0.98,
        );
      k.at().glow(false);
    },
  },
  cauldron: {
    name: '大鍋',
    group: G.myth,
    w: 0.85,
    h: 0.8,
    d: 0.85,
    color: '#7ee060',
    glow: { at: [0, 0.95, 0], color: '#8df06a', power: 5, range: 4 },
    draw: (k, c) => {
      for (let i = 0; i < 3; i++)
        k.tube(0.05, 0.03, 0.2, IRON, Math.cos(i * 2.1) * 0.24, 0, Math.sin(i * 2.1) * 0.24, 8);
      k.ball(0.4, '#2c2e33', 0, 0.42, 0, [1, 0.82, 1], 3)
        .tube(0.34, 0.36, 0.09, '#2c2e33', 0, 0.68, 0, 22)
        .ring(0.35, 0.03, '#44474e', 0, 0.77, 0, [Math.PI / 2, 0, 0]);
      k.glow().tube(0.32, 0.32, 0.012, c, 0, 0.765, 0, 22);
      for (const [x, z, s] of [
        [0.1, 0.08, 0.06],
        [-0.13, 0.03, 0.05],
        [0.02, -0.15, 0.045],
        [-0.05, 0.17, 0.035],
      ] as const)
        k.ball(s, tone(c, 0.3), x, 0.785, z);
      k.glow(false);
    },
  },
  crystals: {
    name: '水晶簇',
    group: G.myth,
    w: 0.9,
    h: 1.1,
    d: 0.8,
    color: '#63d2e8',
    glow: { at: [0, 0.8, 0], color: '#6fdcf0', power: 6, range: 4.6 },
    draw: (k, c) => {
      k.ball(0.35, DSTONE, 0, 0.02, 0, [1.2, 0.35, 1.1], 1).glow();
      for (const [x, z, h, t] of [
        [0, 0, 0.95, 0.05],
        [0.2, 0.08, 0.6, 0.4],
        [-0.2, 0.05, 0.68, -0.35],
        [0.05, 0.22, 0.42, 0.1],
        [-0.06, -0.2, 0.5, -0.1],
        [0.3, -0.1, 0.34, 0.7],
      ] as const) {
        k.at(x, 0.03, z, [z * 1.4, 0, -t])
          .tube(
            0.09 * (0.5 + h * 0.6),
            0.07 * (0.5 + h * 0.6),
            h * 0.8,
            tone(c, h * 0.3 - 0.1),
            0,
            0,
            0,
            6,
          )
          .cone(0.09 * (0.5 + h * 0.6), h * 0.26, tone(c, 0.35), 0, h * 0.8, 0, 6);
      }
      k.at().glow(false);
    },
  },
  armor: {
    name: '盔甲',
    group: G.myth,
    w: 0.75,
    h: 1.95,
    d: 0.5,
    color: '#9aa3ad',
    draw: (k, c) => {
      const d = tone(c, -0.3);
      k.tube(0.3, 0.32, 0.12, DW, 0, 0, 0, 16);
      for (const s of [-1, 1])
        k.box(0.12, 0.08, 0.24, d, s * 0.11, 0.12, 0.05)
          .tube(0.07, 0.06, 0.38, c, s * 0.11, 0.18, 0, 10)
          .tube(0.09, 0.07, 0.36, c, s * 0.11, 0.55, 0, 10)
          .ball(0.075, d, s * 0.11, 0.56, 0.02)
          .ball(0.12, c, s * 0.27, 1.42, 0, [1, 0.85, 1])
          .tube(0.05, 0.055, 0.5, d, s * 0.3, 0.9, 0.03, 10, [-0.15, 0, s * 0.06]);
      k.tube(0.15, 0.22, 0.16, d, 0, 0.88, 0, 12)
        .tube(0.21, 0.15, 0.4, c, 0, 1.03, 0, 12)
        .tube(0.09, 0.1, 0.06, d, 0, 1.44, 0, 12)
        .ball(0.125, c, 0, 1.62, 0, [1, 1.2, 1.05])
        .box(0.17, 0.025, 0.06, '#15171a', 0, 1.62, 0.1)
        .box(0.02, 0.24, 0.2, '#a8303a', 0, 1.72, -0.03);
      k.at(0.34, 0, 0.18)
        .tube(0.016, 0.016, 1.7, DW, 0, 0.1, 0, 8)
        .cone(0.05, 0.22, STEEL, 0, 1.78, 0, 4)
        .at();
    },
  },
  cell: {
    name: '牢籠',
    group: G.myth,
    w: 1.5,
    h: 2,
    d: 1.5,
    color: IRON,
    draw: (k, c) => {
      k.box(1.5, 0.08, 1.5, tone(c, -0.2)).box(1.5, 0.08, 1.5, c, 0, 1.92);
      for (let i = 0; i <= 8; i++)
        for (const s of [-1, 1]) {
          k.tube(0.018, 0.018, 1.86, c, -0.72 + i * 0.18, 0.07, s * 0.72, 7);
          if (i && i < 8) k.tube(0.018, 0.018, 1.86, c, s * 0.72, 0.07, -0.72 + i * 0.18, 7);
        }
      for (const s of [-1, 1])
        k.box(1.46, 0.05, 0.03, c, 0, 1, s * 0.72).box(0.03, 0.05, 1.46, c, s * 0.72, 1);
      k.box(0.14, 0.18, 0.07, BRASS, 0.1, 0.94, 0.75);
    },
  },
  bones: {
    name: '骨頭堆',
    group: G.myth,
    w: 0.9,
    h: 0.25,
    d: 0.7,
    color: '#e3d9c0',
    draw: (k, c) => {
      const r = createRandom(61);
      for (let i = 0; i < 12; i++) {
        k.at((r() - 0.5) * 0.6, 0.03 + r() * 0.08, (r() - 0.5) * 0.42, [0, r() * 6, Math.PI / 2]);
        k.tube(0.014, 0.014, 0.28, c, 0, -0.14, 0, 7);
        for (const s of [-1, 1])
          k.ball(0.022, c, 0.014, s * 0.14, 0, undefined, 1).ball(
            0.022,
            c,
            -0.014,
            s * 0.14,
            0,
            undefined,
            1,
          );
      }
      k.at(0.12, 0.06, 0.1, [0, 0.4, 0.2])
        .ball(0.09, c, 0, 0.08, 0, [1, 1, 1.15])
        .box(0.1, 0.05, 0.07, c, 0, -0.02, 0.05);
      for (const s of [-1, 1]) k.ball(0.024, '#1c1512', s * 0.036, 0.07, 0.085);
      k.at();
    },
  },
  web: {
    name: '蜘蛛網',
    group: G.myth,
    w: 1,
    h: 1,
    d: 0.04,
    color: '#dfe3e6',
    wall: 1.6,
    draw: (k, c) => {
      const at = (a: number, r: number) =>
        [-0.48 + Math.cos(a) * r, 0.98 - Math.sin(a) * r] as const;
      for (let i = 0; i <= 5; i++) {
        const a = (i / 5) * (Math.PI / 2);
        const [x, y] = at(a, 0.5);
        k.box(1, 0.006, 0.004, c, x, y, 0.02, [0, 0, -a]);
        if (i < 5)
          for (let j = 1; j < 6; j++) {
            const [x0, y0] = at(a, j * 0.17);
            const [x1, y1] = at(a + Math.PI / 10, j * 0.17);
            k.box(
              Math.hypot(x1 - x0, y1 - y0),
              0.005,
              0.004,
              c,
              (x0 + x1) / 2,
              (y0 + y1) / 2,
              0.02,
              [0, 0, Math.atan2(y1 - y0, x1 - x0)],
            );
          }
      }
      k.ball(0.03, '#1c1512', -0.05, 0.62, 0.035).ball(0.018, '#1c1512', -0.02, 0.59, 0.04);
    },
  },
  throne: {
    name: '王座',
    group: G.myth,
    w: 1.1,
    h: 1.95,
    d: 1,
    color: '#8a2a34',
    top: 0.6,
    draw: (k, c) => {
      k.box(1.3, 0.14, 1.2, DSTONE)
        .box(0.9, 0.36, 0.75, BRASS, 0, 0.14, -0.05)
        .box(0.7, 0.1, 0.62, c, 0, 0.5)
        .box(0.9, 1.3, 0.14, BRASS, 0, 0.5, -0.38)
        .box(0.68, 1.02, 0.06, c, 0, 0.62, -0.29);
      for (const s of [-1, 1])
        k.box(0.13, 0.32, 0.72, tone(BRASS, -0.12), s * 0.42, 0.5, -0.02)
          .ball(0.085, BRASS, s * 0.42, 0.84, 0.32)
          .cone(0.08, 0.26, BRASS, s * 0.38, 1.8, -0.38, 8);
      k.cone(0.16, 0.34, BRASS, 0, 1.78, -0.38, 4).ball(0.05, '#5ad0ff', 0, 1.7, -0.29);
    },
  },

  /* ---------- 現代與機械 ---------- */
  computer: {
    name: '電腦',
    group: G.modern,
    w: 0.7,
    h: 0.46,
    d: 0.4,
    color: '#2a2d33',
    small: true,
    draw: (k, c) => {
      k.box(0.58, 0.34, 0.03, c, 0, 0.12, -0.12)
        .box(0.04, 0.14, 0.03, c, 0, 0, -0.14)
        .box(0.22, 0.012, 0.16, c, 0, 0, -0.12);
      screen(k, 0.54, 0.29, 0, 0.145, -0.1);
      k.box(0.42, 0.018, 0.14, tone(c, 0.25), -0.04, 0, 0.1)
        .box(0.38, 0.004, 0.1, '#e8eaec', -0.04, 0.018, 0.1)
        .ball(0.03, tone(c, 0.3), 0.26, 0.012, 0.1, [0.8, 0.5, 1.2]);
    },
  },
  tv: {
    name: '電視',
    group: G.modern,
    w: 1.3,
    h: 1.2,
    d: 0.42,
    color: '#25272b',
    glow: { at: [0, 0.8, 0.5], color: '#8ec8ff', power: 4, range: 4 },
    top: 0.38,
    draw: (k, c) => {
      k.box(1.3, 0.38, 0.42, LW)
        .box(0.6, 0.28, 0.02, tone(LW, 0.12), -0.32, 0.05, 0.21)
        .box(0.6, 0.28, 0.02, tone(LW, 0.12), 0.32, 0.05, 0.21)
        .box(1.16, 0.68, 0.05, c, 0, 0.46)
        .box(0.4, 0.09, 0.18, c, 0, 0.38);
      screen(k, 1.1, 0.62, 0, 0.49, 0.028, '#79b8f0');
    },
  },
  crt: {
    name: '老電視',
    group: G.modern,
    w: 0.56,
    h: 0.66,
    d: 0.46,
    color: '#8a5f3c',
    small: true,
    draw: (k, c) => {
      k.box(0.56, 0.44, 0.38, c, 0, 0.04)
        .box(0.4, 0.34, 0.12, tone(c, -0.35), 0, 0.09, -0.2)
        .box(0.4, 0.34, 0.01, '#1c1c1c', -0.05, 0.09, 0.19);
      screen(k, 0.35, 0.28, -0.05, 0.12, 0.196, '#a7d8c0');
      for (const y of [0.32, 0.22])
        k.tube(0.025, 0.025, 0.02, STEEL, 0.215, y, 0.19, 10, [Math.PI / 2, 0, 0]);
      for (const s of [-1, 1])
        k.tube(0.004, 0.004, 0.26, STEEL, s * 0.07, 0.47, 0, 5, [0, 0, -s * 0.5]);
    },
  },
  vending: {
    name: '自動販賣機',
    group: G.modern,
    w: 1,
    h: 1.83,
    d: 0.7,
    color: '#c23a3a',
    glow: { at: [0, 1.3, 0.7], color: '#e4f2ff', power: 7, range: 4.5 },
    draw: (k, c) => {
      k.box(1, 1.8, 0.66, c, 0, 0.03)
        .glow()
        .box(0.84, 0.8, 0.02, '#f2f8ff', 0, 0.88, 0.335)
        .glow(false);
      const hues = ['#e05a4a', '#4a8ae0', '#5ab06a', '#e8b84a', '#8a5ac0', '#3a3a3a'];
      for (let y = 0; y < 3; y++)
        for (let x = 0; x < 7; x++)
          k.tube(
            0.036,
            0.036,
            0.16,
            hues[(x * 3 + y * 2) % 6],
            -0.36 + x * 0.12,
            0.93 + y * 0.26,
            0.36,
            10,
          );
      k.box(0.6, 0.2, 0.03, '#1f2226', -0.1, 0.2, 0.33)
        .box(0.14, 0.3, 0.03, '#d8dde2', 0.36, 0.42, 0.33)
        .box(0.88, 0.03, 0.03, STEEL, 0, 0.78, 0.335);
    },
  },
  officeChair: {
    name: '辦公椅',
    group: G.modern,
    w: 0.62,
    h: 1,
    d: 0.62,
    color: '#33383f',
    draw: (k, c) => {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        k.at(0, 0, 0, [0, a, 0])
          .box(0.045, 0.035, 0.28, '#1f2226', 0, 0.07, 0.14)
          .ball(0.035, '#1f2226', 0, 0.035, 0.27)
          .at();
      }
      k.tube(0.025, 0.03, 0.34, STEEL, 0, 0.08, 0, 10)
        .box(0.5, 0.09, 0.48, c, 0, 0.42)
        .box(0.46, 0.5, 0.07, c, 0, 0.55, -0.24, [-0.12, 0, 0]);
      for (const s of [-1, 1])
        k.box(0.05, 0.03, 0.26, '#1f2226', s * 0.28, 0.66, 0).box(
          0.03,
          0.2,
          0.03,
          '#1f2226',
          s * 0.28,
          0.46,
          -0.05,
        );
    },
  },
  cabinet: {
    name: '檔案櫃',
    group: G.modern,
    w: 0.5,
    h: 1.32,
    d: 0.62,
    color: '#8b959c',
    top: 1.32,
    draw: (k, c) => {
      k.box(0.5, 1.32, 0.6, tone(c, -0.12));
      for (let i = 0; i < 4; i++)
        k.box(0.46, 0.3, 0.02, c, 0, 0.03 + i * 0.32, 0.305)
          .box(0.16, 0.025, 0.03, STEEL, 0, 0.16 + i * 0.32, 0.325)
          .box(0.12, 0.05, 0.006, PAPER, 0, 0.22 + i * 0.32, 0.317);
    },
  },
  server: {
    name: '伺服器',
    group: G.modern,
    w: 0.65,
    h: 2,
    d: 0.8,
    color: '#23272d',
    draw: (k, c) => {
      k.box(0.65, 2, 0.78, c);
      for (let i = 0; i < 11; i++)
        k.box(0.56, 0.13, 0.02, tone(c, 0.18), 0, 0.12 + i * 0.165, 0.395);
      k.glow();
      const r = createRandom(2);
      for (let i = 0; i < 11; i++)
        for (let j = 0; j < 6; j++)
          if (r() < 0.7)
            k.box(
              0.02,
              0.02,
              0.006,
              ['#5af0b0', '#5ab8ff', '#ffb84a'][Math.floor(r() * 3)],
              -0.24 + j * 0.05,
              0.175 + i * 0.165,
              0.407,
            );
      k.glow(false);
    },
  },
  console: {
    name: '控制台',
    group: G.modern,
    w: 1.8,
    h: 1.25,
    d: 0.85,
    color: '#5b6672',
    glow: { at: [0, 1, 0.7], color: '#6fd8ff', power: 5, range: 4 },
    draw: (k, c) => {
      k.box(1.8, 0.7, 0.6, tone(c, -0.25), 0, 0, -0.1)
        .box(1.8, 0.07, 0.62, c, 0, 0.7, 0.05, [0.28, 0, 0])
        .box(1.8, 0.52, 0.09, c, 0, 0.76, -0.34, [-0.2, 0, 0]);
      for (const [x, col] of [
        [-0.58, '#6fe0c0'],
        [0, '#6fc4ff'],
        [0.58, '#ffb95a'],
      ] as const)
        k.glow().box(0.5, 0.36, 0.02, col, x, 0.84, -0.275, [-0.2, 0, 0]).glow(false);
      const r = createRandom(6);
      k.at(0, 0.74, 0.05, [0.28, 0, 0]).glow();
      for (let i = 0; i < 26; i++)
        k.box(
          0.045,
          0.02,
          0.045,
          ['#ff6a5a', '#ffd25a', '#8af0c0', '#e8f0f5'][Math.floor(r() * 4)],
          -0.8 + (i % 13) * 0.133,
          0.03,
          i < 13 ? 0 : 0.14,
        );
      k.at().glow(false);
    },
  },
  capsule: {
    name: '培養槽',
    group: G.modern,
    w: 0.95,
    h: 2.2,
    d: 0.95,
    color: '#6ff0c0',
    glow: { at: [0, 1.2, 0.6], color: '#7af2c8', power: 7, range: 4.6 },
    draw: (k, c) => {
      k.tube(0.44, 0.47, 0.36, '#5b6672', 0, 0, 0, 22)
        .tube(0.47, 0.44, 0.3, '#5b6672', 0, 1.9, 0, 22)
        .ring(0.44, 0.03, STEEL, 0, 0.38, 0, [Math.PI / 2, 0, 0])
        .ring(0.44, 0.03, STEEL, 0, 1.88, 0, [Math.PI / 2, 0, 0]);
      k.glow().tube(0.39, 0.39, 1.52, c, 0, 0.37, 0, 26);
      for (const [x, y, z] of [
        [0.2, 0.7, 0.35],
        [-0.15, 1, 0.37],
        [0.1, 1.4, 0.38],
        [-0.24, 1.6, 0.31],
      ] as const)
        k.ball(0.035, tone(c, 0.6), x, y, z);
      k.glow(false);
      for (let i = 0; i < 4; i++)
        k.at(0, 0, 0, [0, i * 1.571 + 0.785, 0]).box(0.05, 1.54, 0.05, '#5b6672', 0, 0.36, 0.41);
      k.at();
    },
  },
  machine: {
    name: '機台',
    group: G.modern,
    w: 1.3,
    h: 1.6,
    d: 0.9,
    color: '#7a8a6a',
    top: 0.96,
    draw: (k, c) => {
      k.box(1.3, 0.9, 0.85, c, 0, 0.06)
        .box(1.2, 0.06, 0.75, '#2a2a2a')
        .box(0.6, 0.5, 0.6, tone(c, -0.15), -0.28, 0.96)
        .tube(0.14, 0.14, 0.7, STEEL, 0.36, 0.96, -0.1, 16)
        .tube(0.17, 0.17, 0.05, tone(STEEL, -0.2), 0.36, 1.3, -0.1, 16);
      for (const [x, r] of [
        [-0.3, 0.2],
        [0.02, 0.13],
      ] as const) {
        k.tube(r, r, 0.05, '#c08a3a', x, 0.5 - 0.025, 0.45, 18, [Math.PI / 2, 0, 0]);
        for (let i = 0; i < 8; i++)
          k.at(x, 0.5, 0.45, [0, 0, (i / 8) * Math.PI * 2])
            .box(0.05, 0.05, 0.05, '#c08a3a', 0, r - 0.01)
            .at();
      }
      k.glow()
        .ball(0.04, '#ff5a4a', 0.4, 0.75, 0.44)
        .ball(0.04, '#6ff08a', 0.52, 0.75, 0.44)
        .glow(false)
        .box(0.3, 0.2, 0.02, '#1f2226', 0.46, 0.4, 0.43);
    },
  },
  arcade: {
    name: '大型電玩',
    group: G.modern,
    w: 0.7,
    h: 1.7,
    d: 0.8,
    color: '#5a3fa0',
    glow: { at: [0, 1.2, 0.6], color: '#ff8ad8', power: 4, range: 3.6 },
    draw: (k, c) => {
      k.box(0.7, 0.85, 0.7, c)
        .box(0.7, 0.08, 0.36, tone(c, -0.25), 0, 0.85, 0.2, [0.18, 0, 0])
        .box(0.7, 0.85, 0.4, c, 0, 0.85, -0.15)
        .box(0.6, 0.46, 0.02, '#15121c', 0, 0.98, 0.06, [-0.18, 0, 0]);
      k.glow()
        .box(0.52, 0.38, 0.02, '#8a6aff', 0, 1.02, 0.075, [-0.18, 0, 0])
        .box(0.62, 0.15, 0.02, '#ff8ad8', 0, 1.51, 0.06)
        .ball(0.022, '#ffd25a', 0.1, 0.95, 0.25)
        .ball(0.022, '#5af0b0', 0.18, 0.95, 0.24)
        .glow(false);
      k.tube(0.01, 0.01, 0.09, STEEL, -0.16, 0.93, 0.24, 6).ball(
        0.028,
        '#e04a4a',
        -0.16,
        1.03,
        0.24,
      );
    },
  },
  bike: {
    name: '腳踏車',
    group: G.modern,
    w: 1.65,
    h: 1.05,
    d: 0.45,
    color: '#3a8ac0',
    draw: (k, c) => {
      for (const x of [-0.52, 0.52]) {
        k.ring(0.31, 0.022, '#22252a', x, 0.33, 0);
        for (let i = 0; i < 4; i++)
          k.box(0.6, 0.006, 0.006, STEEL, x, 0.33, 0, [0, 0, (i / 4) * Math.PI]);
      }
      const bar = (x0: number, y0: number, x1: number, y1: number, r = 0.018, col = c) =>
        k.tube(
          r,
          r,
          Math.hypot(x1 - x0, y1 - y0),
          col,
          (x0 + x1) / 2,
          (y0 + y1) / 2 - Math.hypot(x1 - x0, y1 - y0) / 2,
          0,
          8,
          [0, 0, Math.atan2(-(x1 - x0), y1 - y0)],
        );
      bar(-0.52, 0.33, -0.05, 0.3);
      bar(-0.52, 0.33, -0.2, 0.76);
      bar(-0.05, 0.3, -0.22, 0.84);
      bar(-0.05, 0.3, 0.38, 0.76);
      bar(-0.2, 0.74, 0.37, 0.8);
      bar(0.52, 0.33, 0.35, 0.98, 0.016, STEEL);
      k.box(0.24, 0.05, 0.13, '#22252a', -0.24, 0.84).box(0.03, 0.03, 0.46, STEEL, 0.33, 0.97);
      k.box(0.24, 0.2, 0.3, LW, 0.56, 0.72).tube(0.07, 0.07, 0.02, STEEL, -0.05, 0.29, 0.03, 12, [
        Math.PI / 2,
        0,
        0,
      ]);
    },
  },

  /* ---------- 人與立牌 ---------- */
  standee: {
    name: '立牌（自己的圖）',
    group: G.folk,
    w: 0.7,
    h: 1.6,
    d: 0.3,
    color: '#dfe6ea',
    small: true,
    picture: { w: 1.5, h: 1.55, y: 0.05, z: 0 },
    draw: (k, c) => {
      k.tube(0.26, 0.28, 0.04, c, 0, 0, 0, 26);
    },
  },
  person: {
    name: '小人',
    group: G.folk,
    w: 0.5,
    h: 1.55,
    d: 0.4,
    color: '#4a78b0',
    draw: (k, c) => {
      const skin = '#f2cfb0';
      const hair = '#4a3226';
      for (const s of [-1, 1])
        k.box(0.12, 0.07, 0.2, DW, s * 0.08, 0, 0.03)
          .tube(0.06, 0.06, 0.5, '#3d3f4a', s * 0.08, 0.05, 0, 10)
          .tube(0.04, 0.05, 0.42, c, s * 0.2, 0.62, 0, 10, [0, 0, s * 0.18])
          .ball(0.045, skin, s * 0.235, 0.62, 0);
      k.tube(0.14, 0.17, 0.52, c, 0, 0.5, 0, 14)
        .ball(0.14, c, 0, 1.02, 0, [1, 0.55, 0.9])
        .tube(0.045, 0.05, 0.08, skin, 0, 1.06, 0, 10)
        .ball(0.17, skin, 0, 1.29, 0);
      k.ball(0.185, hair, 0, 1.34, -0.035, [1, 0.95, 0.95]).ball(
        0.09,
        hair,
        0.05,
        1.45,
        0.09,
        [1.4, 0.5, 0.7],
      );
      for (const s of [-1, 1]) k.ball(0.018, '#241a14', s * 0.055, 1.28, 0.165);
    },
  },
  cloaked: {
    name: '斗篷人',
    group: G.folk,
    w: 0.6,
    h: 1.65,
    d: 0.5,
    color: '#4a3b5c',
    draw: (k, c) => {
      k.cone(0.34, 1.3, c, 0, 0, 0, 14)
        .ball(0.2, c, 0, 1.13, 0, [1, 0.6, 0.9])
        .ball(0.19, c, 0, 1.36, -0.01, [1, 1.15, 1])
        .cone(0.12, 0.2, c, 0, 1.5, -0.05, 10)
        .ball(0.13, '#120d18', 0, 1.33, 0.08, [0.95, 1.05, 0.9]);
      k.glow();
      for (const s of [-1, 1]) k.ball(0.018, '#ffd86a', s * 0.045, 1.35, 0.195);
      k.glow(false)
        .at(0.33, 0, 0.12)
        .tube(0.018, 0.02, 1.5, DW, 0, 0, 0, 8)
        .glow()
        .ball(0.06, '#7fd8ff', 0, 1.55, 0)
        .glow(false)
        .at();
    },
  },
  skeleton: {
    name: '骷髏人',
    group: G.folk,
    w: 0.6,
    h: 1.6,
    d: 0.35,
    color: '#e8dfc8',
    draw: (k, c) => {
      for (const s of [-1, 1])
        k.box(0.08, 0.03, 0.18, c, s * 0.09, 0, 0.04)
          .tube(0.02, 0.025, 0.36, c, s * 0.09, 0.03, 0, 8)
          .ball(0.032, c, s * 0.09, 0.4, 0)
          .tube(0.025, 0.022, 0.36, c, s * 0.08, 0.41, 0, 8)
          .tube(0.018, 0.02, 0.28, c, s * 0.24, 0.86, 0, 8, [0, 0, s * 0.22])
          .tube(0.016, 0.018, 0.26, c, s * 0.27, 0.6, 0.05, 8, [-0.3, 0, 0])
          .ball(0.03, c, s * 0.19, 1.13, 0);
      k.box(0.22, 0.09, 0.1, c, 0, 0.75).tube(0.022, 0.022, 0.4, c, 0, 0.82, -0.02, 8);
      for (let i = 0; i < 4; i++)
        k.ring(0.12 - i * 0.008, 0.012, c, 0, 1.1 - i * 0.065, 0, [Math.PI / 2, 0, 0]);
      k.box(0.36, 0.025, 0.03, c, 0, 1.13)
        .ball(0.12, c, 0, 1.38, 0, [0.92, 1, 1.05])
        .box(0.12, 0.07, 0.1, c, 0, 1.23, 0.045);
      for (const s of [-1, 1]) k.ball(0.03, '#1c1512', s * 0.044, 1.37, 0.1);
      k.box(0.09, 0.008, 0.005, '#1c1512', 0, 1.265, 0.097);
    },
  },
  slime: {
    name: '史萊姆',
    group: G.folk,
    w: 0.7,
    h: 0.5,
    d: 0.7,
    color: '#5cc4e8',
    draw: (k, c) => {
      k.ball(0.34, c, 0, 0.19, 0, [1, 0.72, 1], 3)
        .cone(0.12, 0.2, c, 0, 0.36, 0, 14)
        .ball(0.05, tone(c, 0.65), -0.13, 0.35, 0.16);
      for (const s of [-1, 1]) k.ball(0.035, '#1b2430', s * 0.09, 0.24, 0.3, [0.8, 1.2, 0.6]);
      k.box(0.07, 0.014, 0.02, '#1b2430', 0, 0.17, 0.33);
    },
  },
} satisfies Record<string, Piece>;

export type PieceKind = keyof typeof PIECES;
export const PIECE_KINDS = Object.keys(PIECES) as PieceKind[];
export const pieceOf = (kind: PieceKind): Piece => PIECES[kind];
export const PIECE_GROUPS: readonly { label: string; kinds: readonly PieceKind[] }[] =
  Object.values(G).map((label) => ({
    label,
    kinds: PIECE_KINDS.filter((k) => pieceOf(k).group === label),
  }));

export function pieceShape(kind: PieceKind, color: string): Shape {
  const kit = new Kit();
  pieceOf(kind).draw(kit, color);
  return kit.done();
}
