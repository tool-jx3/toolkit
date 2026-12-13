/**
 * 匯出（規格 F70～F74、F100～F108、3.10、3.13、3.15）：
 * - A、B 的地圖：兩張 PNG（1440 × 1656；50% 時 720 × 828），沒有浮水印；
 * - 解答圖：A、B 各一張，路線上的牌加框並標順序；
 * - 給玩家：A、B 各一包 ZIP（自己的地圖 PNG＋玩家的 HTML）；
 * - 對照頁：解開之後給兩人一起看的 HTML（兩張地圖、兩張解答圖、兩人的結局）；
 * - GM 整組 ZIP：A／B 資料夾的地圖與 HTML、GM 資料夾的兩張解答圖、GM 台本與對照頁、說明.txt。
 * 檔名都帶 FILE 代碼（同一份題目的 A、B 代碼相同）。先等字型與圖片。
 * 號碼鎖每次匯出都重新產生鹽與 IV（同一份題目的 HTML 每次的加密內容不同；解得開的號碼一樣）。
 */
import { loadAssetBitmaps } from '@/core/assets';
import { throwIfAborted } from '@/core/encode/cancel';
import { yieldToEventLoop } from '@/core/encode/frames';
import { zipFiles } from '@/core/files';
import type { ExportBatchOutput, ExportContext, ExportOutput } from '@/ui';
import { ensureSheetFonts } from './fonts';
import { mapAssets } from './images';
import { sealText, toBase64 } from './lock';
import { type Doc, docImageIds, SIDES, type Side, sideLetter } from './model';
import { buildAfterHtml, buildPlayerHtml } from './playerHtml';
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

async function pngDataUrl(blob: Blob): Promise<string> {
  return `data:image/png;base64,${toBase64(new Uint8Array(await blob.arrayBuffer()))}`;
}

/** 這一邊玩家看到的結局（共用或各自） */
export const endingOf = (d: Doc, s: Side): string =>
  (d.story.separateEndings ? d.story.endings[s] : d.story.ending).trim();

/** 玩家的 HTML（地圖 PNG 已經畫好時直接用） */
export async function playerHtmlOf(
  d: Doc,
  s: Side,
  png: Blob,
  code = fileCodeOf(d),
): Promise<string> {
  const sealed = d.story.autoUnlock ? await sealText(d.answer, endingOf(d, s)) : null;
  return buildPlayerHtml({ doc: d, side: s, code, sheetSrc: await pngDataUrl(png), sealed });
}

/** 對照頁（四張圖都要畫） */
async function afterHtmlOf(
  d: Doc,
  image: (s: Side) => MapBitmap | null,
  scale: number,
  code: string,
  signal?: AbortSignal,
): Promise<string> {
  const urls: string[] = [];
  for (const answer of [false, true])
    for (const s of SIDES) {
      throwIfAborted(signal);
      await yieldToEventLoop();
      const r = await renderSheetPng(d, s, image(s), { answer, scale, code });
      urls.push(await pngDataUrl(r.blob));
    }
  return buildAfterHtml({ doc: d, code, sheets: [urls[0], urls[1]], keys: [urls[2], urls[3]] });
}

/** 工具裡「在新視窗試看」：玩家的 HTML（100%） */
export async function playerHtmlNow(d: Doc, s: Side): Promise<string> {
  const code = fileCodeOf(d);
  const image = await prepare(d);
  const r = await renderSheetPng(d, s, image(s), { answer: false, scale: 1, code });
  return playerHtmlOf(d, s, r.blob, code);
}

/** 工具裡「在新視窗試看」：對照頁（100%） */
export async function afterHtmlNow(d: Doc): Promise<string> {
  const image = await prepare(d);
  return afterHtmlOf(d, image, 1, fileCodeOf(d));
}

/** 工具裡的兩圖比較：地圖 A、B 與解答圖 A、B（Blob 網址，用完由呼叫端釋放） */
export async function compareImages(
  d: Doc,
  scale = 0.5,
): Promise<{ sheets: [string, string]; keys: [string, string] }> {
  const code = fileCodeOf(d);
  const image = await prepare(d);
  const urls: string[] = [];
  for (const answer of [false, true])
    for (const s of SIDES) {
      await yieldToEventLoop();
      const r = await renderSheetPng(d, s, image(s), { answer, scale, code });
      urls.push(URL.createObjectURL(r.blob));
    }
  return { sheets: [urls[0], urls[1]], keys: [urls[2], urls[3]] };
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

/** 給玩家：A、B 各一包 ZIP（地圖 PNG＋HTML） */
export async function exportPlayers(
  d: Doc,
  scale: number,
  { signal, onProgress }: ExportContext,
): Promise<ExportBatchOutput> {
  const code = fileCodeOf(d);
  const image = await prepare(d);
  const files: ExportOutput[] = [];
  for (const s of SIDES) {
    const L = sideLetter(s);
    throwIfAborted(signal);
    onProgress(s / 2, S.progress.sheet(L));
    await yieldToEventLoop();
    const r = await renderSheetPng(d, s, image(s), { answer: false, scale, code });
    throwIfAborted(signal);
    onProgress(s / 2 + 0.25, S.progress.html(L));
    await yieldToEventLoop();
    const html = await playerHtmlOf(d, s, r.blob, code);
    const packed = zipFiles([
      { name: S.files.sheet(L, code), data: new Uint8Array(await r.blob.arrayBuffer()) },
      { name: S.files.playerHtml(L, code), data: html },
    ]);
    files.push({
      blob: new Blob([packed], { type: 'application/zip' }),
      fileName: S.files.playerZip(L, code),
      width: r.width,
      height: r.height,
    });
  }
  onProgress(1);
  return { files, zipName: S.files.playersBatch(code), details: details(d, code) };
}

/** 對照頁（HTML） */
export async function exportAfter(
  d: Doc,
  scale: number,
  { signal, onProgress }: ExportContext,
): Promise<ExportOutput> {
  const code = fileCodeOf(d);
  const image = await prepare(d);
  onProgress(0, S.progress.after);
  const html = await afterHtmlOf(d, image, scale, code, signal);
  onProgress(1);
  return {
    blob: new Blob([html], { type: 'text/html;charset=utf-8' }),
    fileName: S.files.after(code),
    width: Math.round(1440 * scale),
    height: Math.round(1656 * scale),
    details: details(d, code),
  };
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
  const sheets: string[] = [];
  const keys: string[] = [];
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
    if (job.answer) {
      keys.push(await pngDataUrl(r.blob));
      continue;
    }
    sheets.push(await pngDataUrl(r.blob));
    entries.push({
      name: `${dir}/${S.files.playerHtml(L, code)}`,
      data: await playerHtmlOf(d, job.side, r.blob, code),
    });
  }
  entries.push({ name: `${S.files.dirGm}/${S.files.script(code)}`, data: scriptText(d, code) });
  entries.push({
    name: `${S.files.dirGm}/${S.files.after(code)}`,
    data: buildAfterHtml({
      doc: d,
      code,
      sheets: [sheets[0], sheets[1]],
      keys: [keys[0], keys[1]],
    }),
  });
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
