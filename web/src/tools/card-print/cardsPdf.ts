/**
 * 卡牌的 PDF（規格 3.3、3.4）：每張紙一頁正面、（雙面時）接著一頁背面。圖片照原檔嵌入（PNG、JPEG；
 * 其他格式先轉成 PNG），同一張圖只嵌入一次；出血的延伸邊緣是從原圖切出來的一排像素。
 * 解碼、轉檔、切邊由呼叫的人提供（瀏覽器用 OffscreenCanvas；單元測試用假的）。
 */
import { throwIfAborted } from '@/core/encode/cancel';
import { chain, type Mat, mmToPt, pdfFromPage, type Rect } from './geometry';
import {
  backMatrix,
  backPageMatrix,
  cardGrid,
  type FaceOp,
  faceOptions,
  facePlan,
  frontMatrix,
  type Grid,
  perPage,
  type Segment,
  sheetPlans,
  sheetSegments,
  transformSegments,
} from './layout';
import { type CardsSettings, paperSize } from './model';
import { drawLines, drawXObject, type PdfLib } from './pdfDraw';
import { pngPassthrough } from './pngImage';

type PDFDocument = import('pdf-lib').PDFDocument;
type PDFRef = import('pdf-lib').PDFRef;

export interface PdfImageRef {
  id: string;
  width: number;
  height: number;
}

export interface PdfCard {
  front: PdfImageRef;
  /** 背面（已經套用共用的背面；沒有就 null） */
  back: PdfImageRef | null;
  count: number;
}

export interface CardsPdfInput {
  settings: CardsSettings;
  cards: readonly PdfCard[];
  title: string;
}

/** 圖片的來源（PNG 或 JPEG 的位元組；切下來的一塊是 PNG） */
export interface ImageSource {
  encoded(id: string): Promise<{ bytes: Uint8Array; type: 'png' | 'jpg' }>;
  /** 切下圖片上的一塊（整數 px）存成 PNG */
  crop(id: string, rect: Rect): Promise<Uint8Array>;
}

export interface BuildOptions {
  signal?: AbortSignal;
  onProgress?: (done: number, total: number) => void;
}

export class CardsPdfError extends Error {
  constructor(readonly code: 'no-cards' | 'no-fit') {
    super(code);
    this.name = 'CardsPdfError';
  }
}

/** 標記的線寬（pt）與灰階（0＝黑） */
export const MARK_WIDTH = 0.5;
export const MARK_GRAY = 0;
export const LINE_WIDTH = 0.25;
export const LINE_GRAY = 0.6;

/** 頁數（正面＋背面） */
export function cardsPageCount(s: CardsSettings, cards: readonly { count: number }[]): number {
  const g = cardGrid(s, paperSize(s.paper));
  if (!g) return 0;
  const total = cards.reduce((n, c) => n + c.count, 0);
  const sheets = Math.ceil(total / perPage(g));
  return s.duplex === 'front' ? sheets : sheets * 2;
}

export async function buildCardsPdf(
  input: CardsPdfInput,
  images: ImageSource,
  { signal, onProgress }: BuildOptions = {},
): Promise<Uint8Array> {
  const s = input.settings;
  const page = paperSize(s.paper);
  const g = cardGrid(s, page);
  if (!g) throw new CardsPdfError('no-fit');
  if (!input.cards.length) throw new CardsPdfError('no-cards');
  const lib: PdfLib = await import('pdf-lib');
  const doc = await lib.PDFDocument.create();
  doc.setTitle(input.title);
  doc.setCreator('TRPG Toolkit');
  doc.setProducer('TRPG Toolkit（pdf-lib）');

  const plans = sheetPlans(input.cards, perPage(g));
  const toPdf = pdfFromPage(page.h);
  const fo = faceOptions(s);
  const backPage =
    s.duplex === 'front' ? null : backPageMatrix(page.w, page.h, s.duplex, s.offsetX, s.offsetY);

  /* 同一張圖只嵌入一次；同一個圖、同一個設定的畫法只算一次 */
  const embedded = new Map<string, Promise<PDFRef>>();
  const embed = (key: string, load: () => Promise<{ bytes: Uint8Array; type: 'png' | 'jpg' }>) => {
    let hit = embedded.get(key);
    if (!hit) {
      hit = load().then((e) => embedImage(lib, doc, e.bytes, e.type));
      embedded.set(key, hit);
    }
    return hit;
  };
  const plansById = new Map<string, FaceOp[]>();
  const planFor = (img: PdfImageRef) => {
    let hit = plansById.get(img.id);
    if (!hit) {
      hit = facePlan(img.width, img.height, fo);
      plansById.set(img.id, hit);
    }
    return hit;
  };

  const drawFace = async (target: import('pdf-lib').PDFPage, img: PdfImageRef, outer: Mat) => {
    for (const op of planFor(img)) {
      const full =
        op.src.x === 0 && op.src.y === 0 && op.src.w === img.width && op.src.h === img.height;
      const key = full ? img.id : `${img.id}:${op.src.x},${op.src.y},${op.src.w},${op.src.h}`;
      const ref = await embed(key, async () =>
        full
          ? images.encoded(img.id)
          : { bytes: await images.crop(img.id, op.src), type: 'png' as const },
      );
      drawXObject(lib, target, ref, 'Image', outer, op.matrix, op.clip);
    }
  };

  const total = plans.length * (backPage ? 2 : 1);
  let done = 0;
  for (const plan of plans) {
    throwIfAborted(signal);
    const occupied = plan.slots.flatMap((c, i) => (c === null ? [] : [i]));
    const marks = sheetSegments(g, s, occupied);

    const front = doc.addPage([mmToPt(page.w), mmToPt(page.h)]);
    for (const [i, c] of plan.slots.entries()) {
      if (c === null) continue;
      await drawFace(front, input.cards[c].front, chain(toPdf, frontMatrix(g, i, s.w, s.h)));
    }
    drawMarks(lib, front, marks, toPdf);
    onProgress?.(++done, total);

    if (backPage) {
      throwIfAborted(signal);
      const back = doc.addPage([mmToPt(page.w), mmToPt(page.h)]);
      for (const [i, c] of plan.slots.entries()) {
        const img = c === null ? null : input.cards[c].back;
        if (!img) continue;
        await drawFace(back, img, chain(toPdf, backMatrix(g, i, s.w, s.h, backPage)));
      }
      if (s.backMarks) drawMarks(lib, back, transformSegments(marks, backPage), toPdf);
      onProgress?.(++done, total);
    }
  }
  throwIfAborted(signal);
  return doc.save();
}

/**
 * 嵌入一張圖：JPEG 照原檔；8 位元不交錯的 RGB、灰階 PNG 直接搬 IDAT（不解碼）；其他 PNG 交給 pdf-lib（較慢）。
 */
export async function embedImage(
  lib: PdfLib,
  doc: PDFDocument,
  bytes: Uint8Array,
  type: 'png' | 'jpg',
): Promise<PDFRef> {
  if (type === 'jpg') return (await doc.embedJpg(bytes)).ref;
  const raw = pngPassthrough(bytes);
  if (!raw) return (await doc.embedPng(bytes)).ref;
  const dict = doc.context.obj({
    Type: 'XObject',
    Subtype: 'Image',
    Width: raw.width,
    Height: raw.height,
    ColorSpace: raw.colors === 3 ? 'DeviceRGB' : 'DeviceGray',
    BitsPerComponent: 8,
    Filter: 'FlateDecode',
    DecodeParms: { Predictor: 15, Colors: raw.colors, BitsPerComponent: 8, Columns: raw.width },
  });
  return doc.context.register(lib.PDFRawStream.of(dict, raw.data));
}

function drawMarks(lib: PdfLib, page: import('pdf-lib').PDFPage, list: Segment[], toPdf: Mat) {
  const pt = (sg: Segment) => {
    const [x1, y1] = [toPdf[0] * sg.x1 + toPdf[4], toPdf[3] * sg.y1 + toPdf[5]];
    const [x2, y2] = [toPdf[0] * sg.x2 + toPdf[4], toPdf[3] * sg.y2 + toPdf[5]];
    return { x1, y1, x2, y2 };
  };
  drawLines(lib, page, list.filter((s) => s.kind === 'line').map(pt), LINE_WIDTH, LINE_GRAY);
  drawLines(lib, page, list.filter((s) => s.kind !== 'line').map(pt), MARK_WIDTH, MARK_GRAY);
}

export type { Grid };
