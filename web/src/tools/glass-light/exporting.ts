/** 匯出：圖片（可以透明）與動畫。 */
import { throwIfAborted } from '@/core/encode/cancel';
import { safeFileName } from '@/core/files';
import { canvasToBlob } from '@/core/image';
import { exportAnimation } from '@/core/timeline';
import { encodeMovie, findMoviePlan } from '@/core/video';
import type { ExportContext, ExportOutput, ExportSettings } from '@/ui';
import { buildScene, camOf } from './build';
import { aspectOf, type GlassDoc, tool } from './model';
import type { Cam, Scene } from './scene';
import { lease, release, type Studio } from './session';
import { S } from './strings';

const STILL = 1920;
const MOVING = 560;
export const MAX_SIDE = 4096;
export type Ground = 'full' | 'glass' | 'shadow';

export const isMoving = (format: string): boolean =>
  format === 'gif' || format === 'webp' || format === 'apng' || format === 'mp4';
/** 哪些格式留得住透明 */
export const keepsAlpha = (format: string): boolean => format !== 'jpeg' && format !== 'mp4';
export function viewSize(
  d: Pick<GlassDoc, 'aspect'>,
  format: string,
): { width: number; height: number } {
  const a = aspectOf(d.aspect);
  const long = isMoving(format) ? MOVING : STILL;
  return a >= 1
    ? { width: long, height: Math.round(long / a) }
    : { width: Math.round(long * a), height: long };
}
export const baseName = (d: Pick<GlassDoc, 'title'>): string =>
  safeFileName(d.title.trim() || S.name, { fallback: S.name, maxLength: 40 });

/** 動畫走到 p（0～1）時的場景與鏡頭；頭尾接得起來 */
export function sceneAt(d: GlassDoc, p: number): { scene: Scene; cam: Cam } {
  const wave = Math.sin(p * Math.PI * 2);
  return {
    scene: buildScene(d, {
      clock: d.move === 'drink' || d.move === 'around' || d.move === 'sway' ? p : 0,
      moving: true,
      sunTurn: d.move === 'sun' ? wave * 46 : 0,
    }),
    cam: camOf(d, d.move === 'around' ? p * 360 : d.move === 'sway' ? wave * 22 : 0),
  };
}

function page(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
  return { canvas, ctx };
}
const ALPHA = { full: 0, glass: 1, shadow: 2 } as const;

export async function exportView(
  studio: Studio,
  d: GlassDoc,
  set: ExportSettings,
  ground: Ground,
  { signal, onProgress }: ExportContext,
): Promise<ExportOutput> {
  const base = viewSize(d, set.format);
  const width = Math.round(base.width * set.scale);
  const height = Math.round(base.height * set.scale);
  if (Math.max(width, height) > MAX_SIDE)
    throw new Error(`單邊最多 ${MAX_SIDE} px，請把尺寸縮小。`);
  const { engine } = studio;
  const alpha = keepsAlpha(set.format) ? ALPHA[ground] : 0;
  await studio.ready();
  lease.busy = true;
  try {
    if (!isMoving(set.format)) {
      const { canvas, ctx } = page(width, height);
      engine.setScene(buildScene(d));
      await engine.shoot(ctx, width, height, camOf(d), {
        samples: d.quality,
        alpha,
        signal,
        onProgress,
      });
      const blob = await canvasToBlob(canvas, `image/${set.format}`, 0.94);
      const ext = set.format === 'jpeg' ? 'jpg' : set.format;
      return { blob, fileName: `${baseName(d)}.${ext}`, width, height };
    }
    /* 動畫：每一格少一點，動起來看不出來 */
    const samples = Math.max(8, Math.round(d.quality / 5));
    const paint = async (
      ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
      p: number,
    ) => {
      const { scene, cam } = sceneAt(d, p);
      engine.setScene(scene);
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      await engine.shoot(ctx, ctx.canvas.width, ctx.canvas.height, cam, { samples, alpha, signal });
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
          await paint(ctx, i / frameCount);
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
        render: (ctx, t) => paint(ctx, t / d.seconds),
      },
      {
        format: set.format as 'gif' | 'webp' | 'apng',
        fps: set.fps,
        plays: set.plays,
        scale: set.scale,
        quantize: set.quantize,
        webpQuality: 0.9,
        background: alpha ? null : '#000000',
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
    release();
    engine.setScene(buildScene(tool.now()));
    studio.redraw();
  }
}
