/** 顏色：全部在 sRGB 裡直接算，選的顏色就是畫面上的顏色。 */
export type RGB = [number, number, number];
export const rgb = (hex: string): RGB => {
  const n = Number.parseInt(hex.slice(1, 7), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
export const hexOf = (c: readonly number[]): string =>
  `#${c
    .slice(0, 3)
    .map((v) =>
      Math.round(Math.min(1, Math.max(0, v)) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
export const mixHex = (a: string, b: string, t: number): string => {
  const [x, y] = [rgb(a), rgb(b)];
  return hexOf(x.map((v, i) => v + ((y[i] as number) - v) * t));
};
export const luma = (c: readonly number[]): number =>
  0.299 * (c[0] as number) + 0.587 * (c[1] as number) + 0.114 * (c[2] as number);
/** 亮度、飽和度一起調；深色的東西亮部不要變灰 */
export const tint = (hex: string, light: number, sat = 1): string => {
  const c = rgb(hex);
  const l = luma(c);
  return hexOf(c.map((v) => (l + (v - l) * sat) * light));
};
export type Stuff = 'skin' | 'hair' | 'cloth' | 'metal' | 'leather';
/** 陰影的顏色：皮膚偏紅、其他偏藍紫，不是單純變暗 */
export function shadeOf(hex: string, stuff: Stuff): RGB {
  const [r, g, b] = rgb(hex);
  if (stuff === 'skin') return [r * 0.92, g * 0.74, b * 0.74];
  if (stuff === 'hair') return [r * 0.7, g * 0.64, b * 0.76];
  if (stuff === 'metal') return [r * 0.5, g * 0.52, b * 0.64];
  if (stuff === 'leather') return [r * 0.66, g * 0.58, b * 0.62];
  return [r * 0.72, g * 0.69, b * 0.81];
}
/** 描邊：同一個色相、很深 */
export function lineOf(hex: string, stuff: Stuff): RGB {
  const c = rgb(hex);
  const l = luma(c);
  const k = stuff === 'skin' ? 0.46 : 0.34;
  const s = 1.35;
  const v = c.map((x) => Math.max(0.03, (l + (x - l) * s) * k)) as RGB;
  return stuff === 'skin' ? [v[0], v[1] * 0.72, v[2] * 0.72] : v;
}
