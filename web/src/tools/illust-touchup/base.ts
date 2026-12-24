/** 底圖：原圖疊上補好的塊。預覽、消除、匯出都從這裡拿 */
import { loadImage } from '@/core/image';
import { type Canvas, ctxOf, sheet } from './canvas';
import { assets, baseKey, type Item } from './model';

/** 原圖（讀不到時丟錯） */
export async function originalOf(v: Pick<Item, 'asset' | 'name'>): Promise<ImageBitmap> {
  const blob = await assets.get(v.asset);
  if (!blob) throw new Error(`找不到「${v.name}」，請重新放一次。`);
  return loadImage(blob);
}
export const pastePatch = (
  g: CanvasRenderingContext2D,
  p: { x: number; y: number; width: number; height: number },
  art: CanvasImageSource,
): void => {
  /* 補好的塊本身就含原圖，直接換掉（透明的圖也對） */
  g.clearRect(p.x, p.y, p.width, p.height);
  g.drawImage(art, p.x, p.y, p.width, p.height);
};

export async function buildBase(v: Item): Promise<Canvas> {
  const image = await originalOf(v);
  const c = sheet(v.width, v.height);
  const g = ctxOf(c);
  g.drawImage(image, 0, 0, v.width, v.height);
  image.close?.();
  for (const p of v.patches) {
    const blob = await assets.get(p.asset);
    if (!blob) continue;
    const art = await loadImage(blob);
    pastePatch(g, p, art);
    art.close?.();
  }
  return c;
}

/** 記住最近用的幾張底圖（大圖很占記憶體，只留兩張）。拿到的不要改 */
const kept: { key: string; canvas: Promise<Canvas> }[] = [];
export function baseOf(v: Item): Promise<Canvas> {
  const key = baseKey(v);
  const at = kept.findIndex((k) => k.key === key);
  if (at >= 0) {
    const [hit] = kept.splice(at, 1);
    kept.unshift(hit!);
    return hit!.canvas;
  }
  const canvas = buildBase(v);
  const entry = { key, canvas };
  kept.unshift(entry);
  kept.length = Math.min(kept.length, 2);
  canvas.catch(() => {
    const i = kept.indexOf(entry);
    if (i >= 0) kept.splice(i, 1);
  });
  return canvas;
}
/** 已經算好的底圖直接放進來（消除完不用再從頭疊） */
export function rememberBase(v: Item, canvas: Canvas): void {
  kept.unshift({ key: baseKey(v), canvas: Promise.resolve(canvas) });
  kept.length = Math.min(kept.length, 2);
}
