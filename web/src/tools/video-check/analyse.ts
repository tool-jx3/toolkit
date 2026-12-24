/** 看完一支影片：每一格的數字、聲音、編碼 */
import { createVideoGrabber } from '@/core/video';
import type { Clip } from './clip';
import type { SoundData } from './findings';
import { type Measures, Meter } from './measure';

export interface Analysis {
  measures: Measures;
  sound: SoundData | null;
  codec: string;
  soundCodec: string;
}
const ROUGH_FPS = 8;
const ROUGH_MAX = 2400;

export async function analyse(
  clip: Clip,
  onProgress: (ratio: number) => void,
  signal: AbortSignal,
): Promise<Analysis> {
  let meter = new Meter(clip.width, clip.height);
  const canvas = document.createElement('canvas');
  canvas.width = meter.width;
  canvas.height = meter.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('無法建立畫布');
  ctx.imageSmoothingQuality = 'medium';
  const take = (draw: (c: CanvasRenderingContext2D) => void, time: number) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    draw(ctx);
    meter.add(ctx.getImageData(0, 0, canvas.width, canvas.height).data, time);
  };

  if (clip.draw && clip.starts) {
    let last = performance.now();
    for (const [i, t] of clip.starts.entries()) {
      take((c) => clip.draw!(c, i), t);
      if (performance.now() - last > 24) {
        onProgress(i / clip.starts.length);
        await new Promise((r) => setTimeout(r, 0));
        last = performance.now();
        signal.throwIfAborted();
      }
    }
    return { measures: meter.finish(clip.seconds), sound: null, codec: '', soundCodec: '' };
  }

  let read: Awaited<ReturnType<typeof import('./reader').readMovie>> | null = null;
  try {
    const { readMovie } = await import('./reader');
    read = await readMovie(clip.blob!, take, onProgress, signal);
  } catch (e) {
    signal.throwIfAborted();
    /* 讀不了檔案的結構：瀏覽器播得出來就改用跳的看 */
    console.warn('video-check: 改用跳的看', e);
  }
  if (read?.frames)
    return {
      measures: meter.finish(read.end),
      sound: read.sound,
      codec: read.codec,
      soundCodec: read.soundCodec,
    };
  meter = new Meter(clip.width, clip.height);
  const count = Math.max(2, Math.min(ROUGH_MAX, Math.floor(clip.seconds * ROUGH_FPS)));
  const grabber = createVideoGrabber(clip.url!);
  try {
    for (let i = 0; i < count; i++) {
      const t = (i * clip.seconds) / count;
      await grabber.frameAt(
        t,
        (v) => take((c) => c.drawImage(v, 0, 0, canvas.width, canvas.height), t),
        { signal },
      );
      onProgress(i / count);
    }
  } finally {
    grabber.close();
  }
  return {
    measures: meter.finish(clip.seconds, true),
    sound: read?.sound ?? null,
    codec: read?.codec ?? '',
    soundCodec: read?.soundCodec ?? '',
  };
}
