/** 匯出：這個角度的圖片與動畫、道具卡裡的圖、3D 檔。畫面都由 GemEngine 畫。 */
import { throwIfAborted } from '@/core/encode/cancel';
import { safeFileName } from '@/core/files';
import { canvasToBlob } from '@/core/image';
import { exportAnimation } from '@/core/timeline';
import { encodeMovie, findMoviePlan } from '@/core/video';
import type { ExportContext, ExportOutput, ExportSettings } from '@/ui';
import { CARD_IMAGE } from './card';
import type { GemEngine } from './engine';
import { aspectOf, type GardenDoc, sceneOf } from './model';
import { lease } from './session';
import { S } from './strings';

const STILL = 1600;
const MOVING = 640;
export const MAX_SIDE = 4096;

export const isMoving = (format: string): boolean =>
  format === 'gif' || format === 'webp' || format === 'apng' || format === 'mp4';
export function viewSize(
  d: Pick<GardenDoc, 'aspect'>,
  format: string,
): { width: number; height: number } {
  const a = aspectOf(d.aspect);
  const long = isMoving(format) ? MOVING : STILL;
  return a >= 1
    ? { width: long, height: Math.round(long / a) }
    : { width: Math.round(long * a), height: long };
}
export const baseName = (d: GardenDoc): string =>
  safeFileName(d.gem.name.trim() || S.file, { fallback: S.file, maxLength: 40 });

function page(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
  return { canvas, ctx };
}
/** 第 p 輪（0～1）比現在的角度多轉幾度；頭尾接得起來 */
export const turnAt = (d: Pick<GardenDoc, 'move'>, p: number): number =>
  d.move === 'turn'
    ? p * 360
    : d.move === 'sway'
      ? Math.sin(p * Math.PI * 2) * 22
      : d.move === 'grow'
        ? (easeOut(p) - 1) * 80
        : 0;
/** 「長出來」：前面四分之三長大，後面停著給人看 */
const easeOut = (p: number): number => 1 - (1 - Math.min(1, p / 0.75)) ** 2.4;
export const growthAt = (d: Pick<GardenDoc, 'move'>, p: number): number =>
  d.move === 'grow' ? 0.03 + 0.97 * easeOut(p) : 1;

/** 拍完把引擎還給預覽（預覽的下一格會自己調回大小） */
function posed<T>(e: GemEngine, d: GardenDoc, run: () => T): T {
  e.setLook(d.gem.look);
  e.setScene(sceneOf(d));
  e.setGrowth(1);
  e.setBurst(0);
  return run();
}

/** 道具卡裡的圖：不要場景，兩倍大 */
export function shootCard(e: GemEngine, d: GardenDoc): HTMLCanvasElement {
  const box = CARD_IMAGE[d.card];
  const { canvas, ctx } = page(box.w * 2, box.h * 2);
  posed(e, d, () => {
    e.setScene({ ...sceneOf(d), stage: 'none', drift: 'none', back: box.back });
    e.shoot(ctx, box.w * 2, box.h * 2, 0.12);
    e.setScene(sceneOf(d));
  });
  return canvas;
}

export async function exportView(
  e: GemEngine,
  d: GardenDoc,
  set: ExportSettings,
  { signal, onProgress }: ExportContext,
): Promise<ExportOutput> {
  const base = viewSize(d, set.format);
  const width = Math.round(base.width * set.scale);
  const height = Math.round(base.height * set.scale);
  if (Math.max(width, height) > MAX_SIDE)
    throw new Error(`單邊最多 ${MAX_SIDE} px，請把尺寸縮小。`);
  /* 不透明的格式一定要有底色 */
  const solid = set.format === 'jpeg' || set.format === 'mp4';
  const doc: GardenDoc =
    solid && !d.backdrop ? { ...d, backdrop: true, back1: '#ffffff', back2: '#ffffff' } : d;
  const draw = (
    ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
    w: number,
    h: number,
    p: number,
    turn: number,
  ) => {
    if (isMoving(set.format)) e.setGrowth(growthAt(doc, p), true);
    e.shoot(ctx, w, h, p, turn);
  };
  lease.busy = true;
  try {
    posed(e, doc, () => undefined);
    if (!isMoving(set.format)) {
      const { canvas, ctx } = page(width, height);
      draw(ctx, width, height, 0.12, 0);
      const blob = await canvasToBlob(canvas, `image/${set.format}`, 0.93);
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
          draw(ctx, size.width, size.height, p, turnAt(d, p));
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
          draw(ctx, ctx.canvas.width, ctx.canvas.height, p, turnAt(d, p));
        },
      },
      {
        format: set.format as 'gif' | 'webp' | 'apng',
        fps: set.fps,
        plays: set.plays,
        scale: set.scale,
        quantize: set.quantize,
        webpQuality: 0.88,
        background: null,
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
    lease.busy = false;
    e.setScene(sceneOf(d));
  }
}

export async function exportModel(d: GardenDoc, format: string): Promise<ExportOutput> {
  const [{ gemGlb }, { gemStl }] = await Promise.all([import('./glb'), import('./stl')]);
  const size = [{ label: '高度', value: `${d.mm} mm` }];
  if (format === 'stl')
    return {
      blob: new Blob([gemStl(d.gem.look, d.mm)], { type: 'model/stl' }),
      fileName: `${baseName(d)}.stl`,
      details: size,
    };
  const bytes = await gemGlb(d.gem.look, d.mm);
  return {
    blob: new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'model/gltf-binary' }),
    fileName: `${baseName(d)}.glb`,
    details: size,
  };
}
