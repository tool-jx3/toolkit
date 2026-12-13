/**
 * 匯出（規格 F70～F74、3.10）：
 * - A、B 的地圖：兩張 PNG（1440 × 1656；50% 時 720 × 828），沒有浮水印；
 * - 解答圖：A、B 各一張，路線上的牌加框並標順序；
 * - GM 整組 ZIP：A／B 資料夾的地圖、GM 資料夾的兩張解答圖與 GM 台本、說明.txt。
 * 檔名都帶 FILE 代碼（同一份題目的 A、B 代碼相同）。先等字型與圖片。
 */
import { loadAssetBitmaps } from '@/core/assets';
import { throwIfAborted } from '@/core/encode/cancel';
import { yieldToEventLoop } from '@/core/encode/frames';
import { zipFiles } from '@/core/files';
import type { ExportBatchOutput, ExportContext, ExportOutput } from '@/ui';
import { ensureSheetFonts } from './fonts';
import { mapAssets } from './images';
import { type Doc, docImageIds, SIDES, type Side, sideLetter } from './model';
import { fileCodeOf } from './puzzle';
import { type MapBitmap, renderSheetPng } from './render';
import { scriptText } from './script';
import { S } from './strings';

async function prepare(d: Doc): Promise<(s: Side) => MapBitmap | null> {
  await ensureSheetFonts(d);
  const bitmaps = await loadAssetBitmaps(mapAssets, docImageIds(d));
  return (s) => {
    const im = d.map.images[s];
    return im ? (bitmaps.get(im.id) ?? null) : null;
  };
}

const details = (d: Doc, code: string) => [
  { label: S.exportDetails.file, value: code },
  { label: S.exportDetails.answer, value: d.answer },
];

/** A、B 的地圖或解答圖（兩個檔） */
export async function exportPair(
  d: Doc,
  answer: boolean,
  scale: number,
  { signal, onProgress }: ExportContext,
): Promise<ExportBatchOutput> {
  const code = fileCodeOf(d);
  const image = await prepare(d);
  const files: ExportOutput[] = [];
  for (const s of SIDES) {
    throwIfAborted(signal);
    onProgress(s / 2, answer ? S.progress.answer(sideLetter(s)) : S.progress.sheet(sideLetter(s)));
    await yieldToEventLoop();
    const r = await renderSheetPng(d, s, image(s), { answer, scale, code });
    files.push({
      blob: r.blob,
      fileName: answer ? S.files.answer(sideLetter(s), code) : S.files.sheet(sideLetter(s), code),
      width: r.width,
      height: r.height,
    });
  }
  onProgress(1);
  return { files, zipName: S.files.batch(code), details: details(d, code) };
}

/** GM 整組 ZIP */
export async function exportBundle(
  d: Doc,
  scale: number,
  { signal, onProgress }: ExportContext,
): Promise<ExportOutput> {
  const code = fileCodeOf(d);
  const image = await prepare(d);
  const entries: { name: string; data: Uint8Array | string }[] = [];
  let size = { width: 0, height: 0 };
  const jobs: { side: Side; answer: boolean }[] = [
    { side: 0, answer: false },
    { side: 1, answer: false },
    { side: 0, answer: true },
    { side: 1, answer: true },
  ];
  for (const [i, job] of jobs.entries()) {
    throwIfAborted(signal);
    const L = sideLetter(job.side);
    onProgress(i / (jobs.length + 1), job.answer ? S.progress.answer(L) : S.progress.sheet(L));
    await yieldToEventLoop();
    const r = await renderSheetPng(d, job.side, image(job.side), {
      answer: job.answer,
      scale,
      code,
    });
    if (!size.width) size = { width: r.width, height: r.height };
    const dir = job.answer ? S.files.dirGm : job.side === 0 ? S.files.dirA : S.files.dirB;
    const name = job.answer ? S.files.answer(L, code) : S.files.sheet(L, code);
    entries.push({ name: `${dir}/${name}`, data: new Uint8Array(await r.blob.arrayBuffer()) });
  }
  entries.push({ name: `${S.files.dirGm}/${S.files.script(code)}`, data: scriptText(d, code) });
  entries.push({ name: S.files.readme, data: S.files.readmeText(code) });
  throwIfAborted(signal);
  onProgress(jobs.length / (jobs.length + 1), S.progress.zip);
  await yieldToEventLoop();
  const packed = zipFiles(entries);
  onProgress(1);
  return {
    blob: new Blob([packed], { type: 'application/zip' }),
    fileName: `${S.files.bundle(code)}.zip`,
    width: size.width,
    height: size.height,
    details: details(d, code),
  };
}
