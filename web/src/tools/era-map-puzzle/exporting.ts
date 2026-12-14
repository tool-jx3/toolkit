/**
 * 匯出（規格 F70～F74、F100～F108、3.10、3.13、3.15）：
 * - A、B 的地圖：兩張 PNG（1440 × 1656；50% 時 720 × 828），沒有浮水印；
 * - 解答圖：A、B 各一張，路線上的牌加框並標順序；
 * - 給玩家：A、B 各一包 ZIP（自己的地圖 PNG＋玩家的 HTML）；
 * - 對照頁：解開之後給兩人一起看的 HTML（兩張地圖、兩張解答圖、兩人的結局）；
 * - GM 整組 ZIP：A／B 資料夾的地圖與 HTML、GM 資料夾的兩張解答圖、GM 台本與對照頁、說明.txt；
 *   第三批加 GM 資料夾的 UV 版地圖（有隱形訊息的那幾張）與 CCFOLIA 房間 ZIP（A、B 各一）；
 * - UV 版地圖（第三批）：有隱形訊息的那幾張 PNG；
 * - CCFOLIA 房間（第三批）：A、B 各一個房間 ZIP（room.ts）。
 * 玩家的 HTML 在那一位有隱形訊息時內嵌 UV 版的地圖（切換 UV 燈看）。
 * 內嵌的圖（第三批修正，D55）：玩家 HTML 的地圖照舊是 PNG（可以放大 500%）；UV 版與對照頁的四張改成 JPEG（品質 0.92），
 * 範例 4 的 GM 整組從約 35 MB 降到約 25 MB。另外存的 PNG（地圖、解答圖、UV 地圖）與 CCFOLIA 房間的圖照舊。
 * 檔名都帶 FILE 代碼（同一份題目的 A、B 代碼相同）。先等字型與圖片。
 * 號碼鎖每次匯出都重新產生鹽與 IV（同一份題目的 HTML 每次的加密內容不同；解得開的號碼一樣）。
 */
import { loadAssetBitmaps } from '@/core/assets';
import { throwIfAborted } from '@/core/encode/cancel';
import { yieldToEventLoop } from '@/core/encode/frames';
import { type ZipEntry, zipFiles } from '@/core/files';
import { canvasToBlob } from '@/core/image';
import type { PaperCache } from '@/core/paperAging';
import type { ExportBatchOutput, ExportContext, ExportOutput } from '@/ui';
import { ensureSheetFonts } from './fonts';
import { mapAssets } from './images';
import { sealText, toBase64 } from './lock';
import { type Doc, docImageIds, SIDES, type Side, sideLetter } from './model';
import { buildAfterHtml, buildPlayerHtml } from './playerHtml';
import { fileCodeOf } from './puzzle';
import { type MapBitmap, renderSheet, renderSheetPng, type SheetOptions } from './render';
import { scriptText } from './script';
import { S } from './strings';
import { hasUv } from './uv';

async function prepare(d: Doc): Promise<(s: Side) => MapBitmap | null> {
  await ensureSheetFonts(d);
  const bitmaps = await loadAssetBitmaps(mapAssets, docImageIds(d));
  return (s) => {
    const im = d.map.images[s];
    return im ? (bitmaps.get(im.id) ?? null) : null;
  };
}

/** 內嵌用的 JPEG 品質（UV 版、對照頁；D55） */
export const EMBED_JPEG_QUALITY = 0.92;

async function dataUrl(blob: Blob): Promise<string> {
  return `data:${blob.type || 'image/png'};base64,${toBase64(new Uint8Array(await blob.arrayBuffer()))}`;
}

/** 畫一張，回傳 PNG（存檔用）與內嵌用的 JPEG（jpeg＝true 時） */
async function sheetBlobs(
  d: Doc,
  s: Side,
  image: MapBitmap | null,
  opts: SheetOptions & { scale?: number },
  jpeg: boolean,
): Promise<{ png: Blob; jpeg: Blob | null; width: number; height: number }> {
  const canvas = renderSheet(d, s, image, opts);
  return {
    png: await canvasToBlob(canvas, 'image/png'),
    jpeg: jpeg ? await canvasToBlob(canvas, 'image/jpeg', EMBED_JPEG_QUALITY) : null,
    width: canvas.width,
    height: canvas.height,
  };
}

/** 這一邊玩家看到的結局（共用或各自） */
export const endingOf = (d: Doc, s: Side): string =>
  (d.story.separateEndings ? d.story.endings[s] : d.story.ending).trim();

/** 玩家的 HTML（地圖 PNG 已經畫好時直接用；uv＝內嵌的 UV 版〔JPEG〕，那一位沒有隱形訊息時 null） */
export async function playerHtmlOf(
  d: Doc,
  s: Side,
  png: Blob,
  code = fileCodeOf(d),
  uv: Blob | null = null,
): Promise<string> {
  const sealed = d.story.autoUnlock ? await sealText(d.answer, endingOf(d, s)) : null;
  return buildPlayerHtml({
    doc: d,
    side: s,
    code,
    sheetSrc: await dataUrl(png),
    uvSrc: uv ? await dataUrl(uv) : null,
    sealed,
  });
}

/** 那一位的 UV 版（PNG＋內嵌用的 JPEG；沒有隱形訊息時 null） */
async function uvOf(
  d: Doc,
  s: Side,
  image: MapBitmap | null,
  scale: number,
  code: string,
  cache?: PaperCache,
): Promise<{ png: Blob; jpeg: Blob } | null> {
  if (!hasUv(d, s)) return null;
  const r = await sheetBlobs(d, s, image, { uv: true, scale, code, cache }, true);
  return r.jpeg ? { png: r.png, jpeg: r.jpeg } : null;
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
      const r = await sheetBlobs(d, s, image(s), { answer, scale, code }, true);
      urls.push(await dataUrl(r.jpeg ?? r.png));
    }
  return buildAfterHtml({ doc: d, code, sheets: [urls[0], urls[1]], keys: [urls[2], urls[3]] });
}

/** 工具裡「在新視窗試看」：玩家的 HTML（100%） */
export async function playerHtmlNow(d: Doc, s: Side): Promise<string> {
  const code = fileCodeOf(d);
  const image = await prepare(d);
  const cache: PaperCache = new Map();
  const r = await renderSheetPng(d, s, image(s), { answer: false, scale: 1, code, cache });
  const uv = await uvOf(d, s, image(s), 1, code, cache);
  return playerHtmlOf(d, s, r.blob, code, uv?.jpeg ?? null);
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

/** GM 台本（TXT；沒有像素尺寸。內容和「GM 台本」區塊的下載相同） */
export function exportScript(d: Doc): ExportOutput {
  const code = fileCodeOf(d);
  return {
    blob: new Blob([scriptText(d, code)], { type: 'text/plain;charset=utf-8' }),
    fileName: S.files.script(code),
    details: details(d, code),
  };
}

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
  const cache: PaperCache = new Map();
  const files: ExportOutput[] = [];
  for (const s of SIDES) {
    const L = sideLetter(s);
    throwIfAborted(signal);
    onProgress(s / 2, S.progress.sheet(L));
    await yieldToEventLoop();
    const r = await renderSheetPng(d, s, image(s), { answer: false, scale, code, cache });
    const uv = await uvOf(d, s, image(s), scale, code, cache);
    throwIfAborted(signal);
    onProgress(s / 2 + 0.25, S.progress.html(L));
    await yieldToEventLoop();
    const html = await playerHtmlOf(d, s, r.blob, code, uv?.jpeg ?? null);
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
  const cache: PaperCache = new Map();
  const entries: ZipEntry[] = [];
  let size = { width: 0, height: 0 };
  const sheets: string[] = [];
  const keys: string[] = [];
  const jobs: { side: Side; answer: boolean }[] = [
    { side: 0, answer: false },
    { side: 1, answer: false },
    { side: 0, answer: true },
    { side: 1, answer: true },
  ];
  /* 進度：4 張圖、2 個房間、打包 */
  const total = jobs.length + SIDES.length + 1;
  for (const [i, job] of jobs.entries()) {
    throwIfAborted(signal);
    const L = sideLetter(job.side);
    onProgress(i / total, job.answer ? S.progress.answer(L) : S.progress.sheet(L));
    await yieldToEventLoop();
    const r = await sheetBlobs(
      d,
      job.side,
      image(job.side),
      { answer: job.answer, scale, code, cache },
      true,
    );
    if (!size.width) size = { width: r.width, height: r.height };
    const dir = job.answer ? S.files.dirGm : job.side === 0 ? S.files.dirA : S.files.dirB;
    const name = job.answer ? S.files.answer(L, code) : S.files.sheet(L, code);
    entries.push({ name: `${dir}/${name}`, data: new Uint8Array(await r.png.arrayBuffer()) });
    if (job.answer) {
      keys.push(await dataUrl(r.jpeg ?? r.png));
      continue;
    }
    sheets.push(await dataUrl(r.jpeg ?? r.png));
    const uv = await uvOf(d, job.side, image(job.side), scale, code, cache);
    if (uv)
      entries.push({
        name: `${S.files.dirGm}/${S.files.uvSheet(L, code)}`,
        data: new Uint8Array(await uv.png.arrayBuffer()),
      });
    entries.push({
      name: `${dir}/${S.files.playerHtml(L, code)}`,
      data: await playerHtmlOf(d, job.side, r.png, code, uv?.jpeg ?? null),
    });
  }
  for (const s of SIDES) {
    throwIfAborted(signal);
    const L = sideLetter(s);
    onProgress((jobs.length + s) / total, S.progress.room(L));
    await yieldToEventLoop();
    entries.push({
      name: `${S.files.dirGm}/${S.files.room(L, code)}`,
      data: await (await import('./room')).buildPlayerRoom(d, s, image(s), code),
      level: 0,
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
  onProgress((total - 1) / total, S.progress.zip);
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

/** UV 版地圖：有隱形訊息的那幾張（第三批） */
export async function exportUv(
  d: Doc,
  scale: number,
  { signal, onProgress }: ExportContext,
): Promise<ExportBatchOutput> {
  const code = fileCodeOf(d);
  const image = await prepare(d);
  const cache: PaperCache = new Map();
  const withUv = SIDES.filter((s) => hasUv(d, s));
  const files: ExportOutput[] = [];
  for (const [k, s] of withUv.entries()) {
    throwIfAborted(signal);
    onProgress(k / withUv.length, S.progress.uv(sideLetter(s)));
    await yieldToEventLoop();
    const r = await renderSheetPng(d, s, image(s), { uv: true, scale, code, cache });
    files.push({
      blob: r.blob,
      fileName: S.files.uvSheet(sideLetter(s), code),
      width: r.width,
      height: r.height,
    });
  }
  onProgress(1);
  return { files, zipName: S.files.uvBatch(code), details: details(d, code) };
}

/** CCFOLIA 房間：A、B 各一個房間 ZIP（第三批；盤面固定 2160 × 1656，和匯出的倍率無關） */
export async function exportRooms(
  d: Doc,
  { signal, onProgress }: ExportContext,
): Promise<ExportBatchOutput> {
  const code = fileCodeOf(d);
  const image = await prepare(d);
  /* 房間 ZIP 的程式（@/ccfolia）按下匯出才載入 */
  const { buildPlayerRoom, ROOM_H, ROOM_W } = await import('./room');
  const files: ExportOutput[] = [];
  for (const s of SIDES) {
    throwIfAborted(signal);
    const L = sideLetter(s);
    onProgress(s / 2, S.progress.room(L));
    await yieldToEventLoop();
    const bytes = await buildPlayerRoom(d, s, image(s), code);
    files.push({
      blob: new Blob([bytes as BlobPart], { type: 'application/zip' }),
      fileName: S.files.room(L, code),
      width: ROOM_W,
      height: ROOM_H,
    });
  }
  onProgress(1);
  return { files, zipName: S.files.roomsBatch(code), details: details(d, code) };
}
