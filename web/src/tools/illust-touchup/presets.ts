/** 內建的組合：一按就換上一整組數值 */
import { type Look, lookOf } from '@/core/image/develop';
import { FIRST_LOOK } from './model';

export interface Preset {
  id: string;
  name: string;
  look: Look;
}
export const PRESETS: readonly Preset[] = [
  { id: 'gentle', name: '微調', look: FIRST_LOOK },
  {
    id: 'clear',
    name: '通透',
    look: lookOf({
      brightness: 10,
      contrast: 14,
      highlights: -18,
      shadows: 22,
      whites: 12,
      clarity: 22,
      sharpness: 24,
      vibrance: 24,
    }),
  },
  {
    id: 'vivid',
    name: '鮮豔',
    look: lookOf({
      contrast: 24,
      whites: 10,
      blacks: -12,
      clarity: 18,
      sharpness: 24,
      vibrance: 48,
      saturation: 10,
    }),
  },
  {
    id: 'dreamy',
    name: '夢幻',
    look: lookOf({
      brightness: 12,
      contrast: -14,
      shadows: 24,
      clarity: -22,
      glow: 52,
      vibrance: 18,
      tint: 14,
    }),
  },
  {
    id: 'pastel',
    name: '粉彩',
    look: lookOf({
      brightness: 18,
      contrast: -32,
      shadows: 34,
      blacks: 22,
      glow: 14,
      saturation: -14,
      warmth: 6,
    }),
  },
  {
    id: 'sunset',
    name: '黃昏',
    look: lookOf({
      contrast: 14,
      highlights: -14,
      glow: 18,
      vibrance: 24,
      warmth: 52,
      tint: 10,
      vignette: 22,
    }),
  },
  {
    id: 'moon',
    name: '月夜',
    look: lookOf({
      brightness: -22,
      contrast: 18,
      highlights: -10,
      clarity: 14,
      saturation: -12,
      warmth: -48,
      vignette: 42,
    }),
  },
  {
    id: 'film',
    name: '底片',
    look: lookOf({
      contrast: -8,
      highlights: -22,
      whites: -12,
      blacks: 34,
      clarity: 12,
      saturation: -16,
      warmth: 16,
      tint: -10,
      vignette: 18,
    }),
  },
  {
    id: 'drama',
    name: '戲劇',
    look: lookOf({
      brightness: -8,
      contrast: 44,
      highlights: -20,
      shadows: -14,
      blacks: -22,
      clarity: 48,
      sharpness: 34,
      saturation: -10,
      vignette: 46,
    }),
  },
  {
    id: 'mono',
    name: '黑白',
    look: lookOf({ contrast: 28, clarity: 24, sharpness: 26, saturation: -100 }),
  },
];
export const samePreset = (a: Look, b: Look): boolean =>
  (Object.keys(a) as (keyof Look)[]).every((k) => a[k] === b[k]);
