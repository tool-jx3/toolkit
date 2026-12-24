/** 轉圈的影片、動圖或一疊圖 → 一張一張（規格 3.4）：找轉完一圈的地方、抽圖、去背 */

import type { AssetImageRef } from '@/core/assets';
import { animationTimeline, decodeAnimatedImage, frameAtTime } from '@/core/decode';
import { throwIfAborted } from '@/core/encode/cancel';
import { canvasToBlob, detectImageType, estimateBackground, loadImage } from '@/core/image';
import { createVideoGrabber, drawVideoFrame, fitWithin } from '@/core/video';
import { assets, type Rect } from './model';
import { boundsOf, type Canvas, canvasOf, keyOut, penFor } from './pictures';

/** 打開的影片或動圖；`grab` 把那個時間的畫面畫滿 c */
export interface Reel {
  name: string;
  width: number;
  height: number;
  duration: number;
  grab(time: number, c: Canvas): Promise<void>;
  close(): void;
}
export async function openReel(file: File): Promise<Reel> {
  const head = new Uint8Array(await file.slice(0, 64).arrayBuffer());
  if (detectImageType(head)) {
    const anim = await decodeAnimatedImage(file, { maxFrames: 400 });
    if (anim.frames.length < 2)
      throw new Error('這是一張不會動的圖。只有一張圖時，請用上面的「一到三張立繪」。');
    const delays = anim.frames.map((f) => f.delayMs);
    const src = canvasOf(anim.width, anim.height);
    return {
      name: file.name,
      width: anim.width,
      height: anim.height,
      duration: Math.max(0.05, animationTimeline(delays).total / 1000),
      async grab(time, c) {
        const f = anim.frames[frameAtTime(delays, time * 1000)]!;
        penFor(src).putImageData(new ImageData(f.rgba, anim.width, anim.height), 0, 0);
        penFor(c, true).drawImage(src, 0, 0, c.width, c.height);
      },
      close() {},
    };
  }
  const grabber = createVideoGrabber(file);
  try {
    const v = await grabber.ready;
    return {
      name: file.name,
      width: v.width,
      height: v.height,
      duration: v.duration,
      grab: (time, c) => grabber.frameAt(time, (video) => drawVideoFrame(penFor(c, true), video)),
      close: () => grabber.close(),
    };
  } catch (e) {
    grabber.close();
    throw e;
  }
}

/** 小張灰階的差別 */
export function unlike(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += Math.abs(a[i]! - b[i]!);
  return s / a.length;
}
/**
 * 每一格和第一格差多少 → 第幾格轉回開頭。先離開（差很多）再回來的第一個低點；
 * 沒有回來時（只轉一部分、影片停在別的角度）回傳 -1。
 */
export function turnEnd(diff: readonly number[]): number {
  const top = Math.max(...diff);
  if (!(top > 1)) return -1;
  const away = diff.findIndex((v) => v > top * 0.5);
  if (away < 0) return -1;
  const low = Math.min(...diff.slice(away));
  if (low > top * 0.4) return -1;
  /*
   * 多像才算回到開頭：前後長得差不多的人，背面也滿像的，所以只放寬「差半格」的量。
   * 快轉回來時就已經很像了：接近的那一段裡挑最像的一格
   */
  const near = low + Math.max(top * 0.03, diff[1]! * 0.6);
  const from = diff.findIndex((v, i) => i >= away && v <= near);
  let best = from;
  for (let i = from; i < diff.length && diff[i]! <= near; i++) if (diff[i]! < diff[best]!) best = i;
  return best;
}
/** 從 start 開始，轉完一圈是第幾秒；找不到時 null */
export async function findTurn(reel: Reel, start: number): Promise<number | null> {
  const size = fitWithin(reel.width, reel.height, 48, 48);
  const c = canvasOf(size.width, size.height);
  const look = async (t: number) => {
    penFor(c, true).clearRect(0, 0, c.width, c.height);
    await reel.grab(Math.min(reel.duration - 0.001, t), c);
    const { data } = penFor(c, true).getImageData(0, 0, c.width, c.height);
    const out = new Float32Array(c.width * c.height * 3);
    for (let i = 0; i < c.width * c.height; i++)
      for (let k = 0; k < 3; k++) out[i * 3 + k] = (data[i * 4 + k]! * data[i * 4 + 3]!) / 255;
    return out;
  };
  const first = await look(start);
  const n = 48;
  const step = (reel.duration - start) / n;
  if (step <= 0) return null;
  const diff = [0];
  for (let i = 1; i <= n; i++)
    diff.push(unlike(first, await look(start + i * step - (i === n ? 0.02 : 0))));
  const at = turnEnd(diff);
  if (at < 0) return null;
  /* 附近再找細一點 */
  let best = start + at * step;
  let low = diff[at]!;
  for (let k = -4; k <= 4; k++) {
    const t = start + (at + k / 5) * step;
    if (!k || t >= reel.duration) continue;
    const v = unlike(first, await look(t));
    if (v < low) {
      low = v;
      best = t;
    }
  }
  return Math.min(reel.duration, best);
}

export interface FrameSet {
  list: AssetImageRef[];
  crop: Rect | null;
  solidBack: boolean;
  /** 有沒有全部存進瀏覽器 */
  kept: boolean;
}
async function packed(c: Canvas): Promise<Blob> {
  const webp = await canvasToBlob(c, 'image/webp', 0.92).catch(() => null);
  return webp?.type === 'image/webp' ? webp : canvasToBlob(c, 'image/png');
}
/** 一張一張處理：去背、記下用到的範圍、存起來。畫面不用一次全部留在記憶體裡 */
async function collect(
  n: number,
  size: { width: number; height: number },
  draw: (i: number, c: Canvas) => Promise<void>,
  o: { key: boolean; tolerance: number; signal: AbortSignal; onProgress: (v: number) => void },
): Promise<FrameSet> {
  const c = canvasOf(size.width, size.height);
  const g = penFor(c, true);
  const list: AssetImageRef[] = [];
  let kept = true;
  let color: [number, number, number] | undefined;
  let key = o.key;
  let clear = false;
  let box: Rect | null = null;
  for (let i = 0; i < n; i++) {
    throwIfAborted(o.signal);
    g.clearRect(0, 0, c.width, c.height);
    await draw(i, c);
    if (!i && key) {
      /* 背景色照第一張決定，全部用同一個，邊緣才不會閃 */
      const d = g.getImageData(0, 0, c.width, c.height);
      const bg = estimateBackground(d.data, c.width, c.height, 3);
      if (bg.ratio >= 0.45) color = bg.color;
      const s = keyOut(c, o.tolerance, color);
      if (s === 'busy') key = false;
      clear = s === 'clear' || s === 'keyed';
    } else if (key) keyOut(c, o.tolerance, color);
    else if (!i) clear = keyOut(cloneOf(c), 0) === 'clear';
    const b = clear ? boundsOf(c) : null;
    if (b) {
      const right: number = Math.max(b.x + b.w, box ? box.x + box.w : 0);
      const down: number = Math.max(b.y + b.h, box ? box.y + box.h : 0);
      const x: number = Math.min(b.x, box?.x ?? b.x);
      const y: number = Math.min(b.y, box?.y ?? b.y);
      box = { x, y, w: right - x, h: down - y };
    }
    const added = await assets.add(await packed(c));
    kept &&= added.persisted;
    list.push({ id: added.id, name: `${i + 1}`, width: c.width, height: c.height });
    o.onProgress((i + 1) / n);
  }
  return { list, crop: box, solidBack: !clear, kept };
}
const cloneOf = (c: Canvas): Canvas => {
  const out = canvasOf(c.width, c.height);
  penFor(out, true).drawImage(c, 0, 0);
  return out;
};
type Options = Parameters<typeof collect>[3];
/** 存的圖最高多高：再高檔案會很大，放大也看不太出來 */
const MAX_SIDE = 1000;

export const framesFromReel = (
  reel: Reel,
  { start, end, count, ...o }: Options & { start: number; end: number; count: number },
): Promise<FrameSet> =>
  collect(
    count,
    fitWithin(reel.width, reel.height, MAX_SIDE, MAX_SIDE),
    (i, c) => reel.grab(start + ((end - start) * i) / count, c),
    o,
  );
/** 照檔名排：圖2 在 圖10 前面 */
export const inOrder = (files: readonly File[]): File[] =>
  [...files].sort((a, b) => a.name.localeCompare(b.name, 'zh-Hant', { numeric: true }));
/** 一疊圖：每一張一個角度；大小不一樣的置中放進第一張的大小 */
export async function framesFromFiles(files: readonly File[], o: Options): Promise<FrameSet> {
  const list = inOrder(files);
  const first = await loadImage(list[0]!);
  const size = fitWithin(first.width, first.height, MAX_SIDE, MAX_SIDE);
  first.close();
  return collect(
    list.length,
    size,
    async (i, c) => {
      const img = await loadImage(list[i]!);
      const k = Math.min(c.width / img.width, c.height / img.height);
      const [w, h] = [img.width * k, img.height * k];
      penFor(c, true).drawImage(img, (c.width - w) / 2, c.height - h, w, h);
      img.close();
    },
    o,
  );
}
