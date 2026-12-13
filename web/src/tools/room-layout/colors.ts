/**
 * 顏色的小工具：兩色混合、在背景上把亮度調到對比度夠（自動配色用）。
 */
import {
  contrastRatio,
  formatHex,
  oklabToRgb,
  oklchToOklab,
  parseColor,
  type Rgba,
  rgbToOklab,
} from '@/core/color';

/** a 往 b 混 t（0～1），回傳 #rrggbb（不透明；透明度不算） */
export function mix(a: string, b: string, t: number): string {
  const p = parseColor(a) ?? { r: 0, g: 0, b: 0, a: 1 };
  const q = parseColor(b) ?? { r: 0, g: 0, b: 0, a: 1 };
  const k = Math.min(1, Math.max(0, t));
  return formatHex(
    { r: p.r + (q.r - p.r) * k, g: p.g + (q.g - p.g) * k, b: p.b + (q.b - p.b) * k, a: 1 },
    false,
  );
}

/** OKLCH（L 0～1、色度、色相角）→ #rrggbb */
export function oklch(L: number, C: number, h: number): string {
  return formatHex(oklabToRgb(oklchToOklab(Math.min(1, Math.max(0, L)), Math.max(0, C), h)), false);
}

/** #rrggbb → OKLCH */
export function toOklch(hex: string): { L: number; C: number; h: number } {
  const c: Rgba = parseColor(hex) ?? { r: 0, g: 0, b: 0, a: 1 };
  const { L, a, b } = rgbToOklab(c);
  const C = Math.hypot(a, b);
  const h = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  return { L, C, h };
}

/**
 * 把顏色（OKLCH）往亮或往暗調，直到和背景的對比度 ≥ min：每次 L 移 0.02；到底時色度減一點再試。
 * 一開始就夠時原樣回傳。調不到時回傳近白（往亮）或近黑（往暗）。
 */
export function ensureContrast(
  L: number,
  C: number,
  h: number,
  bg: string,
  min: number,
  lighter: boolean,
): string {
  let l = L;
  let c = C;
  let out = oklch(l, c, h);
  if (contrastRatio(out, bg) >= min) return out;
  for (let i = 0; i < 80; i++) {
    l = Math.min(1, Math.max(0, l + (lighter ? 0.02 : -0.02)));
    out = oklch(l, c, h);
    if (contrastRatio(out, bg) >= min) return out;
    if (l >= 0.995 || l <= 0.005) c = Math.max(0, c - 0.03);
  }
  return lighter ? '#f7f9fc' : '#0e1117';
}
