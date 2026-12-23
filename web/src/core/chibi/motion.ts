/** 人物的動作：給一輪的進度，回傳這一格怎麼擺；頭尾接得起來 */
import type { Mood } from './parts';

export const MOTIONS = [
  'none',
  'breathe',
  'bounce',
  'sway',
  'shake',
  'nod',
  'zoom',
  'float',
  'squash',
  'tilt',
  'peek',
] as const;
export type MotionId = (typeof MOTIONS)[number];

/** 動作在某個時間的位移（人、小東西、字各自動） */
export interface Pulse {
  x: number;
  y: number;
  rotate: number;
  scale: number;
  stretch: number;
  /** 小東西 */
  prop: (i: number) => { y: number; rotate: number; scale: number };
  textScale: number;
  textRotate: number;
  blink: boolean;
}
export const STILL: Pulse = {
  x: 0,
  y: 0,
  rotate: 0,
  scale: 1,
  stretch: 1,
  prop: () => ({ y: 0, rotate: 0, scale: 1 }),
  textScale: 1,
  textRotate: 0,
  blink: false,
};

/** 動畫一輪幾秒（Discord 的動態貼圖最長 5 秒） */
export const clipSeconds = (speed: number): number => Math.round((2 / (speed / 100)) * 10) / 10;
/** p：一輪的進度 0～1（頭尾接得起來）；power：幅度（1＝預設） */
export function pulse(motion: MotionId, p: number, power: number): Pulse {
  const wave = (n: number, at = 0): number => Math.sin((p * n + at) * Math.PI * 2);
  const hop = (n: number): number => Math.abs(Math.sin(p * n * Math.PI));
  const w = power;
  const out: Pulse = {
    ...STILL,
    prop: (i) => ({
      y: wave(1, i * 0.31) * 9 * w,
      rotate: wave(1, i * 0.31 + 0.25) * 7 * w,
      scale: 1 + wave(2, i * 0.4) * 0.05 * w,
    }),
    blink: p > 0.9 && p < 0.965,
  };
  switch (motion) {
    case 'none':
      return STILL;
    case 'breathe':
      return { ...out, stretch: 1 + wave(1) * 0.018 * w, y: 0 };
    case 'bounce': {
      const h = hop(4);
      return {
        ...out,
        y: -h * 46 * w,
        stretch: 1 + (h - 0.35) * 0.09 * w,
        textScale: 1 + h * 0.05 * w,
      };
    }
    case 'sway':
      return { ...out, rotate: wave(2) * 7 * w, x: wave(2) * 10 * w, textRotate: -wave(2) * 3 * w };
    case 'shake':
      return {
        ...out,
        x: (Math.round(p * 40) % 2 ? 1 : -1) * 7 * w,
        y: (Math.round(p * 40) % 4 > 1 ? 1 : -1) * 3 * w,
        textRotate: (Math.round(p * 20) % 2 ? 1 : -1) * 1.5 * w,
      };
    case 'nod':
      return { ...out, y: hop(3) * 24 * w, stretch: 1 - hop(3) * 0.07 * w };
    case 'zoom':
      return { ...out, scale: 1 + (0.5 - 0.5 * Math.cos(p * Math.PI * 4)) * 0.12 * w };
    case 'float':
      return { ...out, y: wave(1) * 20 * w, rotate: wave(1, 0.25) * 2.4 * w };
    case 'squash':
      return { ...out, stretch: 1 + wave(4) * 0.09 * w, textScale: 1 + wave(4) * 0.03 * w };
    case 'tilt':
      return {
        ...out,
        rotate: (wave(1) > 0 ? 1 : -1) * 6 * w,
        textRotate: (wave(1) > 0 ? -1 : 1) * 3 * w,
      };
    case 'peek':
      return { ...out, y: Math.max(0, Math.cos(p * Math.PI * 2)) ** 0.6 * 300 * Math.min(1.4, w) };
  }
}
const SHUT: Readonly<Record<string, 1>> = {
  open: 1,
  teary: 1,
  sparkle: 1,
  wide: 1,
  dead: 1,
  half: 1,
  sleepy: 1,
};
/** 眨眼時的表情（本來就閉著的不變） */
export const blinked = (m: Mood): Mood => ({
  ...m,
  eyeL: SHUT[m.eyeL] ? 'closed' : m.eyeL,
  eyeR: SHUT[m.eyeR] ? 'closed' : m.eyeR,
});
