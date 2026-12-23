/** 地面的顏色、明暗與坡度（規格 3.3）：每個格點一筆，切成一層一層時照比例內插。 */
import { parseColor } from '@/core/color';
import { CELLS, type Land, SIDE } from './land';
import { gradientNoise, layered, smooth } from './noise';

export type Rgb = [number, number, number];

/** 每個格點的欄位：顏色 3、縫隙的暗 1、坡度 2（每格高度差，還沒乘層數） */
export const GROUND_FIELDS = 6;

export interface GroundColors {
  grass: string;
  sand: string;
  rock: string;
  base: string;
  snow: string;
  road: string;
}
export interface GroundLook {
  colors: GroundColors;
  /** 水面的高度 0～1；沒有水時 −1 */
  sea: number;
  /** 草地（%）、積雪（%） */
  cover: number;
  snow: number;
  seed: number;
}

const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
/** 色碼 → 線性的 0～1 */
export function linear(hex: string): Rgb {
  const c = parseColor(hex) ?? { r: 128, g: 128, b: 128 };
  return [toLinear(c.r / 255), toLinear(c.g / 255), toLinear(c.b / 255)];
}
export const blend = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
export const scale = (a: Rgb, k: number): Rgb => [a[0] * k, a[1] * k, a[2] * k];

/** 格點的範圍（含兩端） */
export interface GridBox {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
}
const WHOLE: GridBox = { x0: 0, z0: 0, x1: CELLS, z1: CELLS };

/** 平均（邊上重複邊上的值）；只算 box 裡面的 */
function blur(src: Float32Array, r: number, { x0, z0, x1, z1 }: GridBox): Float32Array {
  const clamp = (v: number) => Math.min(CELLS, Math.max(0, v));
  /** 沿著 step 的方向把 lo～hi 平均一遍 */
  const run = (
    from: Float32Array,
    step: number,
    o: number,
    lo: number,
    hi: number,
    to: Float32Array,
  ) => {
    let sum = 0;
    for (let k = lo - r; k <= lo + r; k++) sum += from[o + clamp(k) * step];
    for (let i = lo; i <= hi; i++) {
      to[o + i * step] = sum / (r * 2 + 1);
      sum += from[o + clamp(i + r + 1) * step] - from[o + clamp(i - r) * step];
    }
  };
  const flat = new Float32Array(src.length);
  const out = new Float32Array(src.length);
  for (let z = clamp(z0 - r); z <= clamp(z1 + r); z++) run(src, 1, z * SIDE, x0, x1, flat);
  for (let x = x0; x <= x1; x++) run(flat, SIDE, x, z0, z1, out);
  return out;
}

/** 給 old 時只重算 box 裡面的，直接寫進 old（雕刻中用） */
export function paintGround(
  land: Land,
  look: GroundLook,
  old?: Float32Array,
  box: GridBox = WHOLE,
): Float32Array {
  const { height, road, grove } = land;
  const out = old ?? new Float32Array(SIDE * SIDE * GROUND_FIELDS);
  const near = blur(height, 3, box);
  const wide = blur(height, 11, box);
  const noise = gradientNoise(look.seed + 61);
  const grass = linear(look.colors.grass);
  const dry = blend(grass, linear(look.colors.sand), 0.55);
  const lush = blend(scale(grass, 0.62), [0, 0.03, 0.01], 0.15);
  const sand = linear(look.colors.sand);
  const rock = linear(look.colors.rock);
  const snow = linear(look.colors.snow);
  const path = linear(look.colors.road);
  const cover = look.cover / 100;
  /* 雪線：0% 沒有雪，100% 全部是雪 */
  const line = 1.12 - (look.snow / 100) * 1.3;
  for (let iz = box.z0; iz <= box.z1; iz++)
    for (let ix = box.x0; ix <= box.x1; ix++) {
      const i = iz * SIDE + ix;
      const h = height[i];
      const l = height[i - (ix > 0 ? 1 : 0)];
      const r = height[i + (ix < CELLS ? 1 : 0)];
      const u = height[i - (iz > 0 ? SIDE : 0)];
      const d = height[i + (iz < CELLS ? SIDE : 0)];
      const gx = (r - l) / (ix > 0 && ix < CELLS ? 2 : 1);
      const gz = (d - u) / (iz > 0 && iz < CELLS ? 2 : 1);
      const steep = Math.hypot(gx, gz) * CELLS;
      const x = ix / CELLS;
      const z = iz / CELLS;
      const patch = layered(noise, x * 6, z * 6, 3);
      const fine = noise(x * 34 + 9, z * 34);
      /* 草：太陡、太靠水邊、乾的地方沒有 */
      const flat = 1 - smooth(1.2, 3.6, steep + fine * 0.5);
      const wet = look.sea < 0 ? 1 : smooth(0.008, 0.045, h - look.sea + patch * 0.018);
      const grows = smooth(0.62 - cover * 1.25, 1.02 - cover * 1.25, patch * 0.5 + 0.5 - 0.35);
      let c = blend(sand, rock, smooth(1.4, 4.2, steep + fine * 0.6));
      const tone = patch + fine * 0.35;
      const green =
        tone > 0
          ? blend(grass, lush, Math.min(1, tone * 1.5))
          : blend(grass, dry, Math.min(1, -tone * 1.6));
      c = blend(c, green, grows * flat * wet);
      if (grove[i] > 0) c = blend(c, lush, grove[i] * 0.55 * flat);
      if (look.snow > 0) {
        const cold = smooth(line - 0.05, line + 0.07, h + patch * 0.08 + fine * 0.02);
        c = blend(c, snow, cold * (1 - smooth(3.2, 7, steep) * 0.75));
      }
      if (road[i] > 0) c = blend(c, path, smooth(0.25, 0.6, road[i] + fine * 0.12));
      /* 水底越深越暗 */
      if (look.sea >= 0 && h < look.sea) c = scale(c, 1 - smooth(0, 0.2, look.sea - h) * 0.55);
      const hollow = Math.max(0, near[i] - h) * 9 + Math.max(0, wide[i] - h) * 3.2;
      const shine = 1 + fine * 0.05;
      const o = i * GROUND_FIELDS;
      out[o] = c[0] * shine;
      out[o + 1] = c[1] * shine;
      out[o + 2] = c[2] * shine;
      out[o + 3] = 1 - Math.min(0.62, hollow);
      out[o + 4] = gx;
      out[o + 5] = gz;
    }
  return out;
}

/** 每一層岩壁的顏色：最底下是 base、往上變成 rock，隔幾層深一點 */
export function strataColors(colors: GroundColors, layers: number, seed: number): Rgb[] {
  const noise = gradientNoise(seed + 5);
  const low = linear(colors.base);
  const mid = linear(colors.rock);
  const high = blend(mid, linear(colors.sand), 0.6);
  return Array.from({ length: layers + 2 }, (_, k) => {
    const t = k / layers;
    const c =
      t < 0.35 ? blend(blend(low, mid, 0.35), mid, t / 0.35) : blend(mid, high, (t - 0.35) / 0.65);
    return scale(c, 1 + noise(k * 0.73, 2.5) * 0.24 + (k % 5 === 2 ? -0.1 : 0));
  });
}
