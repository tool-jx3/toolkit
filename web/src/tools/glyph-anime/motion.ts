/** 靜止的圖怎麼動：都是改「亮度的格子」，所以圖片、標誌、文字都能用 */
import type { Field } from './fields';

export const MOTIONS = [
  'none',
  'shimmer',
  'breathe',
  'wave',
  'scan',
  'type',
  'rain',
  'dissolve',
  'glitch',
  'light',
] as const;
export type MotionId = (typeof MOTIONS)[number];

const TAU = Math.PI * 2;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
export const rand = (x: number, y: number, z = 0) => {
  let h = (x * 73_856_093) ^ (y * 19_349_663) ^ (z * 83_492_791);
  h = Math.imul(h ^ (h >>> 13), 1_274_126_177);
  return ((h ^ (h >>> 16)) >>> 0) / 4_294_967_296;
};
/** 出現、停住、消失：0～1 的進度（頭尾都是 0，所以可以循環） */
export const showing = (t: number): number =>
  t < 0.42 ? t / 0.42 : t < 0.82 ? 1 : 1 - (t - 0.82) / 0.18;

/**
 * from 是原本的樣子（light、tone，另外有每格的顏色時 color 跟著搬），結果寫進 to。
 * power 0～2。回傳每一格要不要換成亂跳的字（shimmer 與 rain 用；0～1 的機率寫在 to.jump）。
 */
export function applyMotion(
  id: MotionId,
  t: number,
  power: number,
  from: Field,
  to: Field & { source: Int32Array; jump: Float32Array },
): void {
  const { cols, rows } = from;
  const { light, tone, source, jump } = to;
  const step = Math.floor(t * 24);
  for (let r = 0; r < rows; r++) {
    let shift = 0;
    if (id === 'wave') shift = Math.sin((r / rows) * TAU * 2 + t * TAU) * cols * 0.02 * power;
    if (id === 'glitch') {
      const band = Math.floor(r / Math.max(1, rows / 14));
      if (rand(band, step, 1) < 0.16 * power && rand(1, step, 2) < 0.7)
        shift = (rand(band, step, 3) - 0.5) * cols * 0.3;
    }
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const k = Math.round(c + shift);
      const j = k >= 0 && k < cols ? r * cols + k : -1;
      let v = j < 0 ? 0 : from.light[j]!;
      source[i] = Math.max(0, j);
      tone[i] = j < 0 ? 0 : from.tone[j]!;
      let hop = 0;
      switch (id) {
        case 'shimmer':
          hop = 0.22 * power;
          v *= 1 + (rand(c, r, step) - 0.5) * 0.28 * power;
          break;
        case 'breathe':
          v *= 1 + Math.sin(t * TAU) * 0.35 * power;
          break;
        case 'scan': {
          const d = Math.abs(r / rows - ((t * 1.3) % 1.3) + 0.1);
          v =
            v * (0.72 + 0.1 * power) +
            Math.max(0, 1 - d * 9) * 0.55 * power * (v > 0.03 ? 1 : 0.18);
          break;
        }
        case 'type': {
          const p = showing(t) * cols * rows;
          if (i > p) v = 0;
          else if (i > p - 2 && t < 0.42) v = 1;
          break;
        }
        case 'rain': {
          /* 每一欄像雨一樣掉下來，經過的地方留下圖 */
          const late = rand(c, 7) * 0.45;
          const p = clamp((showing(t) - late * (1 - showing(t))) * 1.15) * (rows + 6);
          const d = p - r;
          if (d < 0) v = 0;
          else if (d < 5 && t < 0.5) {
            v = Math.max(v, 1 - d * 0.17);
            hop = 1;
          }
          break;
        }
        case 'dissolve': {
          const p = showing(t);
          const edge = p * 1.12 - rand(c, r);
          if (edge < 0) v = 0;
          else if (edge < 0.12 && p < 1) hop = 1;
          break;
        }
        case 'glitch':
          if (shift && j >= 0) v = Math.min(1, v * 1.35);
          if (rand(c >> 2, r, step) > 1 - 0.012 * power) v = rand(c, r, step + 9);
          break;
        case 'light': {
          /* 一束光繞著照：亮的邊緣跟著光的方向走 */
          const [dx, dy] = [Math.cos(t * TAU), Math.sin(t * TAU)];
          const at = (x: number, y: number) =>
            from.light[
              Math.max(0, Math.min(rows - 1, r + y)) * cols + Math.max(0, Math.min(cols - 1, c + x))
            ]!;
          const slope = (at(1, 0) - at(-1, 0)) * dx + (at(0, 1) - at(0, -1)) * dy;
          const near = 1 - Math.hypot(c / cols - 0.5 - dx * 0.3, r / rows - 0.5 - dy * 0.3);
          v = v * (0.55 + near * 0.6) + (v > 0.02 ? slope * 0.9 * power : 0);
          break;
        }
        default:
      }
      light[i] = clamp(v);
      jump[i] = hop;
    }
  }
}
