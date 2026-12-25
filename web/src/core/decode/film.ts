/**
 * 會動的圖檔（APNG、GIF、動態 WebP）整段讀成一格一格的 ImageBitmap，給時間軸上的工具照時間取用。
 * 很大又很多格的檔案先縮小，全部影格加起來的像素不超過 `FILM_PIXELS`，才不會把記憶體用完；時間不變。
 */
import { gifFrameCount, isGif } from './gif';
import { animationBitmaps, animationTimeline, decodeAnimatedImage } from './index';
import { apngFrameCount } from './png';
import { isWebp, parseWebpInfo } from './webp';

/** 全部影格加起來最多幾個像素（一個像素 4 位元組，約 240 MB） */
export const FILM_PIXELS = 60_000_000;
const MAX_FRAMES = 600;

export interface Film {
  frames: ImageBitmap[];
  /** 每一格開始的時間（毫秒） */
  starts: number[];
  /** 全長（秒） */
  seconds: number;
}

/** 影格數與畫布大小（不解碼；不會動的圖是 1 格） */
export function filmInfo(bytes: Uint8Array): { frames: number; width: number; height: number } {
  if (isGif(bytes))
    return {
      frames: gifFrameCount(bytes),
      width: bytes[6]! | (bytes[7]! << 8),
      height: bytes[8]! | (bytes[9]! << 8),
    };
  if (isWebp(bytes)) {
    const info = parseWebpInfo(bytes);
    return {
      frames: info.animated ? info.frames.length : 1,
      width: info.width,
      height: info.height,
    };
  }
  return apngFrameCount(bytes);
}

/** 縮成幾分之一才放得下 */
export const filmShrink = (frames: number, width: number, height: number): number =>
  Math.max(1, Math.ceil(Math.sqrt((Math.min(frames, MAX_FRAMES) * width * height) / FILM_PIXELS)));

/** 不會動（只有一格）時是 null */
export async function decodeFilm(blob: Blob): Promise<Film | null> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const { frames, width, height } = filmInfo(bytes);
  if (frames < 2) return null;
  const anim = await decodeAnimatedImage(bytes, {
    maxFrames: MAX_FRAMES,
    shrink: filmShrink(frames, width, height),
  });
  if (anim.frames.length < 2) return null;
  const { starts, total } = animationTimeline(anim.frames.map((f) => f.delayMs));
  return { frames: await animationBitmaps(anim), starts, seconds: total / 1000 };
}
