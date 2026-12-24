/** 匯出：這一刻的圖片、整段示範的動畫、3D 檔。畫面都由 TermStage 畫。 */
import { throwIfAborted } from '@/core/encode/cancel';
import { safeFileName } from '@/core/files';
import { canvasToBlob } from '@/core/image';
import { exportAnimation } from '@/core/timeline';
import { encodeMovie, findMoviePlan } from '@/core/video';
import type { ExportContext, ExportOutput, ExportSettings } from '@/ui';
import { DEMOS } from './demos';
import { BACKDROP } from './kit';
import type { ModelDoc } from './model';
import { lengthOf, type TermStage } from './stage';
import { S } from './strings';
import { termOf } from './terms';

export const isMoving = (format: string): boolean =>
  format === 'gif' || format === 'webp' || format === 'apng' || format === 'mp4';
export const sizeOf = (format: string): { width: number; height: number } =>
  isMoving(format) ? { width: 640, height: 400 } : { width: 1600, height: 1000 };
/** 進度 p（0～1）時，比現在的角度多轉幾度 */
export const turnAt = (d: Pick<ModelDoc, 'move'>, p: number): number =>
  d.move === 'turn' ? p * 360 : d.move === 'sway' ? Math.sin(p * Math.PI * 2) * 18 : 0;

export const fileOf = (id: string): string =>
  safeFileName(`${S.file}_${termOf(id)?.zh ?? id}`, { fallback: S.file, maxLength: 40 });

export async function exportShot(
  stage: TermStage,
  id: string,
  d: ModelDoc,
  now: number,
  set: ExportSettings,
  { signal, onProgress }: ExportContext,
): Promise<ExportOutput> {
  const base = sizeOf(set.format);
  const width = Math.round((base.width * set.scale) / 2) * 2;
  const height = Math.round((base.height * set.scale) / 2) * 2;
  const back = d.backdrop ? BACKDROP : null;
  const name = fileOf(id);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
  const fill = (color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, width, height);
  };
  const duration = lengthOf(DEMOS[id]);
  stage.beginShots();
  try {
    if (!isMoving(set.format)) {
      if (back || set.format === 'jpeg') fill(back ?? '#ffffff');
      stage.shoot(ctx, width, height, now);
      const blob = await canvasToBlob(canvas, `image/${set.format}`, 0.92);
      const ext = set.format === 'jpeg' ? 'jpg' : set.format;
      return { blob, fileName: `${name}.${ext}`, width, height };
    }
    if (set.format === 'mp4') {
      const shape = { width, height, fps: set.fps };
      const plan = await findMoviePlan({
        ...shape,
        audio: null,
        videoCodecs: ['avc1'],
        profiles: ['high', 'main', 'baseline'],
      }).catch(() => null);
      if (!plan) throw new Error('這個瀏覽器不能存 MP4，請改用 GIF、WebP 或 APNG。');
      throwIfAborted(signal);
      const frameCount = Math.round(duration * set.fps);
      const blob = await encodeMovie({
        ...shape,
        plan,
        frameCount,
        signal,
        audio: null,
        keyFrameInterval: set.fps,
        renderFrame: (i: number) => {
          fill(BACKDROP);
          stage.shoot(ctx, width, height, i / set.fps, turnAt(d, i / frameCount));
          return canvas;
        },
        onProgress: (done: number, total: number) => onProgress(done / total),
      });
      return { blob, fileName: `${name}.mp4`, width, height, frames: frameCount, duration };
    }
    const r = await exportAnimation(
      {
        ...base,
        duration,
        loop: true,
        render: (c, t) =>
          stage.shoot(c, c.canvas.width, c.canvas.height, t, turnAt(d, t / duration)),
      },
      {
        format: set.format as 'gif' | 'webp' | 'apng',
        fps: set.fps,
        plays: set.plays,
        scale: set.scale,
        quantize: set.quantize,
        webpQuality: 0.86,
        background: back,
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
    stage.endShots();
  }
}

export async function exportModel(stage: TermStage, id: string): Promise<ExportOutput> {
  /* 讓「匯出中」先畫出來，再開始算 */
  await new Promise((r) => setTimeout(r, 30));
  const bytes = await stage.glb();
  return {
    blob: new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'model/gltf-binary' }),
    fileName: `${fileOf(id)}.glb`,
  };
}
