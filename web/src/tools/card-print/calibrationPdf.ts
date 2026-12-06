/**
 * 雙面對位測試頁（規格 3.8）：兩頁的 PDF。正面在紙的中央與左上四分之一處各畫一組刻度（左右、上下各 ±10 mm，
 * 每 0.5 mm 一格、每 2 mm 寫數字，往右、往下是正的），背面在同樣的位置（照目前的翻頁方式對應過去、不套偏移）
 * 畫粗的十字。雙面印出來、從正面對著光看，背面的十字落在刻度的哪裡，就是要填的偏移。
 * 說明文字（中文）由呼叫的人畫成 PNG 傳進來（PDF 內建的字型沒有中文）。
 */
import { apply, type Mat, mmToPt, pdfFromPage } from './geometry';
import { drawLines, drawXObject, type PdfLib } from './pdfDraw';

export interface CalibrationInput {
  /** 紙（mm） */
  pageW: number;
  pageH: number;
  /** 從正面看的紙面 → 背面頁（不含偏移） */
  backPage: Mat;
  /** 兩頁上方的說明（PNG；寬 widthMm） */
  labels?: { front: Uint8Array; back: Uint8Array; widthMm: number; heightMm: number };
  title: string;
}

/** 刻度的範圍與間隔（mm） */
export const SCALE_RANGE = 10;
export const SCALE_STEP = 0.5;
export const SCALE_LABEL_EVERY = 2;
/** 背面十字的臂長（mm）與線寬（pt） */
export const CROSS_ARM = 12;
export const CROSS_WIDTH = 0.8;

/** 兩組目標的位置（從正面看的紙面，mm） */
export function calibrationTargets(pageW: number, pageH: number): [number, number][] {
  return [
    [pageW / 2, pageH / 2],
    [pageW / 4, pageH / 4],
  ];
}

export async function buildCalibrationPdf(input: CalibrationInput): Promise<Uint8Array> {
  const lib: PdfLib = await import('pdf-lib');
  const doc = await lib.PDFDocument.create();
  doc.setTitle(input.title);
  doc.setCreator('TRPG Toolkit');
  doc.setProducer('TRPG Toolkit（pdf-lib）');
  const font = await doc.embedFont(lib.StandardFonts.Helvetica);
  const { pageW: W, pageH: H } = input;
  const toPdf = pdfFromPage(H);
  const pt = (x: number, y: number) => {
    const [a, b] = apply(toPdf, x, y);
    return { x: a, y: b };
  };
  const line = (x1: number, y1: number, x2: number, y2: number) => {
    const a = pt(x1, y1);
    const b = pt(x2, y2);
    return { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
  };
  const targets = calibrationTargets(W, H);

  /* 正面：刻度 */
  const front = doc.addPage([mmToPt(W), mmToPt(H)]);
  const ticks: ReturnType<typeof line>[] = [];
  for (const [cx, cy] of targets) {
    ticks.push(line(cx - SCALE_RANGE, cy, cx + SCALE_RANGE, cy));
    ticks.push(line(cx, cy - SCALE_RANGE, cx, cy + SCALE_RANGE));
    const n = Math.round(SCALE_RANGE / SCALE_STEP);
    for (let k = -n; k <= n; k++) {
      const v = k * SCALE_STEP;
      const len =
        k === 0
          ? 0
          : Number.isInteger(v / SCALE_LABEL_EVERY)
            ? 2.5
            : Number.isInteger(v)
              ? 1.5
              : 0.8;
      if (!len) continue;
      ticks.push(line(cx + v, cy - len, cx + v, cy));
      ticks.push(line(cx, cy + v, cx + len, cy + v));
      if (Number.isInteger(v / SCALE_LABEL_EVERY)) {
        const text = v > 0 ? `+${v}` : String(v);
        const size = 5;
        const tw = font.widthOfTextAtSize(text, size);
        const a = pt(cx + v, cy - 3);
        front.drawText(text, { x: a.x - tw / 2, y: a.y, size, font });
        const b = pt(cx + 3, cy + v);
        front.drawText(text, { x: b.x, y: b.y - size * 0.35, size, font });
      }
    }
  }
  drawLines(lib, front, ticks, 0.25, 0);

  /* 背面：同一個位置的粗十字與小圓 */
  const back = doc.addPage([mmToPt(W), mmToPt(H)]);
  const cross: ReturnType<typeof line>[] = [];
  for (const [cx, cy] of targets) {
    const [bx, by] = apply(input.backPage, cx, cy);
    cross.push(line(bx - CROSS_ARM, by, bx + CROSS_ARM, by));
    cross.push(line(bx, by - CROSS_ARM, bx, by + CROSS_ARM));
    const c = pt(bx, by);
    back.drawCircle({
      x: c.x,
      y: c.y,
      size: mmToPt(1),
      borderWidth: CROSS_WIDTH,
      borderColor: lib.grayscale(0),
    });
  }
  drawLines(lib, back, cross, CROSS_WIDTH, 0);

  if (input.labels) {
    const { widthMm, heightMm } = input.labels;
    const place: Mat = [widthMm, 0, 0, heightMm, 10, 10];
    const f = await doc.embedPng(input.labels.front);
    drawXObject(lib, front, f.ref, 'Image', toPdf, place, null);
    const b = await doc.embedPng(input.labels.back);
    drawXObject(lib, back, b.ref, 'Image', toPdf, place, null);
  }
  return doc.save();
}
