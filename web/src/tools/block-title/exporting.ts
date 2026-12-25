/** 匯出：圖片、向量圖、每一段分開的圖、動畫、3D 模型。 */

import { throwIfAborted } from '@/core/encode/cancel';
import { safeFileName, zipFiles } from '@/core/files';
import { canvasToBlob } from '@/core/image';
import { exportAnimation } from '@/core/timeline';
import { encodeMovie, findMoviePlan } from '@/core/video';
import type { ExportContext, ExportOutput, ExportSettings } from '@/ui';
import type { MakeSpin } from '@/ui/SpinPageButton';
import { ratioOf } from './camera';
import { layerName } from './layerName';
import { type TitleDoc, tool } from './model';
import { loops, poseAt } from './motion';
import { lease, type Studio, shown } from './session';
import { S } from './strings';
import { titleSvg } from './svg';

const STILL = 2048;
const MOVING = 800;
export const MAX_SIDE = 8192;

export const isMoving = (format: string): boolean =>
  ['gif', 'webp', 'apng', 'mp4'].includes(format);
/** 不看尺寸的格式 */
export const isShape = (format: string): boolean => format === 'svg' || format === 'glb';
export const keepsAlpha = (format: string): boolean => format !== 'jpeg' && format !== 'mp4';
export function sizeOf(ratio: number, format: string): { width: number; height: number } {
  const long = isMoving(format) ? MOVING : STILL;
  return ratio >= 1
    ? { width: long, height: Math.max(2, Math.round(long / ratio)) }
    : { width: Math.max(2, Math.round(long * ratio)), height: long };
}
export function baseName(d: Pick<TitleDoc, 'name' | 'layers'>): string {
  const text = d.layers.find((l) => l.kind === 'text' && !l.hidden && l.text.trim())?.text;
  return safeFileName(d.name.trim() || text?.trim() || S.name, {
    fallback: S.name,
    maxLength: 40,
  });
}
function page(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('這個瀏覽器沒辦法建立這麼大的畫布，請把尺寸縮小。');
  return { canvas, ctx };
}
const pause = () => new Promise((r) => setTimeout(r, 0));

export async function exportTitle(
  { stage, redraw }: Studio,
  set: ExportSettings,
  { signal, onProgress }: ExportContext,
): Promise<ExportOutput> {
  /* 字型、圖片還在讀就等一下 */
  for (let i = 0; i < 200 && shown.busy; i++) {
    await new Promise((r) => setTimeout(r, 50));
    throwIfAborted(signal);
  }
  const d = tool.now();
  const { built } = shown;
  if (!built?.pieces.length) throw new Error('還沒有字或圖案可以存。');
  const name = baseName(d);
  const moving = isMoving(set.format);
  const { frame, eye } = stage.viewOf(d, moving);
  const base = sizeOf(ratioOf(frame), set.format);
  const width = Math.round(base.width * set.scale);
  const height = Math.round(base.height * set.scale);
  if (set.format === 'svg') {
    const blob = new Blob([titleSvg(built, d, eye, frame)], { type: 'image/svg+xml' });
    return { blob, fileName: `${name}.svg` };
  }
  if (set.format === 'glb') {
    const { titleGlb } = await import('./glb');
    return { blob: await titleGlb(built), fileName: `${name}.glb` };
  }
  if (Math.max(width, height) > MAX_SIDE)
    throw new Error(`單邊最多 ${MAX_SIDE} px，請把尺寸縮小。`);
  const full = keepsAlpha(set.format) ? d : { ...d, back: true };
  lease.busy = true;
  try {
    if (!moving) {
      const { canvas, ctx } = page(width, height);
      if (set.format === 'layers') {
        const files: { name: string; data: Uint8Array }[] = [];
        const shownLayers = d.layers.filter((l) => built.pieces.some((p) => p.layer === l.id));
        const add = async (file: string) => {
          const blob = await canvasToBlob(canvas, 'image/png');
          files.push({ name: `${file}.png`, data: new Uint8Array(await blob.arrayBuffer()) });
        };
        for (const [i, l] of shownLayers.entries()) {
          stage.shoot(ctx, width, height, d, { frame, only: l.id, bare: true });
          await add(`${i + 1}-${safeFileName(layerName(l), { fallback: '圖層', maxLength: 20 })}`);
          onProgress((i + 1) / (shownLayers.length + 1));
          await pause();
          throwIfAborted(signal);
        }
        stage.shoot(ctx, width, height, d, { frame });
        await add('全部');
        const zip = zipFiles(files, { level: 0 });
        return { blob: new Blob([zip], { type: 'application/zip' }), fileName: `${name}.zip` };
      }
      stage.shoot(ctx, width, height, full, { frame });
      const blob = await canvasToBlob(canvas, `image/${set.format}`, 0.94);
      return {
        blob,
        fileName: `${name}.${set.format === 'jpeg' ? 'jpg' : set.format}`,
        width,
        height,
      };
    }
    const paint = (
      ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
      p: number,
    ) => {
      stage.shoot(ctx, ctx.canvas.width, ctx.canvas.height, full, {
        frame,
        pose: poseAt(d.move, p),
      });
    };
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
        renderFrame: async (i: number) => {
          paint(ctx, i / frameCount);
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
    const r = await exportAnimation(
      {
        ...base,
        duration: d.seconds,
        loop: loops(d.move),
        render: (ctx, t) => paint(ctx, t / d.seconds),
      },
      {
        format: set.format as 'gif' | 'webp' | 'apng',
        fps: set.fps,
        plays: set.plays,
        scale: set.scale,
        quantize: set.quantize,
        webpQuality: 0.92,
        background: d.back ? d.backColor : null,
        fileName: name,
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
    lease.busy = false;
    redraw();
  }
}

/** 可以轉的網頁：不管選哪種動法，都繞一圈 */
export async function spinAround({ stage, redraw }: Studio, make: MakeSpin) {
  const d = { ...tool.now(), move: 'spin' as const };
  if (!shown.built?.pieces.length) throw new Error('還沒有字或圖案可以存。');
  const { frame } = stage.viewOf(d, true);
  lease.busy = true;
  try {
    return await make({
      size: sizeOf(ratioOf(frame), 'webp'),
      page: d.back ? d.backColor : null,
      draw: (ctx, w, h, turn) => {
        stage.shoot(ctx, w, h, d, { frame, pose: poseAt('spin', (360 - turn) / 360) });
      },
    });
  } finally {
    lease.busy = false;
    redraw();
  }
}
