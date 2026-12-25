/** 會動的圖：走到 p（0～1）時每個字在哪裡、鏡頭轉多少。都接得起來，或停在完成的樣子。 */
import type { Move } from './doc';

export interface Pose {
  /** 鏡頭左右多轉幾度 */
  yaw: number;
  /** 反光走到哪裡（0～1；null＝沒有） */
  sweep: number | null;
  /** 一個字往哪裡移、放大多少；null＝還沒出現 */
  at: (order: number, count: number, row: number, rows: number) => PieceMove | null;
}
export interface PieceMove {
  up: number;
  scale: number;
}
const REST: PieceMove = { up: 0, scale: 1 };
const still = () => REST;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
/** 掉到地上彈兩下 */
const bounce = (t: number): number => {
  if (t < 0.5) return 1 - (t / 0.5) ** 2;
  if (t < 0.8) return 0.16 * (1 - ((t - 0.65) / 0.15) ** 2);
  return t < 1 ? 0.04 * (1 - ((t - 0.9) / 0.1) ** 2) : 0;
};
export const loops = (m: Move): boolean => m !== 'drop' && m !== 'slam';

export function poseAt(move: Move, p: number): Pose {
  const wave = Math.sin(p * Math.PI * 2);
  if (move === 'swing') return { yaw: wave * 16, sweep: null, at: still };
  if (move === 'spin') return { yaw: p * 360, sweep: null, at: still };
  if (move === 'float')
    return {
      yaw: 0,
      sweep: null,
      at: (i, n) => ({ up: Math.sin((p - i / Math.max(6, n)) * Math.PI * 2) * 0.55, scale: 1 }),
    };
  if (move === 'drop')
    return {
      yaw: 0,
      /* 全部落地後閃一下 */
      sweep: p > 0.68 && p < 0.92 ? (p - 0.68) / 0.24 : null,
      at: (i, n) => {
        const t = clamp((p - (i / Math.max(1, n)) * 0.42) / 0.2);
        return t <= 0 ? null : { up: bounce(t) * 26, scale: 1 };
      },
    };
  if (move === 'slam')
    return {
      yaw: 0,
      sweep: p > 0.62 && p < 0.88 ? (p - 0.62) / 0.26 : null,
      at: (_i, _n, row, rows) => {
        /* 一段一段從鏡頭前砸下去，砸到時晃一下 */
        const start = (row / Math.max(1, rows)) * 0.4;
        const t = (p - start) / 0.12;
        if (t <= 0) return null;
        if (t < 1) return { up: 0, scale: 1 + (1 - t) ** 1.6 * 1.7 };
        const after = (p - start - 0.12) / 0.1;
        const shake = after < 1 ? Math.sin(after * Math.PI * 4) * (1 - after) : 0;
        return { up: shake * 0.5, scale: 1 };
      },
    };
  return { yaw: 0, sweep: p < 0.6 ? p / 0.6 : null, at: still };
}
/** 停住的樣子 */
export const RESTING: Pose = { yaw: 0, sweep: null, at: still };
