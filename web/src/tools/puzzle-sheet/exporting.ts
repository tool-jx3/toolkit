/** 匯出（規格 F70～F75、第 3 節）：題目與解答的 PNG、玩家的 HTML、GM 說明、整組 ZIP、列印 */

import { throwIfAborted } from '@/core/encode/cancel';
import { safeFileName, zipFiles } from '@/core/files';
import { escapeHtmlAttr } from '@/core/html';
import { canvasToBlob, makeCanvas } from '@/core/image';
import { keepPuzzle } from '@/core/interactive/puzzleFrame';
import { canSeal, sealText } from '@/core/interactive/seal';
import { printPages } from '@/core/paged';
import type { ExportContext, ExportOutput } from '@/ui';
import { ensureSheetFonts } from './fonts';
import { gmText } from './gm';
import type { Puzzle } from './make';
import type { Doc } from './model';
import { buildPlayerHtml, solvedKey } from './playerHtml';
import {
  type Ctx,
  canvasMeasure,
  layoutSheet,
  type Measure,
  paintSheet,
  printPagesOf,
  type SheetLayout,
} from './sheet';
import { S } from './strings';
import { puzzleOf } from './usePuzzle';

/** 檔名的前半：標題，沒有標題時「謎題紙_找字」 */
export const fileBase = (d: Doc): string =>
  safeFileName(d.title.trim() || `${S.files.word}_${S.kinds[d.kind]}`, {
    fallback: S.files.word,
    maxLength: 40,
  });

export interface RenderOptions {
  answer: boolean;
  transparent: boolean;
  scale: number;
}

const measureFor = (d: Doc): Measure => canvasMeasure(makeCanvas(1, 1).getContext('2d') as Ctx, d);

/** 排好的一張 → canvas（p 是 null 時只有字；字型由呼叫端先載好） */
function drawLayout(d: Doc, p: Puzzle | null, layout: SheetLayout, o: RenderOptions) {
  const canvas = makeCanvas(
    Math.round(layout.width * o.scale),
    Math.round(layout.height * o.scale),
  ) as HTMLCanvasElement;
  paintSheet(canvas.getContext('2d') as Ctx, d, p, layout, o);
  return canvas;
}

export const renderSheet = (d: Doc, p: Puzzle, o: RenderOptions): HTMLCanvasElement =>
  drawLayout(d, p, layoutSheet(d, p, o.answer, measureFor(d)), o);

/** 這份設定的題目：還在產生時等背景做好（不在主執行緒重算） */
async function need(d: Doc, onProgress?: ExportContext['onProgress']): Promise<Puzzle> {
  onProgress?.(0, S.preview.waiting);
  const p = await puzzleOf(d);
  if (!p) throw new Error(S.formats.none);
  return p;
}

const details = (d: Doc) => [
  { label: S.details.kind, value: S.kinds[d.kind] },
  ...(d.kind === 'nonogram' ? [] : [{ label: S.details.seed, value: String(d.seed) }]),
];

/** 玩家的 HTML（「解開後的文字」用答案加密） */
export async function playerHtml(
  d: Doc,
  onProgress?: ExportContext['onProgress'],
): Promise<string> {
  const p = await need(d, onProgress);
  const text = d.ending.trim();
  const lock = text && canSeal() ? await sealText(solvedKey(d, p), text) : null;
  return buildPlayerHtml(d, p, lock);
}

const png = async (d: Doc, p: Puzzle, o: RenderOptions) => {
  const canvas = renderSheet(d, p, o);
  return { blob: await canvasToBlob(canvas), width: canvas.width, height: canvas.height };
};

export async function exportSheet(
  d: Doc,
  format: string,
  o: Omit<RenderOptions, 'answer'>,
  { signal, onProgress }: ExportContext,
): Promise<ExportOutput> {
  const base = fileBase(d);
  const p = await need(d, onProgress);
  throwIfAborted(signal);
  if (format === 'html') {
    const html = await playerHtml(d);
    keepPuzzle(html, S.files.html(base));
    return {
      blob: new Blob([html], { type: 'text/html;charset=utf-8' }),
      fileName: S.files.html(base),
      details: details(d),
    };
  }
  if (format === 'gm')
    return {
      blob: new Blob([gmText(d, p)], { type: 'text/plain;charset=utf-8' }),
      fileName: S.files.gm(base),
      details: details(d),
    };
  await ensureSheetFonts(d, p);
  throwIfAborted(signal);
  if (format !== 'bundle') {
    const answer = format === 'answer';
    return {
      ...(await png(d, p, { ...o, answer })),
      fileName: answer ? S.files.answer(base) : S.files.question(base),
      details: details(d),
    };
  }
  const bytes = async (b: Blob) => new Uint8Array(await b.arrayBuffer());
  const question = await png(d, p, { ...o, answer: false });
  onProgress(0.3);
  throwIfAborted(signal);
  const answer = await png(d, p, { ...o, answer: true });
  onProgress(0.6);
  throwIfAborted(signal);
  const zip = zipFiles([
    { name: S.files.question(base), data: await bytes(question.blob) },
    { name: S.files.answer(base), data: await bytes(answer.blob) },
    { name: S.files.html(base), data: await playerHtml(d) },
    { name: S.files.gm(base), data: gmText(d, p) },
  ]);
  onProgress(1);
  return {
    blob: new Blob([zip], { type: 'application/zip' }),
    fileName: S.files.bundle(base),
    details: details(d),
  };
}

const PRINT_CSS = `.pz-print{box-sizing:border-box;width:100%;height:100%;display:flex;align-items:flex-start;justify-content:center}
.pz-print img{display:block;max-width:100%;max-height:100%;object-fit:contain}`;

export type Paper = 'a4' | 'a3';
const PAPERS: Readonly<Record<Paper, { w: number; h: number }>> = {
  a4: { w: 210, h: 297 },
  a3: { w: 297, h: 420 },
};

/**
 * 列印：A4（或 A3）直式，題目一頁、解答另一頁；詞表太長時換到後面的頁（字不會縮得太小）。
 * dryRun 不真的呼叫 print()（測試用）。
 */
export async function printSheets(d: Doc, withAnswer: boolean, paper: Paper, dryRun = false) {
  const p = await need(d);
  await ensureSheetFonts(d, p);
  const measure = measureFor(d);
  const pages = (withAnswer ? [false, true] : [false]).flatMap((answer) =>
    printPagesOf(d, p, answer, measure).map(({ layout, board }) => {
      const canvas = drawLayout(d, board ? p : null, layout, {
        answer,
        transparent: false,
        scale: 2,
      });
      const alt = answer ? S.formats.answer : S.formats.question;
      return `<div class="pz-print"><img src="${canvas.toDataURL('image/png')}" alt="${escapeHtmlAttr(alt)}"></div>`;
    }),
  );
  const size = PAPERS[paper];
  return printPages({
    title: fileBase(d),
    css: `${PRINT_CSS}\n.pz-print{width:${size.w}mm;height:${size.h}mm}`,
    pages,
    size,
    dryRun,
  });
}
