/**
 * 錄下來的一段：每一格存成 PNG（連續一樣的只存一份），需要時才解開。
 * 之後剪頭尾、裁切、換格式都從這裡取，不必重錄。
 */
import type { PcmAudio } from '@/core/audio';
import type { AnimationSource } from '@/core/timeline';
import { type AudioChunk, isSilent, joinChunks } from './engine/audio';

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Clip {
  id: number;
  name: string;
  width: number;
  height: number;
  fps: number;
  /** 第 i 格用哪一張圖 */
  frames: readonly number[];
  pictures: readonly Blob[];
  /** 每張圖縮得很小的樣子（找頭尾接得起來的地方用） */
  prints: readonly Uint8Array[];
  /** 沒有聲音時 null */
  audio: PcmAudio | null;
  /** 所有格裡有東西的範圍；整段都是空的時 null */
  content: Box | null;
}

export const MAX_FRAMES = 1800;
/** 寬 × 高 × 格數的上限：再多瀏覽器可能會當掉 */
export const MAX_PIXELS = 2_500_000_000;

/** 最多能錄幾格 */
export const frameLimit = (width: number, height: number): number =>
  Math.min(MAX_FRAMES, Math.floor(MAX_PIXELS / Math.max(1, width * height)));

/** 有東西（不是全透明）的範圍，和 before 合起來 */
export function growContent(
  pixels: Uint32Array,
  width: number,
  height: number,
  before: Box | null,
): Box | null {
  let [x0, y0, x1, y1] = before
    ? [before.x, before.y, before.x + before.width - 1, before.y + before.height - 1]
    : [width, height, -1, -1];
  for (let y = 0; y < height; y++) {
    const row = y * width;
    const inside = y >= y0 && y <= y1;
    for (let x = 0; x < width; x++) {
      if (inside && x === x0) x = x1;
      /* 小端序：最高的位元組是透明度 */
      if (x < width && (pixels[row + x] as number) >>> 24 > 2) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  return x1 < x0 ? null : { x: x0, y: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
}

const same = (a: Uint32Array, b: Uint32Array) => {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
};

const PRINT = 24;
/** 縮成 24 × 24 的取樣（顏色先乘上濃度，透明的地方都一樣） */
export function printOf(pixels: Uint32Array, width: number, height: number): Uint8Array {
  const out = new Uint8Array(PRINT * PRINT * 4);
  for (let y = 0; y < PRINT; y++)
    for (let x = 0; x < PRINT; x++) {
      const sx = Math.floor(((x + 0.5) / PRINT) * width);
      const sy = Math.floor(((y + 0.5) / PRINT) * height);
      const v = pixels[sy * width + sx] as number;
      const a = v >>> 24;
      const p = (y * PRINT + x) * 4;
      out[p] = ((v & 255) * a) / 255;
      out[p + 1] = (((v >> 8) & 255) * a) / 255;
      out[p + 2] = (((v >> 16) & 255) * a) / 255;
      out[p + 3] = a;
    }
  return out;
}
const apart = (a: Uint8Array, b: Uint8Array) => {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += Math.abs((a[i] as number) - (b[i] as number));
  return s / a.length;
};

/**
 * 從 from 開始，剪到哪一格（不含）時頭尾最接得起來：下一格要和第一格最像。
 * 至少隔半秒、中間要真的有動過；整段都沒有動或找不到時回傳 null。
 */
export function findLoopEnd(
  clip: Pick<Clip, 'fps' | 'frames' | 'prints'>,
  from: number,
): number | null {
  const at = (i: number) => clip.prints[clip.frames[i] ?? 0] as Uint8Array;
  const first = at(from);
  const least = from + Math.max(2, Math.round(clip.fps / 2));
  const scores: { i: number; d: number }[] = [];
  let farthest = 0;
  for (let i = from + 1; i < clip.frames.length; i++) {
    const d = apart(first, at(i));
    farthest = Math.max(farthest, d);
    if (i >= least) scores.push({ i, d });
  }
  if (farthest < 0.5 || !scores.length) return null;
  const best = Math.min(...scores.map((s) => s.d));
  if (best > farthest * 0.35) return null;
  /* 差不多好的取最短的一圈 */
  return scores.find((s) => s.d <= best + farthest * 0.02)?.i ?? null;
}

let clipId = 0;

/** 一格一格收畫面。add 可以同步連續呼叫；還沒壓完的太多時回傳的 Promise 會等 */
export class ClipRecorder {
  private readonly canvas = document.createElement('canvas');
  private readonly frames: number[] = [];
  private readonly pictures: Promise<Blob>[] = [];
  private readonly prints: Uint8Array[] = [];
  private last: Uint32Array | null = null;
  private content: Box | null = null;
  private waiting = 0;

  get count(): number {
    return this.frames.length;
  }

  add = (from: HTMLCanvasElement): Promise<void> | undefined => {
    const { canvas } = this;
    if (!this.pictures.length) {
      canvas.width = from.width;
      canvas.height = from.height;
    }
    const { width, height } = canvas;
    const g = canvas.getContext('2d', { willReadFrequently: true });
    if (!g || !width || !height) throw new Error('canvas');
    g.clearRect(0, 0, width, height);
    g.drawImage(from, 0, 0, width, height);
    const pixels = new Uint32Array(g.getImageData(0, 0, width, height).data.buffer);
    if (this.last && same(this.last, pixels)) {
      this.frames.push(this.pictures.length - 1);
      return;
    }
    this.last = pixels;
    this.content = growContent(pixels, width, height, this.content);
    this.prints.push(printOf(pixels, width, height));
    this.waiting++;
    const picture = new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('png'))), 'image/png');
    }).finally(() => {
      this.waiting--;
    });
    picture.catch(() => {});
    this.pictures.push(picture);
    this.frames.push(this.pictures.length - 1);
    if (this.waiting > 6) return picture.then(() => {});
  };

  async finish(o: {
    name: string;
    fps: number;
    chunks: readonly AudioChunk[];
    rate: number;
  }): Promise<Clip> {
    const channels = joinChunks(o.chunks, this.frames.length / o.fps, o.rate);
    return {
      id: ++clipId,
      name: o.name,
      width: this.canvas.width,
      height: this.canvas.height,
      fps: o.fps,
      frames: this.frames,
      pictures: await Promise.all(this.pictures),
      prints: this.prints,
      audio: isSilent(channels) ? null : { sampleRate: o.rate, channels },
      content: this.content,
    };
  }
}

/* ---------- 讀回來 ---------- */

/** 解開的畫面最多留多少像素（約 400 MB） */
const CACHE_PIXELS = 100_000_000;

/** 解開的圖留著重複用，太多時先丟最久沒用的 */
export class ClipReader {
  readonly clip: Clip;
  private readonly cache = new Map<number, Promise<ImageBitmap>>();
  private readonly keep: number;
  constructor(clip: Clip) {
    this.clip = clip;
    this.keep = Math.max(4, Math.floor(CACHE_PIXELS / (clip.width * clip.height)));
  }
  /** 第 i 格（0 起算） */
  frame(i: number): Promise<ImageBitmap> {
    const { frames, pictures } = this.clip;
    const key = frames[Math.max(0, Math.min(frames.length - 1, i))] ?? 0;
    const hit = this.cache.get(key);
    if (hit) {
      this.cache.delete(key);
      this.cache.set(key, hit);
      return hit;
    }
    const made = createImageBitmap(pictures[key] as Blob);
    this.cache.set(key, made);
    for (const [old, bitmap] of this.cache) {
      if (this.cache.size <= this.keep) break;
      this.cache.delete(old);
      /* 正在畫的那一張可能還要用：晚一點才收 */
      void bitmap.then((b) => setTimeout(() => b.close(), 2000));
    }
    return made;
  }
  close(): void {
    for (const b of this.cache.values())
      void b.then(
        (x) => x.close(),
        () => {},
      );
    this.cache.clear();
  }
}

/* ---------- 剪輯 ---------- */

export type CropMode = 'none' | 'content' | 'own';
export interface Cut {
  /** 從第幾格到第幾格（不含） */
  from: number;
  to: number;
  crop: CropMode;
  own: Box;
}

export const fullBox = (c: { width: number; height: number }): Box => ({
  x: 0,
  y: 0,
  width: c.width,
  height: c.height,
});

/** 自己框的起點：中間 80%（一開始就看得出可以拖） */
export const middleBox = ({ width: w, height: h }: { width: number; height: number }): Box =>
  fitBox({ x: w * 0.1, y: h * 0.1, width: w * 0.8, height: h * 0.8 }, w, h);

/** 夾在畫面裡、至少 8 px 的整數框 */
export function fitBox(b: Box, width: number, height: number): Box {
  const w = Math.round(Math.max(Math.min(8, width), Math.min(width, b.width)));
  const h = Math.round(Math.max(Math.min(8, height), Math.min(height, b.height)));
  return {
    x: Math.round(Math.max(0, Math.min(width - w, b.x))),
    y: Math.round(Math.max(0, Math.min(height - h, b.y))),
    width: w,
    height: h,
  };
}

/** 裁切之後留下的範圍；裁透明的邊時四周多留 2 px */
export function cropOf(clip: Pick<Clip, 'width' | 'height' | 'content'>, cut: Cut): Box {
  if (cut.crop === 'own') return fitBox(cut.own, clip.width, clip.height);
  if (cut.crop === 'none' || !clip.content) return fullBox(clip);
  const { x, y, width, height } = clip.content;
  const [x0, y0] = [Math.max(0, x - 2), Math.max(0, y - 2)];
  return {
    x: x0,
    y: y0,
    width: Math.min(clip.width, x + width + 2) - x0,
    height: Math.min(clip.height, y + height + 2) - y0,
  };
}

/** 剪好的那一段：預覽與匯出共用 */
export function clipSource(reader: ClipReader, cut: Cut, stillTime?: number): AnimationSource {
  const { clip } = reader;
  const box = cropOf(clip, cut);
  const count = Math.max(1, cut.to - cut.from);
  return {
    width: box.width,
    height: box.height,
    duration: count / clip.fps,
    loop: true,
    stillTime,
    async render(ctx, t) {
      const i = Math.max(0, Math.min(count - 1, Math.floor(t * clip.fps + 1e-3)));
      ctx.drawImage(await reader.frame(cut.from + i), -box.x, -box.y);
    },
  };
}

/** 可以整除的每秒格數（匯出時減格用），最少 5 */
export const fpsChoices = (fps: number): number[] => {
  const list = [1, 2, 3, 4, 5, 6].filter((n) => fps % n === 0 && fps / n >= 5).map((n) => fps / n);
  return (list.length ? list : [fps]).sort((a, b) => a - b);
};

/** 剪好的那一段的聲音 */
export function cutAudio(clip: Clip, cut: Cut): PcmAudio | null {
  if (!clip.audio) return null;
  const { sampleRate, channels } = clip.audio;
  const at = (i: number) => Math.round((i / clip.fps) * sampleRate);
  return { sampleRate, channels: channels.map((c) => c.slice(at(cut.from), at(cut.to))) };
}
