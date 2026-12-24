/** 小圖、轉場的示意場景 */
import { type Cel, isWipe, paintCels } from '@/core/sakugafx';
import { coverOf } from './model';

export const THUMB = { width: 192, height: 108 };
type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** 示意的場景：白天與晚上的山丘 */
function hills(ctx: Ctx, w: number, h: number, night: boolean): void {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, night ? '#121634' : '#6fb3e6');
  sky.addColorStop(1, night ? '#3d3a6e' : '#e4f2f4');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = night ? '#f3ecc4' : '#fff6cf';
  ctx.beginPath();
  ctx.arc(w * (night ? 0.76 : 0.24), h * 0.26, Math.min(w, h) * 0.09, 0, Math.PI * 2);
  ctx.fill();
  const ridge = (top: number, tall: number, shift: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let i = 0; i <= 40; i++)
      ctx.lineTo((w * i) / 40, h * (top - tall * Math.sin((i / 40) * 5.2 + shift)));
    ctx.lineTo(w, h);
    ctx.fill();
  };
  ridge(0.68, 0.09, night ? 2.2 : 0.4, night ? '#272a55' : '#8fbf8a');
  ridge(0.82, 0.06, night ? 0.3 : 3, night ? '#181b3c' : '#5f9a68');
}
/** 蓋住的那幾格中間換場景 */
export function paintScenes(ctx: Ctx, cels: readonly Cel[], f: number, w: number, h: number): void {
  const cover = coverOf(cels);
  if (cover) hills(ctx, w, h, f >= Math.ceil((cover[0] + cover[1]) / 2));
}
/** 小圖：深色底；轉場墊著場景才看得出在做什麼 */
export function paintThumb(ctx: CanvasRenderingContext2D, cels: readonly Cel[], f: number): void {
  const { width: w, height: h } = THUMB;
  ctx.fillStyle = '#26232f';
  ctx.fillRect(0, 0, w, h);
  if (cels.some((c) => isWipe(c.recipe.effect))) paintScenes(ctx, cels, f, w, h);
  paintCels(ctx, cels, f, w, h);
}
export function posterOf(cels: readonly Cel[], frame: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = THUMB.width;
  canvas.height = THUMB.height;
  const ctx = canvas.getContext('2d');
  if (ctx) paintThumb(ctx, cels, frame);
  return canvas;
}
