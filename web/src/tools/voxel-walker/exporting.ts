/** 匯出（規格 1.6）：這個畫面的圖與動畫、遊戲用的走路圖。都用整數倍放大，像素才不會糊。 */
import { throwIfAborted } from '@/core/encode/cancel';
import { safeFileName } from '@/core/files';
import { canvasToBlob } from '@/core/image';
import { exportAnimation } from '@/core/timeline';
import { encodeMovie, findMoviePlan } from '@/core/video';
import type { ExportContext, ExportOutput, ExportSettings } from '@/ui';
import type { Char, WalkerDoc } from './model';
import type { Action } from './rig';
import { type Bounds, boundsOf, lengthOf, type Shot, shoot, shotSize } from './scene';
import { S } from './strings';

/** 單邊最大 */
export const MAX_SIDE = 8192;
export const isMoving = (format: string): boolean => !['png', 'jpeg'].includes(format);

const baseName = (d: WalkerDoc) => {
  const name = d.title.trim() || (d.chars.length === 1 && d.chars[0].name.trim()) || S.file;
  return safeFileName(name, { fallback: S.file, maxLength: 40 });
};
function page(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
  return { canvas, ctx };
}
function check(width: number, height: number): void {
  if (Math.max(width, height) > MAX_SIDE)
    throw new Error(`單邊最多 ${MAX_SIDE} px，請把尺寸縮小。`);
}
/** 把像素圖放大貼上去 */
function createStamp(): (
  ctx: Pick<CanvasRenderingContext2D, 'drawImage' | 'imageSmoothingEnabled'>,
  s: Shot,
  x: number,
  y: number,
  w: number,
  h: number,
) => void {
  let small: ReturnType<typeof page> | null = null;
  return (ctx, s, x, y, w, h) => {
    if (!small || small.canvas.width !== s.width || small.canvas.height !== s.height)
      small = page(s.width, s.height);
    small.ctx.putImageData(new ImageData(s.pixels, s.width, s.height), 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(small.canvas, x, y, w, h);
  };
}

export async function exportScene(
  d: WalkerDoc,
  at: number,
  set: ExportSettings,
  { signal, onProgress }: ExportContext,
): Promise<ExportOutput> {
  const r = boundsOf(d);
  const base = shotSize(d, r);
  const [width, height] = [base.width * set.scale, base.height * set.scale];
  check(width, height);
  const back = d.backdrop ? d.back : null;
  const stamp = createStamp();
  const name = baseName(d);
  if (!isMoving(set.format)) {
    const { canvas, ctx } = page(width, height);
    if (back || set.format === 'jpeg') {
      ctx.fillStyle = back ?? '#ffffff';
      ctx.fillRect(0, 0, width, height);
    }
    stamp(ctx, shoot(d, at, r), 0, 0, width, height);
    const blob = await canvasToBlob(canvas, `image/${set.format}`, 0.95);
    return { blob, fileName: `${name}.${set.format === 'jpeg' ? 'jpg' : 'png'}`, width, height };
  }
  const duration = lengthOf(d);
  if (set.format === 'mp4') {
    const size = { width: Math.ceil(width / 2) * 2, height: Math.ceil(height / 2) * 2 };
    const shape = { ...size, fps: set.fps };
    const plan = await findMoviePlan({
      ...shape,
      audio: null,
      videoCodecs: ['avc1'],
      profiles: ['high', 'main', 'baseline'],
    }).catch(() => null);
    if (!plan) throw new Error('這個瀏覽器不能存 MP4，請改用 GIF、WebP 或 APNG。');
    throwIfAborted(signal);
    const frameCount = Math.max(2, Math.round(duration * set.fps));
    const { canvas, ctx } = page(size.width, size.height);
    const blob = await encodeMovie({
      ...shape,
      plan,
      frameCount,
      signal,
      audio: null,
      keyFrameInterval: set.fps,
      renderFrame: (i: number) => {
        ctx.fillStyle = d.back;
        ctx.fillRect(0, 0, size.width, size.height);
        stamp(ctx, shoot(d, i / frameCount, r), 0, 0, width, height);
        return canvas;
      },
      onProgress: (done: number, total: number) => onProgress(done / total),
    });
    return {
      blob,
      fileName: `${name}.mp4`,
      ...size,
      frames: frameCount,
      duration: frameCount / set.fps,
    };
  }
  /* GIF 沒有半透明：影子改成網點 */
  const dots = set.format === 'gif' && !back;
  const out = await exportAnimation(
    {
      ...base,
      duration,
      loop: true,
      /* ctx 已經照倍率放大了，用原本的大小畫 */
      render: (ctx, t) =>
        stamp(
          ctx,
          shoot(d, t / duration, r, undefined, undefined, dots),
          0,
          0,
          base.width,
          base.height,
        ),
    },
    {
      format: set.format as 'gif' | 'webp' | 'apng',
      fps: set.fps,
      plays: set.plays,
      scale: set.scale,
      quantize: set.quantize,
      webpQuality: 0.95,
      background: back,
      fileName: name,
      signal,
      onProgress,
    },
  );
  return {
    blob: out.blob,
    fileName: out.fileName,
    width: out.width,
    height: out.height,
    frames: out.frames,
    duration: out.duration,
  };
}

/* ---------- 走路圖 ---------- */

/** 走路圖的一格：朝哪裡（弧度）、做到哪裡、做什麼 */
export interface Cell {
  heading: number;
  phase: number;
  action: Action;
}
/** 一列一列的格子 */
export function sheetCells(d: WalkerDoc, char: Char): Cell[][] {
  const turn = Math.PI * 2;
  const action = char.action;
  if (d.sheet === 'maker') {
    /* 下、左、右、上；中間那格站著 */
    const step = action === 'run' ? 'run' : 'walk';
    return [0, 0.75, 0.25, 0.5].map((h) => [
      { heading: h * turn, phase: 0, action: step },
      { heading: h * turn, phase: 0, action: 'stand' },
      { heading: h * turn, phase: 0.5, action: step },
    ]);
  }
  const rows =
    d.sheet === 'single'
      ? [(d.heading / 360) * turn]
      : Array.from({ length: d.sheetDirs }, (_, i) => (i / d.sheetDirs) * turn);
  return rows.map((heading) =>
    Array.from({ length: d.sheetFrames }, (_, i) => ({
      heading,
      phase: i / d.sheetFrames,
      action,
    })),
  );
}
function sheetDoc(d: WalkerDoc, char: Char, action: Action): WalkerDoc {
  return { ...d, chars: [{ ...char, action }], form: 'row', turn: 'still' };
}
/** 每一格一樣大：蓋得住每個方向、每個動作 */
export function sheetBounds(d: WalkerDoc, char: Char): Bounds {
  const cells = sheetCells(d, char);
  const heads = cells.map((r) => r[0].heading);
  const out: Bounds = { left: -1, right: 1, top: -1, bottom: 1 };
  for (const action of new Set(cells.flat().map((c) => c.action))) {
    const b = boundsOf(sheetDoc(d, char, action), 0, heads);
    out.left = Math.min(out.left, b.left);
    out.right = Math.max(out.right, b.right);
    out.top = Math.min(out.top, b.top);
    out.bottom = Math.max(out.bottom, b.bottom);
  }
  /* 左右一樣寬，腳下的點才會在正中間 */
  const half = Math.max(-out.left, out.right);
  return { ...out, left: -half, right: half };
}
export function sheetSize(d: WalkerDoc, char: Char) {
  const cells = sheetCells(d, char);
  const cell = shotSize(d, sheetBounds(d, char));
  const cols = cells[0].length;
  const rows = cells.length;
  return {
    cols,
    rows,
    cell: { width: cell.width * d.sheetZoom, height: cell.height * d.sheetZoom },
    width: cell.width * d.sheetZoom * cols,
    height: cell.height * d.sheetZoom * rows,
  };
}
export function drawSheet(ctx: CanvasRenderingContext2D, d: WalkerDoc, char: Char): void {
  const { cell } = sheetSize(d, char);
  const r = sheetBounds(d, char);
  const stamp = createStamp();
  sheetCells(d, char).forEach((row, j) => {
    row.forEach((c, i) => {
      const shot = shoot(sheetDoc(d, char, c.action), 0, r, 0, c.heading, false, c.phase);
      stamp(ctx, shot, i * cell.width, j * cell.height, cell.width, cell.height);
    });
  });
}
export async function exportSheet(d: WalkerDoc, char: Char): Promise<ExportOutput> {
  const size = sheetSize(d, char);
  check(size.width, size.height);
  const { canvas, ctx } = page(size.width, size.height);
  drawSheet(ctx, d, char);
  const blob = await canvasToBlob(canvas, 'image/png');
  const name = safeFileName(char.name.trim() || S.file, { fallback: S.file, maxLength: 40 });
  return {
    blob,
    /* RPG Maker 靠檔名開頭的 $ 認出「一張圖一個角色」 */
    fileName: d.sheet === 'maker' ? `$${name}.png` : `${name}_${size.cols}x${size.rows}.png`,
    width: size.width,
    height: size.height,
    details: [
      {
        label: '格子',
        value: `${size.cols} × ${size.rows}，每格 ${size.cell.width} × ${size.cell.height} px`,
      },
    ],
  };
}
