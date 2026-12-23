/** 招式變成動畫（GIF／WebP／APNG 與預覽）：同樣的時間一定畫出同樣的一格 */
import { bundledFontStack, isBundledFontLoaded } from '@/core/fonts/bundled';
import type { PictureClip } from '@/ui/PictureMotion';
import { type CoreConfig, type Glyph, pixelCore } from './core';
import type { MovesDoc } from './model';
import { MAKERS } from './moves';
import type { MoveData, MoveId } from './types';

/** 點陣化過的字，整頁共用；字型載好之後才開始存（之前轉的是替代字型） */
const atlas: Record<string, Glyph> = {};
export type Look = Pick<MovesDoc, 'theme' | 'ground' | 'color' | 'bar'>;
export const groundColor = (d: Look): string =>
  d.ground === 'clear'
    ? ''
    : d.ground === 'color'
      ? d.color
      : d.theme === 'dark'
        ? '#0d0c14'
        : '#ffffff';
export const coreConfig = (d: Look): CoreConfig => ({
  dark: d.theme === 'dark',
  bg: groundColor(d),
  bar: d.bar,
  glyphs: isBundledFontLoaded('cubic-11') ? atlas : {},
  font: bundledFontStack('cubic-11', '"Noto Sans TC", sans-serif'),
});
export interface Timing {
  lead: number;
  tail: number;
}
/** 一個招式的演出：`paint(t)` 畫第 t 秒，畫好的點在 `image` */
export function stageOf(look: Look, id: MoveId, data: MoveData, { lead, tail }: Timing) {
  const K = pixelCore(coreConfig(look));
  const move = MAKERS[id](K, data);
  const plan = move.plan(move.start());
  /* 最後一句也要打完（一個字 45 毫秒） */
  const last = look.bar ? plan.says.at(-1) : undefined;
  const spoken = last?.[1] ? last[0] + Array.from(last[1]).length * 45 : 0;
  return {
    K,
    plan,
    duration: Math.max(0.5, lead + Math.max(plan.ms, spoken) / 1000 + tail),
    paint(t: number) {
      const e = t < lead ? -1 : (t - lead) * 1000;
      K.begin();
      plan.draw(e, t);
      if (look.bar) K.bar(e, plan.says, t);
    },
  };
}
/** 一格的點放大貼到畫布上（不抹平） */
export function pixelSheet(w: number, h: number, data: Uint32Array) {
  let sheet: HTMLCanvasElement | null = null;
  const image = new ImageData(new Uint8ClampedArray(data.buffer as ArrayBuffer), w, h);
  return (
    ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
    width: number,
    height: number,
  ) => {
    if (!sheet) {
      sheet = document.createElement('canvas');
      sheet.width = w;
      sheet.height = h;
    }
    sheet.getContext('2d')?.putImageData(image, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sheet, 0, 0, w, h, 0, 0, width, height);
  };
}
export function moveClip(d: MovesDoc): PictureClip {
  const s = stageOf(d, d.move, d.data[d.move], d);
  const dot = Number(d.dot);
  const width = s.K.W * dot;
  const height = s.K.H * dot;
  let show: ReturnType<typeof pixelSheet> | null = null;
  return {
    width,
    height,
    duration: s.duration,
    loop: false,
    frame: () => ({ width, height, items: [] }),
    render(ctx, t) {
      show ??= pixelSheet(s.K.W, s.K.H, s.K.data);
      s.paint(t);
      show(ctx, width, height);
    },
  };
}
/** 挑出這段文字用到的字（放進玩家的 HTML） */
export function glyphsOf(text: string): Record<string, Glyph> {
  const K = pixelCore(coreConfig({ theme: 'light', ground: 'page', color: '', bar: true }));
  const out: Record<string, Glyph> = {};
  for (const ch of new Set(text)) if (ch !== '\n') out[ch] = K.glyph(ch);
  return out;
}
