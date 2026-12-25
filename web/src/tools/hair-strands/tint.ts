/** 每一點的顏色（0～1）：和畫面的著色器（shaders.ts 的 ramp、uVary）算法一樣，給貼圖與匯出用。 */
import { lockTone } from './shaders';
import type { Strands } from './solve/groom';
import type { Paint } from './stage';

const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const screen = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
const parts = (hex: string) =>
  [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
const smooth = (t: number) => t * t * (3 - 2 * t);

export function tintOf(
  s: Pick<Strands, 'color' | 'points' | 'tint'>,
  p: Pick<Paint, 'source' | 'root' | 'mid' | 'tip' | 'saturation' | 'vary'>,
) {
  const [root, mid, tip] = [parts(p.root), parts(p.mid), parts(p.tip)];
  const source = s.tint ? p.source : 0;
  return (parent: number, luck: number, lock: number, t: number, j: number): number[] => {
    const [a, b, k] = t < 0.5 ? [root, mid, smooth(t * 2)] : [mid, tip, smooth(t * 2 - 1)];
    const at = (parent * s.points + j) * 3;
    const c = [0, 1, 2].map((q) => {
      const ramp = a[q]! + (b[q]! - a[q]!) * k;
      return linear(ramp + (s.color[at + q]! - ramp) * source);
    });
    const lum = c[0]! * 0.2126 + c[1]! * 0.7152 + c[2]! * 0.0722;
    const vary = 1 + p.vary * ((luck - 0.5) * 0.75 + (lockTone(lock) - 0.5) * 0.55);
    return c.map((v) => screen(Math.min(1, Math.max(0, lum + (v - lum) * p.saturation) * vary)));
  };
}
