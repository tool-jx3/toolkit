import type { Picture, Shape } from '@/core/vector';
import { line, linear, rect } from '@/core/vector/kit';
import type { Stain, StainDoc } from './model';
import { stainShapes } from './stains';

export type Photo = { source: CanvasImageSource; width: number; height: number } | null;
/** 一個素材：1000 × 1000 透明 */
export function singlePicture(s: Stain, seed = s.seed): Picture {
  return {
    width: 1000,
    height: 1000,
    items: [{ type: 'group', x: 500, y: 500, scale: 4.1, items: [stainShapes({ ...s, seed })] }],
  };
}
export const variantSeeds = (s: Stain): number[] => Array.from({ length: 6 }, (_, i) => s.seed + i);
export function sheetPicture(s: Stain): Picture {
  return {
    width: 1500,
    height: 1000,
    items: variantSeeds(s).map(
      (seed, i): Shape => ({
        type: 'group',
        x: 250 + (i % 3) * 500,
        y: 250 + Math.floor(i / 3) * 500,
        scale: 2.05,
        items: [stainShapes({ ...s, seed })],
      }),
    ),
  };
}
/** 還沒放圖時的一張筆記紙 */
function notePaper(w: number, h: number): Shape[] {
  return [
    rect(0, 0, w, h, { fill: linear(0, 0, w, h, [0, '#f5eedd'], [1, '#e6dabd']) }),
    ...Array.from({ length: 17 }, (_, i) =>
      line(0, 130 + i * 48, w, 130 + i * 48, { stroke: '#9db4c4', width: 1.6, opacity: 0.7 }),
    ),
    line(120, 0, 120, h, { stroke: '#d08a86', width: 2.4, opacity: 0.8 }),
  ];
}
export const canvasSize = (d: StainDoc, img: Photo): { width: number; height: number } =>
  img
    ? { width: img.width, height: img.height }
    : { width: d.image?.width ?? 1200, height: d.image?.height ?? 900 };
export function overPicture(d: StainDoc, img: Photo): Picture {
  const { width, height } = canvasSize(d, img);
  const short = Math.min(width, height);
  return {
    width,
    height,
    items: [
      ...(img
        ? [{ type: 'image', source: img.source, x: 0, y: 0, w: width, h: height } as Shape]
        : notePaper(width, height)),
      ...d.stains.map(
        (s): Shape => ({
          type: 'group',
          x: (s.x / 1000) * width,
          y: (s.y / 1000) * height,
          scale: ((s.size / 100) * short) / 200,
          items: [stainShapes(s)],
        }),
      ),
    ],
  };
}
