/** 匯出（規格 1.7）：這個角度的圖片與動畫、俯視地圖、3D 檔。畫面都由 RoomStage 畫。 */

import { throwIfAborted } from '@/core/encode/cancel';
import { safeFileName } from '@/core/files';
import { canvasToBlob } from '@/core/image';
import { exportAnimation } from '@/core/timeline';
import { encodeMovie, findMoviePlan } from '@/core/video';
import type { ExportContext, ExportOutput, ExportSettings } from '@/ui';
import type { MakeSpin } from '@/ui/SpinPageButton';
import { mapGrid } from './layout';
import { aspectOf, type RoomDoc } from './model';
import { type RoomStage, skyColor } from './stage';
import { S } from './strings';

/** 100% 的長邊 */
const STILL = 1600;
const MOVING = 640;
/** 單邊最大（顯示卡的畫布上限以內） */
export const MAX_SIDE = 4096;

export const isMoving = (format: string): boolean =>
  format === 'gif' || format === 'webp' || format === 'apng' || format === 'mp4';
export function viewSize(
  d: Pick<RoomDoc, 'aspect'>,
  format: string,
): { width: number; height: number } {
  const a = aspectOf(d.aspect);
  const long = isMoving(format) ? MOVING : STILL;
  return a >= 1
    ? { width: long, height: Math.round(long / a) }
    : { width: Math.round(long * a), height: long };
}
export function mapSize(d: Pick<RoomDoc, 'w' | 'd' | 'h' | 'mapUnit' | 'mapWalls' | 'mapCell'>): {
  width: number;
  height: number;
} {
  const { cols, rows, margin } = mapGrid(d);
  return { width: (cols + margin * 2) * d.mapCell, height: (rows + margin * 2) * d.mapCell };
}

const baseName = (d: RoomDoc) =>
  safeFileName(d.title.trim() || S.file, { fallback: S.file, maxLength: 40 });

function page(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
  return { canvas, ctx };
}
function fill(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}

/** 第 p 輪（0～1）比現在的角度多轉幾度 */
export const turnAt = (d: Pick<RoomDoc, 'move'>, p: number): number =>
  d.move === 'turn' ? p * 360 : d.move === 'sway' ? Math.sin(p * Math.PI * 2) * 16 : 0;

export async function exportView(
  stage: RoomStage,
  d: RoomDoc,
  set: ExportSettings,
  { signal, onProgress }: ExportContext,
): Promise<ExportOutput> {
  const base = viewSize(d, set.format);
  const width = Math.round(base.width * set.scale);
  const height = Math.round(base.height * set.scale);
  if (Math.max(width, height) > MAX_SIDE)
    throw new Error(`單邊最多 ${MAX_SIDE} px，請把尺寸縮小。`);
  const back = d.backdrop ? skyColor(d) : null;
  stage.beginShots();
  try {
    if (!isMoving(set.format)) {
      const { canvas, ctx } = page(width, height);
      if (set.format === 'jpeg') fill(ctx, back ?? '#ffffff');
      else if (back) fill(ctx, back);
      stage.shoot(ctx, width, height, 0.12);
      const blob = await canvasToBlob(canvas, `image/${set.format}`, 0.92);
      const ext = set.format === 'jpeg' ? 'jpg' : set.format;
      return { blob, fileName: `${baseName(d)}.${ext}`, width, height };
    }
    if (set.format === 'mp4') {
      const size = { width: Math.floor(width / 2) * 2, height: Math.floor(height / 2) * 2 };
      const shape = { ...size, fps: set.fps };
      const plan = await findMoviePlan({
        ...shape,
        audio: null,
        videoCodecs: ['avc1'],
        profiles: ['high', 'main', 'baseline'],
      }).catch(() => null);
      if (!plan) throw new Error('這個瀏覽器不能存 MP4，請改用 GIF、WebP 或 APNG。');
      throwIfAborted(signal);
      const frameCount = Math.max(2, Math.round(d.seconds * set.fps));
      const { canvas, ctx } = page(size.width, size.height);
      const blob = await encodeMovie({
        ...shape,
        plan,
        frameCount,
        signal,
        audio: null,
        keyFrameInterval: set.fps,
        renderFrame: (i: number) => {
          const p = i / frameCount;
          fill(ctx, skyColor(d));
          stage.shoot(ctx, size.width, size.height, p, turnAt(d, p));
          return canvas;
        },
        onProgress: (done: number, total: number) => onProgress(done / total),
      });
      return {
        blob,
        fileName: `${baseName(d)}.mp4`,
        ...size,
        frames: frameCount,
        duration: frameCount / set.fps,
      };
    }
    const r = await exportAnimation(
      {
        ...base,
        duration: d.seconds,
        loop: true,
        render: (ctx, t) => {
          const p = t / d.seconds;
          stage.shoot(ctx, ctx.canvas.width, ctx.canvas.height, p, turnAt(d, p));
        },
      },
      {
        format: set.format as 'gif' | 'webp' | 'apng',
        fps: set.fps,
        plays: set.plays,
        scale: set.scale,
        quantize: set.quantize,
        webpQuality: 0.86,
        background: back,
        fileName: baseName(d),
        signal,
        onProgress,
      },
    );
    return {
      blob: r.blob,
      fileName: r.fileName,
      width: r.width,
      height: r.height,
      frames: r.frames,
      duration: r.duration,
    };
  } finally {
    stage.endShots();
  }
}

/** 可以轉的網頁：從現在的角度繞一圈 */
export async function spinAround(stage: RoomStage, d: RoomDoc, make: MakeSpin) {
  const back = d.backdrop ? skyColor(d) : null;
  stage.beginShots();
  try {
    return await make({
      size: viewSize(d, 'webp'),
      page: back,
      draw: (ctx, w, h, turn) => {
        if (back) fill(ctx, back);
        stage.shoot(ctx, w, h, 0.12, -turn);
      },
    });
  } finally {
    stage.endShots();
  }
}

export async function exportMap(
  stage: RoomStage,
  d: RoomDoc,
  format: string,
): Promise<ExportOutput> {
  const { width, height } = mapSize(d);
  if (Math.max(width, height) > MAX_SIDE)
    throw new Error(`單邊最多 ${MAX_SIDE} px，請把每格的大小調小。`);
  const { canvas, ctx } = page(width, height);
  if (format === 'jpeg') fill(ctx, skyColor(d));
  stage.beginShots();
  try {
    stage.shootMap(ctx, width, height);
  } finally {
    stage.endShots();
  }
  const { cols, rows, margin } = mapGrid(d);
  if (d.mapGrid) {
    const m = margin * d.mapCell;
    ctx.strokeStyle = d.mapGridColor;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = Math.max(1, Math.round(d.mapCell / 45));
    ctx.beginPath();
    /* 奇數寬的線放在像素正中間才不會糊掉 */
    const half = ctx.lineWidth / 2;
    const shift = ctx.lineWidth % 2 ? 0.5 : 0;
    const at = (v: number, max: number) => Math.min(max - half, Math.max(half, v + shift));
    for (let i = 0; i <= cols; i++) {
      const x = at(m + i * d.mapCell, width);
      ctx.moveTo(x, m);
      ctx.lineTo(x, height - m);
    }
    for (let i = 0; i <= rows; i++) {
      const y = at(m + i * d.mapCell, height);
      ctx.moveTo(m, y);
      ctx.lineTo(width - m, y);
    }
    ctx.stroke();
  }
  const blob = await canvasToBlob(canvas, `image/${format}`, 0.92);
  return {
    blob,
    fileName: `${baseName(d)}_俯視.${format === 'jpeg' ? 'jpg' : format}`,
    width,
    height,
    details: [
      {
        label: '格子',
        value: `${cols + margin * 2} × ${rows + margin * 2}，每格 ${d.mapCell} px`,
      },
    ],
  };
}

export async function exportModel(stage: RoomStage, d: RoomDoc): Promise<ExportOutput> {
  /* 讓「匯出中」先畫出來，再開始算 */
  await new Promise((r) => setTimeout(r, 30));
  const bytes = await stage.glb();
  return {
    blob: new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'model/gltf-binary' }),
    fileName: `${baseName(d)}.glb`,
    details: [{ label: '大小', value: `${d.w} × ${d.d} × ${d.h} 公尺` }],
  };
}
