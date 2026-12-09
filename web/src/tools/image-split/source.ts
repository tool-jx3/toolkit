/**
 * 原圖（規格第 2 節）：讀檔、依檔頭判斷格式、解碼成逐格的 RGBA；縮放；切出一塊。
 *
 * - PNG（含 APNG）、GIF 用本站的解碼（逐像素精確，動圖每一格是合成好的完整畫面）；純 JavaScript 解不了的 PNG
 *   （例如很少見的格式）交給瀏覽器。WebP 每一格交給瀏覽器；JPG、BMP、AVIF 等交給瀏覽器。
 * - 縮放用瀏覽器的高品質縮放（大幅縮小時分段縮，`core/image` 的 resizeImage），動圖每一格都縮。
 */
import {
  decodeAnimatedImage,
  decodeStillImage,
  isGif,
  isPng,
  isWebp,
  parseWebpInfo,
} from '@/core/decode';
import { parseWebp } from '@/core/encode';
import { detectImageType, resizeImage } from '@/core/image';
import { type ApngFraction, type Rgba, readApngFractions } from './encodeTile';
import type { TileRect } from './grid';
import { MAX_FRAMES, type Size, type SizeProblem, type SourceKind, sizeProblem } from './model';

export interface SourceImage {
  width: number;
  height: number;
  /** 每一格的完整畫面（未預乘的 RGBA） */
  frames: Rgba[];
  /** 每格的毫秒數（靜態圖 [0]） */
  delays: number[];
  /** 播放次數（0＝無限；靜態圖 0） */
  loops: number;
  kind: SourceKind;
  animated: boolean;
  /** WebP 是不是無損 */
  lossless: boolean;
  /** 原圖是 APNG 時每格的延遲分數（照原檔寫回用；其他 undefined） */
  fractions?: ApngFraction[];
}

export class SourceError extends Error {
  constructor(
    readonly code: 'not-image' | 'svg' | 'decode' | 'too-large' | 'file-size',
    readonly problem?: SizeProblem,
  ) {
    super(code);
    this.name = 'SourceError';
  }
}

/** 依檔頭判斷種類（不看副檔名）；不是點陣圖時 null */
export function sourceKindOf(bytes: Uint8Array): SourceKind | null {
  const t = detectImageType(bytes);
  if (t === 'png' || t === 'apng') return 'png';
  if (t === 'jpeg' || t === 'webp' || t === 'gif' || t === 'bmp' || t === 'avif') return t;
  return null;
}

/** SVG（開頭是 XML 或 <svg）：沒有固定的像素大小，不收 */
export function looksLikeSvg(bytes: Uint8Array): boolean {
  const head = new TextDecoder()
    .decode(bytes.subarray(0, 512))
    .replace(/^﻿/, '')
    .trimStart()
    .toLowerCase();
  return head.startsWith('<svg') || (head.startsWith('<?xml') && head.includes('<svg'));
}

/** WebP 是不是無損：每一張影像都是 VP8L（有 'VP8 ' 就是有損） */
export function webpLossless(bytes: Uint8Array): boolean {
  try {
    const info = parseWebpInfo(bytes);
    const stills = info.animated ? info.frames.map((f) => f.still) : [bytes];
    if (!stills.length) return false;
    return stills.every((s) => {
      const cs = parseWebp(s);
      return cs.some((c) => c.fourcc === 'VP8L') && !cs.some((c) => c.fourcc === 'VP8 ');
    });
  } catch {
    return false;
  }
}

/** GIF 的延遲：10 毫秒以下照瀏覽器的顯示算 100 毫秒 */
const gifDelay = (ms: number) => (ms <= 10 ? 100 : ms);

/** 解碼（失敗丟 SourceError）。bytes 的檔頭要先用 sourceKindOf 確認過 */
export async function decodeSource(bytes: Uint8Array, kind: SourceKind): Promise<SourceImage> {
  const opts = { maxFrames: MAX_FRAMES + 1, minDelayMs: 0, defaultDelayMs: 0 };
  let decoded: {
    width: number;
    height: number;
    frames: Rgba[];
    delays: number[];
    loops: number;
  } | null = null;
  try {
    if (isPng(bytes) || isGif(bytes) || isWebp(bytes)) {
      try {
        const a = await decodeAnimatedImage(bytes, opts);
        if (a.truncated)
          throw new SourceError('too-large', { code: 'frames', frames: a.frames.length });
        const animated = a.frames.length > 1;
        decoded = {
          width: a.width,
          height: a.height,
          frames: animated ? a.frames.map((f) => f.rgba) : [a.frames[0].rgba],
          delays: animated
            ? a.frames.map((f) => (kind === 'gif' ? gifDelay(f.delayMs) : f.delayMs))
            : [0],
          loops: animated ? a.loops : 0,
        };
      } catch (e) {
        if (e instanceof SourceError) throw e;
        if (!isPng(bytes)) throw e;
        /* 純 JavaScript 解不了的 PNG 交給瀏覽器 */
      }
    }
    if (!decoded) {
      const s = await decodeStillImage(bytes);
      decoded = {
        width: s.width,
        height: s.height,
        frames: [new Uint8ClampedArray(s.rgba.buffer, s.rgba.byteOffset, s.rgba.length)],
        delays: [0],
        loops: 0,
      };
    }
  } catch (e) {
    if (e instanceof SourceError) throw e;
    throw new SourceError('decode');
  }
  if (!(decoded.width > 0 && decoded.height > 0)) throw new SourceError('decode');
  const problem = sizeProblem(decoded, decoded.frames.length);
  if (problem) throw new SourceError('too-large', problem);
  const animated = decoded.frames.length > 1;
  const fractions = animated && isPng(bytes) ? readApngFractions(bytes) : [];
  return {
    ...decoded,
    kind,
    animated,
    lossless: kind === 'webp' && webpLossless(bytes),
    ...(fractions.length === decoded.frames.length ? { fractions } : {}),
  };
}

/** 讀檔並解碼（檔案大小、檔頭、SVG 先擋） */
export async function readSource(file: Blob, maxBytes: number): Promise<SourceImage> {
  if (file.size > maxBytes) throw new SourceError('file-size');
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (looksLikeSvg(bytes)) throw new SourceError('svg');
  const kind = sourceKindOf(bytes);
  if (!kind) {
    /* 檔頭認不得：還是交給瀏覽器試試（例如少見的格式） */
    const s = await decodeSource(bytes, 'other').catch(() => null);
    if (!s) throw new SourceError('not-image');
    return s;
  }
  return decodeSource(bytes, kind);
}

/** Worker 解碼的結果（SourceError 的欄位過不了 Worker，改成資料） */
export type DecodeOutcome =
  | { ok: true; source: SourceImage }
  | { ok: false; code: SourceError['code']; problem?: SizeProblem };

/** 總長（毫秒） */
export const totalMs = (src: Pick<SourceImage, 'animated' | 'delays'>): number =>
  src.animated ? src.delays.reduce((s, d) => s + d, 0) : 0;

/* ---------- 縮放 ---------- */

/** 一格縮放（瀏覽器的高品質縮放） */
async function resizeFrame(rgba: Rgba, from: Size, to: Size): Promise<Rgba> {
  const bmp = await createImageBitmap(new ImageData(rgba, from.width, from.height));
  try {
    const c = resizeImage(bmp, to.width, to.height, { quality: 'smooth' });
    const ctx = c.getContext('2d', { willReadFrequently: true }) as
      | CanvasRenderingContext2D
      | OffscreenCanvasRenderingContext2D
      | null;
    if (!ctx) throw new Error('無法建立畫布');
    const data = ctx.getImageData(0, 0, to.width, to.height).data;
    c.width = 0;
    c.height = 0;
    return new Uint8ClampedArray(data.buffer, data.byteOffset, data.length) as Rgba;
  } finally {
    bmp.close();
  }
}

/** 縮放（尺寸一樣時原樣回傳）；每格之間讓出一次（進度、取消） */
export async function scaleSource(
  src: SourceImage,
  to: Size,
  signal?: AbortSignal,
): Promise<SourceImage> {
  if (src.width === to.width && src.height === to.height) return src;
  const frames: Rgba[] = [];
  for (const f of src.frames) {
    if (signal?.aborted) throw new DOMException('已取消', 'AbortError');
    frames.push(await resizeFrame(f, src, to));
  }
  return { ...src, width: to.width, height: to.height, frames };
}

/* ---------- 切出一塊 ---------- */

/** 從一格切出 rect（超出圖的地方＝補邊，完全透明） */
export function cropFrame(rgba: Uint8ClampedArray, W: number, H: number, r: TileRect): Rgba {
  const out = new Uint8ClampedArray(r.w * r.h * 4);
  const x1 = Math.min(W, r.x + r.w);
  const rowBytes = Math.max(0, x1 - r.x) * 4;
  if (rowBytes > 0) {
    for (let y = 0; y < r.h; y++) {
      const sy = r.y + y;
      if (sy >= H) break;
      const s = (sy * W + r.x) * 4;
      out.set(rgba.subarray(s, s + rowBytes), y * r.w * 4);
    }
  }
  return out;
}

/** 一塊的每一格 */
export const cropTile = (
  src: Pick<SourceImage, 'width' | 'height' | 'frames'>,
  r: TileRect,
): Rgba[] => src.frames.map((f) => cropFrame(f, src.width, src.height, r));
