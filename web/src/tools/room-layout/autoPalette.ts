/**
 * 從前景圖自動配色（規格 F23、3.3.2）：抽出主色與點綴色，組出三組配色（深色、淺色、強對比）。
 * 字、次要的字、強調色對外框的底的對比度一律調到 4.5 以上（字 7 以上），用 core/color 的 contrastRatio 檢查。
 * 做法本站自己的：k-means 取色（core/image 的 kmeansPalette）、在 OKLCH 調亮度。
 */
import { contrastRatio, withAlpha } from '@/core/color';
import { kmeansPalette, type PaletteColor, type PixelBuffer } from '@/core/image';
import { ensureContrast, oklch, toOklch } from './colors';
import type { Harmony, Palette } from './model';

/** 對比度的下限 */
export const MIN_CONTRAST = 4.5;
export const TEXT_CONTRAST = 7;

const hueGap = (a: number, b: number) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

interface Picked {
  base: { L: number; C: number; h: number };
  accent: { L: number; C: number; h: number };
}

/** 主色：占比大、有一點顏色、不是全白全黑的；點綴：鮮豔又亮的（小也可以）、色相和主色差 30° 以上的 */
export function pickColors(colors: readonly PaletteColor[]): Picked {
  const lch = colors.map((c) => ({ c, ...toOklch(c.color) }));
  if (!lch.length) return { base: { L: 0.3, C: 0.04, h: 250 }, accent: { L: 0.7, C: 0.12, h: 70 } };
  const mainScore = (e: (typeof lch)[number]) =>
    e.c.share * (0.5 + Math.min(1, e.C / 0.12) * 0.5) * (e.L > 0.95 || e.L < 0.08 ? 0.25 : 1);
  const base = [...lch].sort((a, b) => mainScore(b) - mainScore(a))[0];
  const baseHue = base.C < 0.02 ? 250 : base.h;
  /*
   * 點綴：彩度高、亮的顏色優先，占比幾乎不算（夕陽漸層裡的一顆小太陽也挑得到；規格 3.3.2、D9）。
   * 亮度 0.35 以下打折，0.35～0.8 越亮越好，0.95 以上（接近白）打折。
   */
  const bright = (L: number) =>
    L < 0.35 ? 0.35 : L > 0.95 ? 0.4 : 0.6 + 0.4 * Math.min(1, (L - 0.35) / 0.45);
  const accScore = (e: (typeof lch)[number]) =>
    e.c.share ** 0.12 * Math.min(1, e.C / 0.2) ** 1.6 * bright(e.L);
  const pool = lch.filter((e) => e.C >= 0.05 && e.L >= 0.2 && e.L <= 0.92);
  const sorted = [...pool].sort((a, b) => accScore(b) - accScore(a));
  const acc = sorted.find((e) => hueGap(e.h, baseHue) >= 30) ?? sorted[0];
  return {
    base: { L: base.L, C: base.C < 0.02 ? 0.02 : base.C, h: baseHue },
    accent: acc
      ? { L: acc.L, C: Math.min(0.2, Math.max(0.09, acc.C)), h: acc.h }
      : { L: 0.7, C: 0.11, h: (baseHue + 150) % 360 },
  };
}

function finish(
  p: Omit<Palette, 'lineSoft' | 'cardLine' | 'glassLine' | 'slot' | 'slotLine'>,
): Palette {
  return {
    ...p,
    lineSoft: withAlpha(p.text, 0.24),
    cardLine: withAlpha(p.dark ? p.accent : p.text, p.dark ? 0.42 : 0.26),
    glassLine: withAlpha(p.accent, p.dark ? 0.46 : 0.42),
    slot: withAlpha(p.text, 0.05),
    slotLine: withAlpha(p.text, p.dark ? 0.28 : 0.32),
  };
}

/** 三組配色 */
export function buildHarmonies(picked: Picked): Harmony[] {
  const { base: b, accent: a } = picked;
  const bc = Math.min(0.06, b.C);
  /* 深色：很暗的底、象牙白的字、照原本點綴色 */
  const deepPanel = oklch(0.2, bc * 0.8, b.h);
  const deep: Palette = finish({
    bg: oklch(0.15, bc * 0.7, b.h),
    panel: deepPanel,
    line: ensureContrast(0.86, 0.02, b.h, deepPanel, MIN_CONTRAST, true),
    text: ensureContrast(0.95, 0.015, b.h, deepPanel, TEXT_CONTRAST, true),
    textSub: ensureContrast(0.75, 0.03, b.h, deepPanel, MIN_CONTRAST, true),
    accent: ensureContrast(0.74, a.C, a.h, deepPanel, MIN_CONTRAST, true),
    accent2: ensureContrast(0.8, bc, (b.h + 30) % 360, deepPanel, MIN_CONTRAST, true),
    card: withAlpha(oklch(0.24, bc * 0.8, b.h), 0.86),
    glass: withAlpha('#ffffff', 0.1),
    shadow: '#0000009e',
    dark: true,
  });
  /* 淺色：淡淡帶主色的紙、深色的字 */
  const lightPanel = oklch(0.95, bc * 0.35, b.h);
  const light: Palette = finish({
    bg: oklch(0.9, bc * 0.45, b.h),
    panel: lightPanel,
    line: ensureContrast(0.3, bc, b.h, lightPanel, MIN_CONTRAST, false),
    text: ensureContrast(0.22, bc * 0.8, b.h, lightPanel, TEXT_CONTRAST, false),
    textSub: ensureContrast(0.42, bc * 0.8, b.h, lightPanel, MIN_CONTRAST, false),
    accent: ensureContrast(0.48, a.C, a.h, lightPanel, MIN_CONTRAST, false),
    accent2: ensureContrast(0.45, bc, (b.h + 24) % 360, lightPanel, MIN_CONTRAST, false),
    card: withAlpha(oklch(0.98, bc * 0.2, b.h), 0.84),
    glass: withAlpha('#ffffff', 0.58),
    shadow: withAlpha(oklch(0.22, bc, b.h), 0.22),
    dark: false,
  });
  /* 強對比：近黑的底、白字、點綴色和主色太接近時換成對面的色相 */
  const cinPanel = oklch(0.14, bc * 0.6, b.h);
  const accHue = hueGap(a.h, b.h) < 40 ? (b.h + 165) % 360 : a.h;
  const contrast: Palette = finish({
    bg: oklch(0.1, bc * 0.5, b.h),
    panel: cinPanel,
    line: ensureContrast(0.92, 0.01, b.h, cinPanel, TEXT_CONTRAST, true),
    text: ensureContrast(0.97, 0.01, b.h, cinPanel, 10, true),
    textSub: ensureContrast(0.74, 0.02, b.h, cinPanel, MIN_CONTRAST, true),
    accent: ensureContrast(0.66, Math.max(0.14, a.C * 1.1), accHue, cinPanel, MIN_CONTRAST, true),
    accent2: ensureContrast(0.97, 0.01, b.h, cinPanel, MIN_CONTRAST, true),
    card: withAlpha(oklch(0.18, bc * 0.6, b.h), 0.9),
    glass: withAlpha('#ffffff', 0.09),
    shadow: '#000000c7',
    dark: true,
  });
  return [
    { id: 'deep', palette: deep },
    { id: 'light', palette: light },
    { id: 'contrast', palette: contrast },
  ];
}

/** 前景圖的像素（縮小過）→ 三組配色 */
export function harmoniesFromPixels(px: PixelBuffer): Harmony[] {
  const colors = kmeansPalette(px, 8, { order: 'share' });
  return buildHarmonies(pickColors(colors));
}

/** 配色裡要檢查的對比（字、次要的字、強調色對外框的底） */
export function paletteContrasts(p: Palette): { text: number; textSub: number; accent: number } {
  return {
    text: contrastRatio(p.text, p.panel),
    textSub: contrastRatio(p.textSub, p.panel),
    accent: contrastRatio(p.accent, p.panel),
  };
}
