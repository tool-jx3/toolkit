/**
 * 會動的圖（APNG、GIF、動態 WebP）放在時間軸上照時間換格。
 *
 * 資產庫開了 `moving` 之後，`assets.bitmap(id)`、`useAssetBitmaps` 照舊傳回一張 ImageBitmap（第一格），
 * 影格記在那張圖後面；畫的地方把 `img` 換成 `frameAt(img, 秒)` 就會動，不會動的圖原樣傳回。
 *
 * ```ts
 * export const assets = createAssetStore(TOOL_ID, { moving: true });
 * ctx.drawImage(frameAt(img, t), 0, 0, w, h);   // w、h 用第一格或參照的大小：影格可能縮小過
 * ```
 */
import { detectImageType } from '../image';

const films = new WeakMap<object, { frames: ImageBitmap[]; starts: number[]; seconds: number }>();

/** 可能會動的檔案才載入解碼器；讀不了就當成不會動 */
export async function attachFrames(bitmap: ImageBitmap, blob: Blob): Promise<void> {
  const kind = detectImageType(new Uint8Array(await blob.slice(0, 4096).arrayBuffer()));
  if (kind !== 'gif' && kind !== 'apng' && kind !== 'webp') return;
  try {
    const { decodeFilm } = await import('../decode/film');
    const film = await decodeFilm(blob);
    if (film) films.set(bitmap, film);
  } catch {
    /* 第一格照樣能用 */
  }
}
export function closeFrames(bitmap: ImageBitmap): void {
  for (const f of films.get(bitmap)?.frames ?? []) f.close?.();
  films.delete(bitmap);
}

/** 一輪幾秒；不會動的圖是 0 */
export const movingSeconds = (img: object | null | undefined): number =>
  (img && films.get(img)?.seconds) || 0;

/** 這個時間（秒）該畫哪一格：`loop` 關掉時播完停在最後一格 */
export function frameAt<T extends object>(img: T, seconds: number, loop = true): T | ImageBitmap {
  const film = films.get(img);
  if (!film) return img;
  const total = film.seconds;
  const t = loop
    ? ((seconds % total) + total) % total
    : Math.min(Math.max(0, seconds), total - 1e-6);
  let lo = 0;
  let hi = film.starts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    /* 多一點點，匯出時間剛好踩在換格上不會因為小數誤差停在前一格 */
    if (film.starts[mid]! <= t * 1000 + 0.01) lo = mid;
    else hi = mid - 1;
  }
  return film.frames[lo]!;
}
