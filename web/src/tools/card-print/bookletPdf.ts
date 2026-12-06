/**
 * 小冊子的 PDF（規格 3.5～3.7）：讀原稿（pdf-lib），每張紙兩頁：外面、裡面，原稿的頁以 Form XObject 嵌入
 * （向量，不重新壓縮；每一頁只嵌入一次）。原稿每頁看得到的範圍是 CropBox，/Rotate 照著轉。
 */
import { throwIfAborted } from '@/core/encode/cancel';
import { chain, type Mat, mmToPt, pdfFromPage, ptToMm } from './geometry';
import {
  imposeOrder,
  innerSideMatrix,
  type PageBox,
  type Sheet,
  sidePlacements,
  visibleSize,
} from './impose';
import { type BookletSettings, paperSize } from './model';
import { drawXObject, type PdfLib } from './pdfDraw';

export class BookletPdfError extends Error {
  constructor(readonly code: 'encrypted' | 'broken' | 'empty') {
    super(code);
    this.name = 'BookletPdfError';
  }
}

export interface SourceInfo {
  pages: number;
  boxes: PageBox[];
  /** 頁面沒有內容（空白頁）：這一頁不嵌入 */
  empty: boolean[];
}

type PDFDocument = import('pdf-lib').PDFDocument;

/** 讀原稿（加密的不行） */
export async function loadSource(lib: PdfLib, bytes: Uint8Array): Promise<PDFDocument> {
  let doc: PDFDocument;
  try {
    doc = await lib.PDFDocument.load(bytes, { updateMetadata: false, ignoreEncryption: true });
  } catch (e) {
    if (e instanceof lib.EncryptedPDFError) throw new BookletPdfError('encrypted');
    throw new BookletPdfError('broken');
  }
  if (doc.isEncrypted) throw new BookletPdfError('encrypted');
  if (doc.getPageCount() < 1) throw new BookletPdfError('empty');
  return doc;
}

/** 每一頁看得到的範圍（CropBox 和 MediaBox 的交集）與 /Rotate */
export function sourceInfo(doc: PDFDocument): SourceInfo {
  const boxes: PageBox[] = [];
  const empty: boolean[] = [];
  for (const page of doc.getPages()) {
    const m = page.getMediaBox();
    const c = page.getCropBox();
    const x = Math.max(m.x, c.x);
    const y = Math.max(m.y, c.y);
    const r = Math.min(m.x + m.width, c.x + c.width);
    const t = Math.min(m.y + m.height, c.y + c.height);
    const box =
      r > x && t > y ? { x, y, w: r - x, h: t - y } : { x: m.x, y: m.y, w: m.width, h: m.height };
    const angle = (((page.getRotation().angle % 360) + 360) % 360) as number;
    boxes.push({ box, rotate: angle % 90 === 0 ? angle : 0 });
    empty.push(!page.node.Contents());
  }
  return { pages: boxes.length, boxes, empty };
}

/** 小冊子的紙（mm，橫式）：「原稿兩頁並排」＝第一頁看得到的寬 × 2、高 */
export function bookletPaper(
  s: BookletSettings,
  boxes: readonly PageBox[],
): { w: number; h: number } {
  if (s.paper.preset === 'match' && boxes[0]) {
    const v = visibleSize(boxes[0]);
    return { w: ptToMm(v.w) * 2, h: ptToMm(v.h) };
  }
  return paperSize({ ...s.paper, orientation: 'landscape' });
}

/** XObject 的 BBox（pt，y 向上）→ 看得到的那一頁的單位正方形（左上原點、y 向下） */
export function formToVisibleUnit(p: PageBox): Mat {
  const toUnit: Mat = [1 / p.box.w, 0, 0, 1 / p.box.h, 0, 0];
  /* 單位正方形（y 向上）順時針轉 rotate 度 */
  const rot: Mat =
    p.rotate === 90
      ? [0, -1, 1, 0, 0, 1]
      : p.rotate === 180
        ? [-1, 0, 0, -1, 1, 1]
        : p.rotate === 270
          ? [0, 1, -1, 0, 1, 0]
          : [1, 0, 0, 1, 0, 0];
  const upToDown: Mat = [1, 0, 0, -1, 0, 1];
  return chain(upToDown, rot, toUnit);
}

export interface BookletBuildOptions {
  signal?: AbortSignal;
  onProgress?: (done: number, total: number) => void;
}

export async function buildBookletPdf(
  bytes: Uint8Array,
  s: BookletSettings,
  title: string,
  { signal, onProgress }: BookletBuildOptions = {},
): Promise<Uint8Array> {
  const lib: PdfLib = await import('pdf-lib');
  const src = await loadSource(lib, bytes);
  const info = sourceInfo(src);
  const plan = imposeOrder(info.pages, s);
  const paper = bookletPaper(s, info.boxes);
  const toPdf = pdfFromPage(paper.h);
  const inner = innerSideMatrix(paper, s);

  const out = await lib.PDFDocument.create();
  out.setTitle(title);
  out.setCreator('TRPG Toolkit');
  out.setProducer('TRPG Toolkit（pdf-lib）');

  /* 每一頁只嵌入一次（同一次呼叫：共用的資源只複製一次） */
  const wanted = info.boxes.map((_, i) => i).filter((i) => !info.empty[i]);
  const forms = await out.embedPages(
    wanted.map((i) => src.getPage(i)),
    wanted.map((i) => {
      const b = info.boxes[i].box;
      return { left: b.x, bottom: b.y, right: b.x + b.w, top: b.y + b.h };
    }),
  );
  const formOf = new Map(wanted.map((i, k) => [i, forms[k]]));

  const side = (sheet: Sheet, which: 'outer' | 'inner') => {
    throwIfAborted(signal);
    const page = out.addPage([mmToPt(paper.w), mmToPt(paper.h)]);
    const outer = which === 'inner' ? chain(toPdf, inner) : toPdf;
    for (const p of sidePlacements(sheet[which], sheet, info.boxes, paper, s)) {
      const form = formOf.get(p.page);
      if (!form) continue;
      drawXObject(
        lib,
        page,
        form.ref,
        'EmbeddedPdfPage',
        outer,
        /* 嵌入的頁自己的 /Matrix 已經把 CropBox 的左下角移到原點 */
        chain(p.matrix, formToVisibleUnit(info.boxes[p.page])),
        null,
        false,
      );
    }
  };

  const total = plan.sheets.length * 2;
  let done = 0;
  for (const sheet of plan.sheets) {
    side(sheet, 'outer');
    onProgress?.(++done, total);
    side(sheet, 'inner');
    onProgress?.(++done, total);
  }
  throwIfAborted(signal);
  return out.save();
}
