/** 匯出：完成的樣子，或只有消除、不調整不簽名的 */
import { loadAssetBitmaps } from '@/core/assets';
import { throwIfAborted } from '@/core/encode/cancel';
import { safeFileName } from '@/core/files';
import { canvasToBlob, canvasToJpeg } from '@/core/image';
import type { ExportBatchOutput, ExportContext, ExportOutput, ExportSettings } from '@/ui';
import { developFull, statsOf } from './adjust';
import { buildBase } from './base';
import { ctxOf, putPixels, shrinkTo } from './canvas';
import { assets, type Item, planOf, type TouchDoc } from './model';
import { PixelWorker } from './pixels';
import { stampSign } from './sign';

export type Content = 'done' | 'erased';

/** 原檔名（去掉副檔名）＋「_調整／_消除」；同名的加號碼 */
export function outputNames(items: readonly Pick<Item, 'name'>[], content: Content): string[] {
  const used = new Set<string>();
  return items.map(({ name }) => {
    const stem = safeFileName(name.replace(/\.[^.]+$/, ''), { fallback: '插圖', maxLength: 80 });
    const base = `${stem}_${content === 'done' ? '調整' : '消除'}`;
    let out = base;
    for (let n = 2; used.has(out.toLowerCase()); n++) out = `${base}_${n}`;
    used.add(out.toLowerCase());
    return out;
  });
}

export async function exportImages(
  d: TouchDoc,
  items: readonly Item[],
  content: Content,
  set: ExportSettings,
  { signal, onProgress }: ExportContext,
): Promise<ExportOutput | ExportBatchOutput> {
  const worker = new PixelWorker();
  const stop = () => worker.stop();
  signal.addEventListener('abort', stop);
  const names = outputNames(items, content);
  const files: ExportOutput[] = [];
  try {
    const picture = d.sign.image
      ? ((await loadAssetBitmaps(assets, [d.sign.image.id])).get(d.sign.image.id) ?? null)
      : null;
    for (const [i, item] of items.entries()) {
      throwIfAborted(signal);
      onProgress(
        i / items.length,
        items.length > 1 ? `第 ${i + 1}／${items.length} 張` : undefined,
      );
      let out = await buildBase(item);
      if (content === 'done') {
        const rgba = await developFull(worker, out, planOf(d, statsOf(out)));
        throwIfAborted(signal);
        out = putPixels(out, rgba, item.width, item.height);
        stampSign(ctxOf(out), d.sign, item.width, item.height, picture);
      }
      if (set.scale < 1) out = shrinkTo(out, Math.max(item.width, item.height) * set.scale);
      const type = set.format as 'png' | 'webp' | 'jpg';
      const blob =
        type === 'jpg'
          ? await canvasToJpeg(out, { quality: 0.95 })
          : await canvasToBlob(out, `image/${type}`, type === 'webp' ? 0.95 : undefined);
      files.push({
        blob,
        fileName: `${names[i]}.${type}`,
        width: out.width,
        height: out.height,
      });
      /* 大圖很多張時早點放掉記憶體 */
      out.width = 0;
    }
  } finally {
    signal.removeEventListener('abort', stop);
    worker.stop();
  }
  throwIfAborted(signal);
  return files.length === 1 ? files[0]! : { files, zipName: '插圖調整' };
}
