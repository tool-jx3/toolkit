/** 像素畫的顏色：混色、影子、亮面、描線的顏色（滑鼠游標、像素角色動畫共用；2026-12-24 從 cursor-maker 搬來） */

/** 顏色是 0xAABBGGRR（和 ImageData 的位元組順序相同） */
export type Ink = number;

const inkCache = new Map<string, Ink>();
export function ink(hex: string, alpha = 255): Ink {
  const key = alpha === 255 ? hex : `${hex}/${alpha}`;
  const hit = inkCache.get(key);
  if (hit !== undefined) return hit;
  const n = Number.parseInt(hex.slice(1), 16) || 0;
  const v = ((alpha << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
  if (inkCache.size > 4000) inkCache.clear();
  inkCache.set(key, v);
  return v;
}
const hex2 = (n: number) =>
  Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .padStart(2, '0');
export function blend(a: string, b: string, k: number): string {
  const x = Number.parseInt(a.slice(1), 16) || 0;
  const y = Number.parseInt(b.slice(1), 16) || 0;
  const at = (s: number) => {
    const u = (x >> s) & 255;
    return hex2(u + (((y >> s) & 255) - u) * k);
  };
  return `#${at(16)}${at(8)}${at(0)}`;
}
export const luma = (h: string): number => {
  const n = Number.parseInt(h.slice(1), 16) || 0;
  return (((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) / 255;
};
/** 影子往藍紫偏、亮面往暖白偏；很暗的顏色影子看不出來，改成把亮面加強 */
export const shadeOf = (h: string, k = 0.26): string => blend(h, '#2b1f4d', k);
export const lightOf = (h: string, k = 0.34): string =>
  blend(h, '#fff6ea', luma(h) < 0.2 ? k * 0.6 : k);
export const lineOf = (h: string): string => blend(h, '#17101f', 0.72);
/** 兩個顏色（0xAABBGGRR）照比例混在一起 */
export function mixInk(a: Ink, b: Ink, k: number): Ink {
  const at = (s: number) => {
    const u = (a >>> s) & 255;
    return Math.round(u + (((b >>> s) & 255) - u) * k) << s;
  };
  return ((Math.max(a >>> 24, b >>> 24) << 24) | at(16) | at(8) | at(0)) >>> 0;
}
