/**
 * 匯出：卡牌的 PDF、小冊子的 PDF、雙面對位測試頁（說明文字在這裡畫成 PNG）。
 */
import { downloadBytes } from '@/core/files';
import type { PdfCard } from './cardsPdf';
import { makeBookletPdf, makeCalibrationPdf, makeCardsPdf } from './client';
import type { Mat } from './geometry';
import { backPageMatrix } from './layout';
import { type BookletSettings, backOf, type CardsSettings, type PrintDoc } from './model';
import { assets, pdfAssets } from './store';
import { S } from './strings';

export class MissingImagesError extends Error {
  constructor(readonly count: number) {
    super('missing');
    this.name = 'MissingImagesError';
  }
}

const stamp = (d = new Date()) =>
  `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;

/** 卡牌：用到的圖從資產庫讀出來，交給 Worker 產生 PDF */
export async function exportCards(
  doc: PrintDoc,
  opts: { signal?: AbortSignal; onProgress?: (d: number, t: number) => void },
): Promise<{ bytes: Uint8Array; fileName: string }> {
  const shared = doc.cards.back;
  const cards: PdfCard[] = doc.cards.cards.map((c) => {
    const back = backOf(c, shared);
    return {
      front: { id: c.front.id, width: c.front.width, height: c.front.height },
      back: back ? { id: back.id, width: back.width, height: back.height } : null,
      count: c.count,
    };
  });
  const ids = new Set<string>();
  for (const c of cards) {
    ids.add(c.front.id);
    if (c.back && doc.cards.settings.duplex !== 'front') ids.add(c.back.id);
  }
  const blobs = new Map<string, Blob>();
  let missing = 0;
  for (const id of ids) {
    const b = await assets.get(id);
    if (b) blobs.set(id, b);
    else missing++;
  }
  if (missing) throw new MissingImagesError(missing);
  const name = `${S.cardsFile}_${stamp()}`;
  const bytes = await makeCardsPdf(
    { settings: doc.cards.settings, cards, title: name },
    blobs,
    opts,
  );
  return { bytes, fileName: `${name}.pdf` };
}

export async function exportBooklet(
  doc: PrintDoc,
  opts: { signal?: AbortSignal; onProgress?: (d: number, t: number) => void },
): Promise<{ bytes: Uint8Array; fileName: string }> {
  const src = doc.booklet.source;
  if (!src) throw new MissingImagesError(1);
  const blob = await pdfAssets.get(src.id);
  if (!blob) throw new MissingImagesError(1);
  const base = src.name.replace(/\.pdf$/i, '') || 'booklet';
  const name = S.bookletFile(base);
  const bytes = await makeBookletPdf(blob, doc.booklet.settings, name, opts);
  return { bytes, fileName: `${name}.pdf` };
}

export function savePdf(bytes: Uint8Array, fileName: string): void {
  downloadBytes(bytes, fileName, 'application/pdf');
}

/* ---------- 對位測試頁 ---------- */

/** 說明文字畫成 PNG（寬 widthMm，300 dpi） */
async function labelPng(text: string, widthMm: number, heightMm: number): Promise<Uint8Array> {
  const pxPerMm = 300 / 25.4;
  const w = Math.round(widthMm * pxPerMm);
  const h = Math.round(heightMm * pxPerMm);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('no 2d context');
  ctx.fillStyle = '#000000';
  const size = Math.round(3.2 * pxPerMm);
  ctx.font = `${size}px "Noto Sans TC", "Microsoft JhengHei", "PingFang TC", sans-serif`;
  ctx.textBaseline = 'top';
  /* 逐字換行 */
  const lines: string[] = [];
  let line = '';
  for (const ch of text) {
    if (ctx.measureText(line + ch).width > w && line) {
      lines.push(line);
      line = ch;
    } else line += ch;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => {
    ctx.fillText(l, 0, i * size * 1.45);
  });
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/png'));
  if (!blob) throw new Error('toBlob');
  return new Uint8Array(await blob.arrayBuffer());
}

export async function exportCalibration(
  page: { w: number; h: number },
  backPage: Mat,
  paperName: string,
): Promise<{ bytes: Uint8Array; fileName: string }> {
  const widthMm = Math.min(page.w - 20, 150);
  const heightMm = 16;
  const [front, back] = await Promise.all([
    labelPng(S.calibrationFront, widthMm, heightMm),
    labelPng(S.calibrationBack, widthMm, heightMm),
  ]);
  const name = S.calibrationName(paperName);
  const bytes = await makeCalibrationPdf({
    pageW: page.w,
    pageH: page.h,
    backPage,
    labels: { front, back, widthMm, heightMm },
    title: name,
  });
  return { bytes, fileName: `${name}.pdf` };
}

/** 卡牌的測試頁：同樣的紙與翻頁方式（只印正面時當長邊翻） */
export function cardsCalibrationMatrix(s: CardsSettings, page: { w: number; h: number }): Mat {
  return backPageMatrix(page.w, page.h, s.duplex === 'front' ? 'long' : s.duplex);
}

/** 小冊子的測試頁：橫的紙，短邊翻＝左右鏡射、長邊翻＝上下鏡射 */
export function bookletCalibrationMatrix(s: BookletSettings, page: { w: number; h: number }): Mat {
  return s.flip === 'short' ? [-1, 0, 0, 1, page.w, 0] : [1, 0, 0, -1, 0, page.h];
}
