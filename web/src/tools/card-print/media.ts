/**
 * 卡片的圖與小冊子的 PDF：
 * - 加入圖片（選檔、拖放、貼上；ZIP 裡的圖也讀出來）→ 整理成列印用的圖（printableImage）→ 存進資產庫；
 * - 清單的小縮圖（網址）與預覽用的圖（長邊 400 px，最近用到的留在記憶體）；
 * - 讀 PDF：檢查、存進資產庫、用 pdf-lib 讀頁面資訊（CropBox、/Rotate）。
 */
import { useEffect, useState } from 'react';
import { type AssetImageRef, splitImageFiles } from '@/core/assets';
import { unzipFiles, zipUncompressedSize } from '@/core/files';
import type { SentCard, SentCards } from '@/core/handoff/cards';
import { pageImageSaves } from '@/core/storage';
import { loadSource, sourceInfo } from './bookletPdf';
import { CARDS_MAX, type CardItem, nameFromFile, newId, type PrintDoc } from './model';
import { jpegOrientation, pngPassthrough } from './pngImage';
import { sniffType } from './raster';
import { addCards, assets, docNow, edit, pdfAssets, useRuntime } from './store';
import { S } from './strings';

/** 加入時的長邊上限（2048 px：撲克牌大小約 600 dpi、大塔羅約 350 dpi） */
export const CARD_IMAGE_MAX_SIDE = 2048;
/** ZIP 解開後的上限 */
const ZIP_MAX_BYTES = 1024 * 1024 * 1024;

export interface BatchNotice {
  title: string;
  description?: string;
  tone: 'success' | 'warning' | 'danger' | 'info';
}

const isZip = (f: File): boolean =>
  /\.zip$/i.test(f.name) ||
  f.type === 'application/zip' ||
  f.type === 'application/x-zip-compressed';

const MIME: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif',
  bmp: 'image/bmp',
};

/** ZIP 裡的圖片（依檔名的自然順序） */
async function imagesInZip(file: File, notes: string[]): Promise<File[]> {
  let bytes: Uint8Array;
  try {
    bytes = new Uint8Array(await file.arrayBuffer());
    if (zipUncompressedSize(bytes) > ZIP_MAX_BYTES) {
      notes.push(S.zipTooBig(file.name));
      return [];
    }
  } catch {
    notes.push(S.zipBad(file.name));
    return [];
  }
  const entries = unzipFiles(bytes)
    .filter((e) => {
      const base = e.name.split('/').pop() ?? '';
      return !base.startsWith('.') && !e.name.startsWith('__MACOSX/');
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'zh-Hant', { numeric: true }));
  const out: File[] = [];
  for (const e of entries) {
    const ext = /\.([a-z0-9]+)$/i.exec(e.name)?.[1]?.toLowerCase() ?? '';
    if (!MIME[ext]) continue;
    out.push(
      new File([e.data as Uint8Array<ArrayBuffer>], e.name.split('/').pop() ?? e.name, {
        type: MIME[ext],
      }),
    );
  }
  if (!out.length) notes.push(S.zipEmpty(file.name));
  return out;
}

/** 讀一批檔案成圖片（照放進來的順序；ZIP 展開；不是圖片的列在 notes） */
async function collectImages(files: readonly File[], notes: string[]): Promise<File[]> {
  const out: File[] = [];
  for (const f of files) {
    if (isZip(f)) {
      out.push(...(await imagesInZip(f, notes)));
      continue;
    }
    const { images } = await splitImageFiles([f]);
    if (images.length) out.push(f);
    else notes.push(S.notImage(f.name));
  }
  return out;
}

/**
 * 整理成列印用的圖：長邊超過 2048 px 時縮小；有透明的 PNG 與 WebP、GIF、AVIF、BMP 鋪在白底上存成不透明的 PNG
 * （印在白紙上看起來一樣；PDF 可以不解碼直接放進去，見 pngImage.ts）。不必改的 JPEG 與不透明的 PNG 照原檔。
 */
async function printableImage(file: Blob): Promise<{ blob: Blob; width: number; height: number }> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffType(bytes);
  const bmp = await createImageBitmap(file);
  try {
    const { width, height } = bmp;
    if (width < 1 || height < 1) throw new Error('empty image');
    const long = Math.max(width, height);
    const keep =
      long <= CARD_IMAGE_MAX_SIDE &&
      ((type === 'jpg' && jpegOrientation(bytes) <= 1) ||
        (type === 'png' && !!pngPassthrough(bytes)));
    if (keep)
      return {
        blob: new Blob([bytes as Uint8Array<ArrayBuffer>], { type: file.type }),
        width,
        height,
      };
    const k = Math.min(1, CARD_IMAGE_MAX_SIDE / long);
    const w = Math.max(1, Math.round(width * k));
    const h = Math.max(1, Math.round(height * k));
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    /* 不透明的畫布存成 PNG 時是 RGB（Chrome、Firefox） */
    const ctx = c.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('no 2d context');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bmp, 0, 0, w, h);
    const mime = type === 'jpg' ? 'image/jpeg' : 'image/png';
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, mime, 0.92));
    if (!blob) throw new Error('toBlob');
    return { blob, width: w, height: h };
  } finally {
    bmp.close?.();
  }
}

/** 存進資產庫 */
async function storeOne(file: File): Promise<{ ref: AssetImageRef; persisted: boolean }> {
  const img = await printableImage(file);
  const added = await assets.add(img.blob);
  return {
    ref: { id: added.id, name: file.name, width: img.width, height: img.height },
    persisted: added.persisted,
  };
}

/**
 * 加入卡片（每張圖一張卡）。
 * 選檔、拖放、貼上都走這裡：這段工作登記在 pageImageSaves（匯出、存專案檔前會等它；2026-12-10）。
 */
export function addCardFiles(files: readonly File[]): Promise<BatchNotice | null> {
  return pageImageSaves().track(addCardFilesNow(files));
}

async function addCardFilesNow(files: readonly File[]): Promise<BatchNotice | null> {
  if (!files.length) return null;
  const notes: string[] = [];
  const images = await collectImages(files, notes);
  const room = Math.max(0, CARDS_MAX - docNow().cards.cards.length);
  if (images.length > room) notes.push(S.tooMany(CARDS_MAX));
  const cards: CardItem[] = [];
  let notSaved = false;
  for (const f of images.slice(0, room)) {
    try {
      const r = await storeOne(f);
      if (!r.persisted) notSaved = true;
      cards.push({ id: newId(), name: nameFromFile(f.name), front: r.ref, back: null, count: 1 });
    } catch {
      notes.push(S.readError(f.name));
    }
  }
  const added = cards.length ? addCards(cards) : 0;
  if (notSaved) notes.push(S.notSaved);
  if (!added)
    return { title: S.addFailed, description: notes.join('；') || undefined, tone: 'danger' };
  return {
    title: S.added(added),
    description: notes.join('；') || undefined,
    tone: notes.length ? 'warning' : 'success',
  };
}

/** 別的工具送來的一組卡（正反面配好）；清單是空的時，成品大小照送來的設定 */
export function addSentCards({ cards, sizeMm }: SentCards): Promise<BatchNotice> {
  return pageImageSaves().track(addSentCardsNow(cards, sizeMm));
}

async function addSentCardsNow(
  sent: readonly SentCard[],
  size: SentCards['sizeMm'],
): Promise<BatchNotice> {
  const notes: string[] = [];
  const empty = !docNow().cards.cards.length;
  const room = Math.max(0, CARDS_MAX - docNow().cards.cards.length);
  if (sent.length > room) notes.push(S.tooMany(CARDS_MAX));
  const store = async (blob: Blob, name: string) => {
    const r = await storeOne(new File([blob], `${name}.png`, { type: blob.type }));
    if (!r.persisted && !notes.includes(S.notSaved)) notes.push(S.notSaved);
    return r.ref;
  };
  const made: CardItem[] = [];
  for (const c of sent.slice(0, room)) {
    try {
      const front = await store(c.front, c.name);
      const back = c.back ? await store(c.back, `${c.name}（背面）`) : null;
      made.push({ id: newId(), name: c.name, front, back, count: 1 });
    } catch {
      notes.push(S.readError(c.name));
    }
  }
  if (!made.length) return { title: S.addFailed, description: notes.join('；'), tone: 'danger' };
  addCards(made, empty ? size : null);
  return {
    title: S.added(made.length),
    description: notes.join('；') || undefined,
    tone: notes.length ? 'warning' : 'success',
  };
}

/**
 * 一張背面（共用的或某一張卡的）；回傳圖或通知。
 * 選檔、拖放、貼上都走這裡：這段工作登記在 pageImageSaves（匯出、存專案檔前會等它；2026-12-10）。
 */
export function loadBackFile(
  files: readonly File[],
  apply: (ref: CardItem['front']) => void,
): Promise<BatchNotice | null> {
  return pageImageSaves().track(loadBackFileNow(files, apply));
}

async function loadBackFileNow(
  files: readonly File[],
  apply: (ref: CardItem['front']) => void,
): Promise<BatchNotice | null> {
  if (!files.length) return null;
  const notes: string[] = [];
  const images = await collectImages(files, notes);
  const first = images[0];
  if (!first)
    return { title: S.addFailed, description: notes.join('；') || undefined, tone: 'danger' };
  try {
    const r = await storeOne(first);
    apply(r.ref);
    if (!r.persisted) notes.push(S.notSaved);
    return notes.length
      ? { title: S.backSet, description: notes.join('；'), tone: 'warning' }
      : null;
  } catch {
    return { title: S.addFailed, description: S.readError(first.name), tone: 'danger' };
  }
}

/* ---------- 縮圖與預覽用的圖 ---------- */

async function smallCanvas(id: string, maxSide: number) {
  const blob = await assets.get(id);
  if (!blob) return null;
  const bmp = await createImageBitmap(blob);
  try {
    const k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    const w = Math.max(1, Math.round(bmp.width * k));
    const h = Math.max(1, Math.round(bmp.height * k));
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bmp, 0, 0, w, h);
    return c;
  } finally {
    bmp.close?.();
  }
}

/** 一次只解碼兩張（很多張卡同時要縮圖時） */
let running = 0;
const waiting: (() => void)[] = [];
async function limited<T>(fn: () => Promise<T>): Promise<T> {
  if (running >= 2) await new Promise<void>((r) => waiting.push(r));
  running++;
  try {
    return await fn();
  } finally {
    running--;
    waiting.shift()?.();
  }
}

const thumbs = new Map<string, Promise<string | null>>();
/** 清單的小縮圖（長邊 96 px 的 PNG 網址；同一張圖只做一次） */
export function thumbUrl(id: string): Promise<string | null> {
  let hit = thumbs.get(id);
  if (!hit) {
    hit = limited(async () => {
      const c = await smallCanvas(id, 96);
      if (!c) return null;
      const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/png'));
      return blob ? URL.createObjectURL(blob) : null;
    }).catch(() => null);
    thumbs.set(id, hit);
    void hit.then((u) => {
      if (u === null) thumbs.delete(id);
    });
  }
  return hit;
}

export function useThumbUrl(id: string | null | undefined): string | null | undefined {
  const [url, setUrl] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    setUrl(undefined);
    if (!id) {
      setUrl(null);
      return;
    }
    void thumbUrl(id).then((u) => alive && setUrl(u));
    return () => {
      alive = false;
    };
  }, [id]);
  return url;
}

/** 預覽用的圖：長邊 400 px，最近用到的 120 張留在記憶體 */
export const PREVIEW_MAX_SIDE = 400;
const PREVIEW_KEEP = 120;
const previews = new Map<string, Promise<HTMLCanvasElement | null>>();

export function previewImage(id: string): Promise<HTMLCanvasElement | null> {
  const hit = previews.get(id);
  if (hit) {
    previews.delete(id);
    previews.set(id, hit);
    return hit;
  }
  const p = limited(() => smallCanvas(id, PREVIEW_MAX_SIDE)).catch(() => null);
  previews.set(id, p);
  void p.then((c) => {
    if (!c) previews.delete(id);
  });
  while (previews.size > PREVIEW_KEEP) {
    const oldest = previews.keys().next().value as string;
    previews.delete(oldest);
  }
  return p;
}

/* ---------- 小冊子的 PDF ---------- */

/** PDF 的上限 200 MB、超過 50 MB 時提醒（1 MB＝10⁶；2026-12-10 和全站的大小統一，以前 × 1024²） */
export const PDF_MAX_BYTES = 200_000_000;
export const PDF_LARGE_BYTES = 50_000_000;

const isPdfHead = (b: Uint8Array) => {
  /* %PDF- 可以不在最前面（前面有雜訊的檔），找前 1 KB */
  const s = String.fromCharCode(...b.subarray(0, 1024));
  return s.includes('%PDF-');
};

function errorText(e: unknown): string {
  const code = (e as { code?: string } | null)?.code;
  if (code === 'encrypted') return S.pdfEncrypted;
  if (code === 'empty') return S.pdfEmpty;
  return S.pdfBroken;
}

/** 讀頁面資訊（主執行緒的 pdf-lib；只讀結構，不畫） */
export async function readPdfInfo(bytes: Uint8Array) {
  const lib = await import('pdf-lib');
  const doc = await loadSource(lib, bytes);
  return sourceInfo(doc);
}

/**
 * 放進一份 PDF（換掉原本的）。
 * 選檔、拖放、貼上都走這裡：這段工作登記在 pageImageSaves（匯出、存專案檔前會等它；2026-12-10）。
 * 種類是「檔案」：等到上限時提示「有檔案還沒處理好」，不寫「圖片」（2026-12-10，第三批）。
 */
export function loadPdfFile(files: readonly File[]): Promise<BatchNotice | null> {
  return pageImageSaves().track(loadPdfFileNow(files), 'file');
}

async function loadPdfFileNow(files: readonly File[]): Promise<BatchNotice | null> {
  const file = files[0];
  if (!file) return null;
  if (file.size > PDF_MAX_BYTES)
    return { title: S.pdfFailed, description: S.pdfTooBig(file.name), tone: 'danger' };
  let bytes: Uint8Array;
  try {
    bytes = new Uint8Array(await file.arrayBuffer());
  } catch {
    return { title: S.pdfFailed, description: S.readError(file.name), tone: 'danger' };
  }
  if (!isPdfHead(bytes))
    return { title: S.pdfFailed, description: S.pdfNotPdf(file.name), tone: 'danger' };
  useRuntime.setState({ pdfStatus: 'loading', pdfError: null });
  let info: Awaited<ReturnType<typeof readPdfInfo>>;
  try {
    info = await readPdfInfo(bytes);
  } catch (e) {
    const prev = useRuntime.getState().pdf;
    useRuntime.setState({ pdfStatus: prev ? 'ready' : 'none', pdfError: null });
    return { title: S.pdfFailed, description: errorText(e), tone: 'danger' };
  }
  const added = await pdfAssets.add(
    new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' }),
  );
  useRuntime.setState({
    pdf: { id: added.id, boxes: info.boxes },
    pdfStatus: 'ready',
    pdfError: null,
  });
  edit((d: PrintDoc) => {
    d.booklet.source = { id: added.id, name: file.name, bytes: file.size, pages: info.pages };
  });
  const notes: string[] = [];
  if (file.size > PDF_LARGE_BYTES) notes.push(S.pdfLarge);
  if (!added.persisted) notes.push(S.pdfNotSaved);
  return {
    title: S.pdfLoaded(file.name),
    description: notes.join('；') || undefined,
    tone: notes.length ? 'warning' : 'success',
  };
}

/** 開頁、復原、開專案檔之後：目前的 PDF 的頁面資訊（還沒讀過時從資產庫讀） */
export async function syncPdf(id: string | null): Promise<void> {
  const rt = useRuntime.getState();
  if (!id) {
    if (rt.pdf || rt.pdfStatus !== 'none')
      useRuntime.setState({ pdf: null, pdfStatus: 'none', pdfError: null });
    return;
  }
  if (rt.pdf?.id === id) {
    if (rt.pdfStatus !== 'ready') useRuntime.setState({ pdfStatus: 'ready', pdfError: null });
    return;
  }
  useRuntime.setState({ pdf: null, pdfStatus: 'loading', pdfError: null });
  const blob = await pdfAssets.get(id);
  if (currentSourceId() !== id) return;
  if (!blob) {
    useRuntime.setState({ pdfStatus: 'missing', pdfError: S.pdfMissing });
    return;
  }
  try {
    const info = await readPdfInfo(new Uint8Array(await blob.arrayBuffer()));
    if (currentSourceId() !== id) return;
    useRuntime.setState({ pdf: { id, boxes: info.boxes }, pdfStatus: 'ready', pdfError: null });
  } catch (e) {
    if (currentSourceId() !== id) return;
    useRuntime.setState({ pdfStatus: 'error', pdfError: errorText(e) });
  }
}

const currentSourceId = () => docNow().booklet.source?.id ?? null;
