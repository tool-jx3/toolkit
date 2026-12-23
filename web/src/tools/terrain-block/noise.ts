/** 決定性的雜訊（同一個編號一定一樣）：梯度雜訊、疊好幾層、山脊。 */
import { createRandom } from '@/core/timeline';

export type Noise = (x: number, y: number) => number;

/** 二維梯度雜訊，約 −1～1 */
export function gradientNoise(seed: number): Noise {
  const random = createRandom(seed).next;
  const order = Uint8Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const v = order[i];
    order[i] = order[j];
    order[j] = v;
  }
  const at = (x: number, y: number) => order[(order[x & 255] + y) & 255];
  const slope = (h: number, x: number, y: number) => {
    const a = (h / 256) * Math.PI * 2;
    return Math.cos(a) * x + Math.sin(a) * y;
  };
  const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  return (x, y) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const u = ease(fx);
    const v = ease(fy);
    const a = slope(at(ix, iy), fx, fy);
    const b = slope(at(ix + 1, iy), fx - 1, fy);
    const c = slope(at(ix, iy + 1), fx, fy - 1);
    const d = slope(at(ix + 1, iy + 1), fx - 1, fy - 1);
    const top = a + (b - a) * u;
    return (top + (c + (d - c) * u - top) * v) * 1.5;
  };
}

/** 疊好幾層，一層比一層細；約 −1～1 */
export function layered(noise: Noise, x: number, y: number, octaves: number, gain = 0.5): number {
  let sum = 0;
  let size = 1;
  let total = 0;
  let f = 1;
  for (let i = 0; i < octaves; i++) {
    sum += noise(x * f + i * 17.3, y * f - i * 9.1) * size;
    total += size;
    size *= gain;
    f *= 2.03;
  }
  return sum / total;
}

/** 山脊：0～1，越接近稜線越高 */
export function ridged(noise: Noise, x: number, y: number, octaves: number): number {
  let sum = 0;
  let size = 0.5;
  let f = 1;
  let before = 1;
  for (let i = 0; i < octaves; i++) {
    const v = (1 - Math.min(1, Math.abs(noise(x * f + i * 5.7, y * f + i * 3.3)))) ** 2;
    sum += v * size * before;
    before = v;
    size *= 0.5;
    f *= 2.07;
  }
  return Math.min(1, sum * 1.15);
}

export const smooth = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
