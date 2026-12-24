/** 匯出（規格 1.6）：動圖、影片、停住的一格 */
import { loadAssetBitmaps } from '@/core/assets';
import { throwIfAborted } from '@/core/encode/cancel';
import { safeFileName } from '@/core/files';
import { canvasToBlob, makeCanvas } from '@/core/image';
import { exportAnimation } from '@/core/timeline';
import { encodeMovie, findMoviePlan } from '@/core/video';
import type { ExportContext, ExportOutput, ExportSettings } from '@/ui';
import { ctxOf } from './area';
import { Engine, type Media, type Pic } from './engine';
import { loadFilms } from './films';
import { assets, type CineDoc, imageIds } from './model';
import { sampleArt } from './sampleArt';
import { S } from './strings';

/** 匯出要的東西全部準備好（預覽還沒載完也沒關係） */
async function prepare(d: CineDoc): Promise<{ engine: Engine; media: Media }> {
  const ids = imageIds(d).filter((v): v is string => !!v);
  const pictures = await loadAssetBitmaps(assets, ids);
  const image: Pic | undefined = d.image ? pictures.get(d.image.id) : sampleArt(d.sample);
  if (!image) throw new Error('圖片還沒讀好，請重新放一次。');
  return { engine: new Engine(image), media: { pictures, films: await loadFilms(d) } };
}
export async function exportCine(
  d: CineDoc,
  still: number,
  set: ExportSettings,
  { signal, onProgress }: ExportContext,
): Promise<ExportOutput> {
  const { engine, media } = await prepare(d);
  throwIfAborted(signal);
  const { width: W, height: H } = engine.image;
  const name = safeFileName(d.image?.name.replace(/\.[^.]+$/, '') || S.name, {
    fallback: S.name,
    maxLength: 40,
  });
  const w = Math.max(2, Math.round(W * set.scale));
  const h = Math.max(2, Math.round(H * set.scale));
  if (set.format === 'png') {
    const c = makeCanvas(w, h) as HTMLCanvasElement;
    engine.draw(ctxOf(c), d, media, still, w, h);
    return {
      blob: await canvasToBlob(c, 'image/png'),
      fileName: `${name}.png`,
      width: w,
      height: h,
    };
  }
  if (set.format === 'mp4') {
    /* 影片的寬高要偶數 */
    const size = { width: Math.floor(w / 2) * 2, height: Math.floor(h / 2) * 2 };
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
    const c = makeCanvas(size.width, size.height) as HTMLCanvasElement;
    const g = c.getContext('2d')!;
    const blob = await encodeMovie({
      ...shape,
      plan,
      frameCount,
      signal,
      audio: null,
      keyFrameInterval: set.fps,
      renderFrame: (i: number) => {
        g.fillStyle = '#000';
        g.fillRect(0, 0, size.width, size.height);
        engine.draw(g, d, media, i / set.fps, size.width, size.height);
        return c;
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
      width: W,
      height: H,
      duration: d.seconds,
      loop: true,
      render: (ctx, t) => engine.draw(ctx, d, media, t, ctx.canvas.width, ctx.canvas.height),
    },
    {
      format: set.format as 'gif' | 'webp' | 'apng',
      fps: set.fps,
      plays: set.plays,
      scale: set.scale,
      webpQuality: 0.88,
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
}
