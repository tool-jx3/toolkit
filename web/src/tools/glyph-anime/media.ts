/** 讀圖、動圖、影片：都變成縮小過的一格一格 */
import type { AssetImageRef } from '@/core/assets';
import { decodeAnimatedImage } from '@/core/decode';
import { clipSampleTimes, fitWithin, openVideo, seekVideo } from '@/core/video';
import { assets } from './model';
import type { Footage } from './stage';

/** 220 格 × 點字的 2 點就夠了 */
const SIDE = 480;
export const MAX_SECONDS = 12;
const FPS = 12;
const MAX_FRAMES = 240;

const canvas = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};
export async function readFootage(blob: Blob): Promise<Footage> {
  if (blob.type.startsWith('video/')) {
    const v = await openVideo(blob);
    try {
      const { width, height } = fitWithin(v.width, v.height, SIDE, SIDE);
      const { times } = clipSampleTimes({
        start: 0,
        end: Math.min(v.duration, MAX_SECONDS),
        fps: FPS,
        minLength: 1 / FPS,
      });
      const frames: HTMLCanvasElement[] = [];
      for (const t of times) {
        await seekVideo(v.video, t);
        const c = canvas(width, height);
        c.getContext('2d')!.drawImage(v.video, 0, 0, width, height);
        frames.push(c);
      }
      return { frames, delays: frames.map(() => 1000 / FPS), width: v.width, height: v.height };
    } finally {
      v.close();
    }
  }
  const a = await decodeAnimatedImage(blob, { maxFrames: MAX_FRAMES });
  const { width, height } = fitWithin(a.width, a.height, SIDE, SIDE);
  const full = canvas(a.width, a.height);
  const ctx = full.getContext('2d')!;
  const frames = a.frames.map((f) => {
    ctx.putImageData(new ImageData(f.rgba, a.width, a.height), 0, 0);
    const c = canvas(width, height);
    const x = c.getContext('2d')!;
    x.imageSmoothingQuality = 'high';
    x.drawImage(full, 0, 0, width, height);
    return c;
  });
  return { frames, delays: a.frames.map((f) => f.delayMs), width: a.width, height: a.height };
}
export const cache = new Map<string, Promise<Footage>>();
export function loadFootage(id: string): Promise<Footage> {
  let p = cache.get(id);
  if (!p) {
    p = assets.get(id).then((b) => {
      if (!b) throw new Error('這張圖已經不在這個瀏覽器裡。');
      return readFootage(b);
    });
    p.catch(() => cache.delete(id));
    cache.clear();
    cache.set(id, p);
  }
  return p;
}
export async function addMedia(
  file: File,
): Promise<{ ref: AssetImageRef; moving: boolean; persisted: boolean }> {
  const footage = await readFootage(file);
  const r = await assets.add(file);
  cache.clear();
  cache.set(r.id, Promise.resolve(footage));
  return {
    ref: { id: r.id, name: file.name, width: footage.width, height: footage.height },
    moving: footage.frames.length > 1,
    persisted: r.persisted,
  };
}
