/**
 * 主題共用的鋪底與細線（2026-12-07 從 themes.ts 搬出來，古文書・手記、報紙直書、簡訊的演出也用；畫法不變）。
 */
import { type Ctx, rgba } from './canvas';
import { backgroundLayer } from './images';
import type { Painter } from './painter';
import { paintTexture } from './textures';

export interface Region {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 鋪底：背景色 → 質感 → 背景圖（不透明度） */
export function surface(p: Painter, r: Region): void {
  const { ctx, h, env } = p;
  ctx.save();
  ctx.fillStyle = rgba(h.bgColor);
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.translate(r.x, r.y);
  paintTexture(ctx, h.texture, r.w, r.h, h.textColor);
  ctx.restore();
  if (env.bgImage && h.bg.image) {
    const layer = backgroundLayer(env.bgImage, h.bg.image.id, h.bg, r.w, r.h, env.scale, env.cache);
    ctx.save();
    ctx.globalAlpha = h.bg.opacity / 100;
    ctx.drawImage(layer, r.x, r.y, r.w, r.h);
    ctx.restore();
  }
}

export const whole = (p: Painter): Region => ({ x: 0, y: 0, w: p.W, h: p.H });

/** 細線（水平） */
export function hline(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  thick: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, thick);
}

/** 細線（垂直） */
export function vline(
  ctx: Ctx,
  x: number,
  y: number,
  h: number,
  thick: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, thick, h);
}
