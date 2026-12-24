/** 加圖、換圖、縮圖 */
import { readFilesNow } from '@/core/files';
import { canvasToBlob, detectImageType, loadImage } from '@/core/image';
import { ctxOf, sheet } from './canvas';
import {
  assets,
  currentItem,
  type Item,
  MAX_IMAGES,
  MAX_PIXELS,
  newId,
  setSide,
  step,
  tool,
} from './model';
import { S } from './strings';

const filePath = (f: File) => f.webkitRelativePath || f.name;
const THUMB = 220;
const BATCH = 16;
const thumbs = new Map<string, string>();
const making = new Map<string, Promise<string | null>>();

async function makeThumb(id: string, image: ImageBitmap): Promise<string> {
  const k = Math.min(1, THUMB / Math.max(image.width, image.height));
  const c = sheet(image.width * k, image.height * k);
  const g = ctxOf(c);
  g.imageSmoothingQuality = 'high';
  g.drawImage(image, 0, 0, c.width, c.height);
  const url = URL.createObjectURL(await canvasToBlob(c, 'image/png'));
  thumbs.set(id, url);
  return url;
}
/** 清單的縮圖（小圖，不留整張解碼後的原圖） */
export function thumbOf(id: string): Promise<string | null> {
  const hit = thumbs.get(id);
  if (hit) return Promise.resolve(hit);
  let p = making.get(id);
  if (!p) {
    p = (async () => {
      const blob = await assets.get(id);
      if (!blob) return null;
      const image = await loadImage(blob);
      const url = await makeThumb(id, image);
      image.close?.();
      return url;
    })()
      .catch(() => null)
      .finally(() => making.delete(id));
    making.set(id, p);
  }
  return p;
}

/** 加入圖片（算一步復原）；回傳要告訴使用者的事 */
export async function addFiles(
  picked: readonly File[],
  onProgress?: (done: number, total: number) => void,
): Promise<{ added: number; problems: string[] }> {
  /* 整個資料夾很大：分批讀，不要一次全部放進記憶體 */
  if (picked.length > BATCH) {
    const all = { added: 0, problems: [] as string[] };
    for (let i = 0; i < picked.length; i += BATCH) {
      const r = await addFiles(picked.slice(i, i + BATCH), (n) =>
        onProgress?.(i + n, picked.length),
      );
      all.added += r.added;
      for (const t of r.problems) if (!all.problems.includes(t)) all.problems.push(t);
      if (tool.now().images.length >= MAX_IMAGES) break;
    }
    return all;
  }
  /* 選的當下就讀（手機相簿的讀取權限之後會失效），不要在這之前等別的 */
  const { files, failed } = await readFilesNow(picked);
  const problems = failed.map((f) => S.unreadable(f.file.name));
  const added: Item[] = [];
  const room = MAX_IMAGES - tool.now().images.length;
  let stored = true;
  for (const [i, file] of files.entries()) {
    onProgress?.(i, files.length);
    if (added.length >= room) {
      problems.push(S.full(MAX_IMAGES));
      break;
    }
    try {
      if (!detectImageType(new Uint8Array(await file.slice(0, 64).arrayBuffer())))
        throw new Error('不是圖片');
      const image = await loadImage(file);
      const { width, height } = image;
      if (width * height > MAX_PIXELS) {
        problems.push(S.tooLarge(file.name));
        image.close?.();
        continue;
      }
      const r = await assets.add(file);
      if (!r.persisted) stored = false;
      if (!thumbs.has(r.id)) await makeThumb(r.id, image);
      image.close?.();
      added.push({
        id: newId(),
        name: file.name || '插圖.png',
        asset: r.id,
        width,
        height,
        marks: [],
        patches: [],
      });
    } catch {
      problems.push(S.unreadable(file.name));
    }
  }
  if (!stored) problems.push(S.notStored);
  if (added.length) {
    step((d) => {
      d.images.push(...added);
    });
    setSide({ current: added[0]!.id });
  }
  return { added: added.length, problems };
}

/** 選整個資料夾（含裡面的資料夾）；只留圖片，照路徑排 */
export function pickFolder(): Promise<File[]> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.setAttribute('webkitdirectory', '');
    input.style.display = 'none';
    const done = (list: File[]) => {
      input.remove();
      resolve(
        list
          .filter((f) => /\.(png|jpe?g|webp|gif|avif|bmp)$/i.test(f.name))
          .sort((a, b) => filePath(a).localeCompare(filePath(b), 'zh-Hant', { numeric: true })),
      );
    };
    input.addEventListener('change', () => done([...(input.files ?? [])]), { once: true });
    input.addEventListener('cancel', () => done([]), { once: true });
    document.body.appendChild(input);
    input.click();
  });
}

export function removeImage(id: string): void {
  const list = tool.now().images;
  const at = list.findIndex((v) => v.id === id);
  if (at < 0) return;
  const mine = currentItem()?.id === id;
  step((d) => {
    d.images.splice(at, 1);
  });
  const rest = tool.now().images;
  if (mine) setSide({ current: rest[Math.min(at, rest.length - 1)]?.id ?? null });
}
export function go(by: -1 | 1): void {
  const list = tool.now().images;
  const at = list.findIndex((v) => v.id === currentItem()?.id);
  const next = list[at + by];
  if (at >= 0 && next) setSide({ current: next.id });
}
