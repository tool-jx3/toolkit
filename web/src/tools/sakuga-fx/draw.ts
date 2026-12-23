/** 小圖、轉場的示意場景、精靈圖 */
import { zipFiles } from '@/core/files';
import {
  type Cel,
  celPainter,
  celsKey,
  FPS,
  isWipe,
  loops,
  paintCels,
  totalFrames,
} from '@/core/sakugafx';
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

const MAX_SHEET = 8192;
export function sheetPlan(count: number, w: number, h: number, cellWidth: number) {
  const cw = Math.round(cellWidth);
  const ch = Math.max(1, Math.round((cellWidth * h) / w));
  const columns = Math.min(count, Math.max(1, Math.ceil(Math.sqrt((count * ch) / cw))));
  const rows = Math.ceil(count / columns);
  return {
    cw,
    ch,
    columns,
    rows,
    width: columns * cw,
    height: rows * ch,
    tooBig: columns * cw > MAX_SHEET || rows * ch > MAX_SHEET,
  };
}
/** 精靈圖：所有的格子從左到右、從上到下排成一張 PNG，加一份寫著格數與大小的 JSON */
export async function spriteSheet(
  cels: readonly Cel[],
  size: { width: number; height: number },
  cellWidth: number,
  name: string,
): Promise<Blob> {
  const count = totalFrames(cels);
  const p = sheetPlan(count, size.width, size.height, cellWidth);
  if (p.tooBig) throw new Error('排起來太大了，請把每一格的寬度改小。');
  const sheet = document.createElement('canvas');
  sheet.width = p.width;
  sheet.height = p.height;
  const ctx = sheet.getContext('2d');
  if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
  const paint = celPainter(cels, size.width, size.height);
  for (let f = 0; f < count; f++) {
    const x = (f % p.columns) * p.cw;
    const y = Math.floor(f / p.columns) * p.ch;
    ctx.setTransform(p.cw / size.width, 0, 0, p.ch / size.height, x, y);
    /* 每一格只畫在自己的範圍裡 */
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, size.width, size.height);
    ctx.clip();
    paint(ctx, f);
    ctx.restore();
    if (f % 8 === 7) await new Promise((ok) => setTimeout(ok));
  }
  const png = await new Promise<Blob>((ok, no) =>
    sheet.toBlob((b) => (b ? ok(b) : no(new Error('存不成 PNG。'))), 'image/png'),
  );
  const info = {
    image: `${name}.png`,
    frameWidth: p.cw,
    frameHeight: p.ch,
    columns: p.columns,
    rows: p.rows,
    frames: count,
    fps: FPS,
    loop: loops(cels),
    /* 每一格和前一格是不是同一張圖 */
    repeated: Array.from(
      { length: count },
      (_, f) => f > 0 && celsKey(cels, f) === celsKey(cels, f - 1),
    ),
  };
  const zip = zipFiles([
    { name: `${name}.png`, data: new Uint8Array(await png.arrayBuffer()), level: 0 },
    { name: `${name}.json`, data: JSON.stringify(info, null, 2) },
  ]);
  return new Blob([zip], { type: 'application/zip' });
}
