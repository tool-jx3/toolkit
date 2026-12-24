/** 一支影片的來源：真的影片、會動的圖、程式畫的範例，後面都用同一種方式播放和取畫面 */
import { animationBitmaps, animationTimeline, decodeAnimatedImage } from '@/core/decode';
import { detectImageType } from '@/core/image';
import { createVideoGrabber, drawVideoFrame, fitWithin, probeVideo } from '@/core/video';
import { frameAt } from './measure';
import { drawSample } from './sample';
import { SAMPLE } from './sampleInfo';

type Ctx = CanvasRenderingContext2D;
export interface Clip {
  width: number;
  height: number;
  seconds: number;
  /** 影片：給 <video> 的網址與原檔 */
  url?: string;
  blob?: Blob;
  /** 會動的圖與範例：每一格開始的時間，和畫某一格 */
  starts?: Float64Array;
  draw?: (ctx: Ctx, index: number) => void;
}

export function sampleClip(): Clip {
  const { width, height, fps, frames } = SAMPLE;
  return {
    width,
    height,
    seconds: frames / fps,
    starts: Float64Array.from({ length: frames }, (_, i) => i / fps),
    draw(ctx, i) {
      ctx.save();
      ctx.scale(ctx.canvas.width / width, ctx.canvas.height / height);
      drawSample(ctx, i);
      ctx.restore();
    },
  };
}

/** 圖檔一次全部解開很佔記憶體：太大的先擋下來 */
const MAX_PIXELS = 400_000_000;
export async function openClip(file: File): Promise<Clip> {
  const head = new Uint8Array(await file.slice(0, 64).arrayBuffer());
  if (!detectImageType(head)) {
    const url = URL.createObjectURL(file);
    try {
      const info = await probeVideo(url);
      return { width: info.width, height: info.height, seconds: info.duration, url, blob: file };
    } catch (e) {
      URL.revokeObjectURL(url);
      throw e;
    }
  }
  const anim = await decodeAnimatedImage(file, { maxFrames: 1500 });
  const { width, height, frames } = anim;
  if (frames.length < 2) throw new Error('這是不會動的圖。請放影片，或會動的 GIF、APNG、WebP。');
  if (width * height * frames.length > MAX_PIXELS)
    throw new Error('這張動圖太大了，瀏覽器放不下。請先縮小尺寸或減少格數。');
  const { starts, total } = animationTimeline(frames.map((f) => f.delayMs));
  const bitmaps = await animationBitmaps(anim);
  return {
    width,
    height,
    seconds: total / 1000,
    starts: Float64Array.from(starts, (t) => t / 1000),
    draw(ctx, i) {
      const { width: w, height: h } = ctx.canvas;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(bitmaps[i]!, 0, 0, w, h);
    },
  };
}

const sheet = (w: number, h: number): Ctx => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('無法建立畫布');
  ctx.imageSmoothingQuality = 'high';
  return ctx;
};
/** 依序取幾個時間的畫面（長邊最多 maxSide） */
export async function takeFrames(
  clip: Clip,
  times: readonly number[],
  maxSide: number,
  use: (canvas: HTMLCanvasElement, i: number) => void | Promise<void>,
  signal?: AbortSignal,
): Promise<void> {
  const size = fitWithin(clip.width, clip.height, maxSide, maxSide);
  if (clip.draw && clip.starts) {
    for (const [i, t] of times.entries()) {
      signal?.throwIfAborted();
      const ctx = sheet(size.width, size.height);
      clip.draw(ctx, frameAt(clip.starts, t));
      await use(ctx.canvas, i);
    }
    return;
  }
  const grabber = createVideoGrabber(clip.url!);
  try {
    for (const [i, t] of times.entries()) {
      const ctx = sheet(size.width, size.height);
      await grabber.frameAt(t, (v) => drawVideoFrame(ctx, v), { signal });
      await use(ctx.canvas, i);
    }
  } finally {
    grabber.close();
  }
}
