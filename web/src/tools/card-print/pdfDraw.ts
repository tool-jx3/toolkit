/**
 * 用 pdf-lib 的低階指令畫（卡牌、小冊子、對位測試頁共用）：
 * 圖片照「單位正方形 → 紙面」的變換畫、先裁切；線段用 pt 畫（線寬不受縮放影響）。
 * pdf-lib 由呼叫的人 `await import('pdf-lib')` 之後傳進來（按下匯出才載入）。
 */
import { chain, type Mat, type Rect } from './geometry';

export type PdfLib = typeof import('pdf-lib');
type PDFPage = import('pdf-lib').PDFPage;
type PDFRef = import('pdf-lib').PDFRef;

/** PDF 的圖片空間（單位正方形、左下原點）→ 我們的單位正方形（左上原點、y 向下） */
const FLIP_UNIT: Mat = [1, 0, 0, -1, 0, 1];

/**
 * 畫一個 XObject（圖片或嵌入的頁）：
 * - `outer`：卡面（或任何中間座標）→ PDF（pt）；裁切範圍在這個座標裡。
 * - `inner`：XObject 的單位正方形（左上原點）→ 同一個中間座標。
 * 圖片的 XObject 本來就是單位正方形；嵌入的頁由呼叫的人先把它的 BBox 換成單位正方形放進 inner。
 */
export function drawXObject(
  lib: PdfLib,
  page: PDFPage,
  ref: PDFRef,
  tag: string,
  outer: Mat,
  inner: Mat,
  clip: Rect | null,
  innerIsPdfImage = true,
): void {
  const name = page.node.newXObject(tag, ref);
  const ops = [lib.pushGraphicsState(), lib.concatTransformationMatrix(...fix(outer))];
  if (clip) ops.push(lib.rectangle(clip.x, clip.y, clip.w, clip.h), lib.clip(), lib.endPath());
  const m = innerIsPdfImage ? chain(inner, FLIP_UNIT) : inner;
  ops.push(lib.concatTransformationMatrix(...fix(m)), lib.drawObject(name), lib.popGraphicsState());
  page.pushOperators(...ops);
}

/** 線段（pt）：灰階 gray（0＝黑）、線寬 width pt */
export function drawLines(
  lib: PdfLib,
  page: PDFPage,
  lines: readonly { x1: number; y1: number; x2: number; y2: number }[],
  width: number,
  gray: number,
): void {
  if (!lines.length) return;
  const ops = [
    lib.pushGraphicsState(),
    lib.setLineWidth(width),
    lib.setStrokingGrayscaleColor(gray),
  ];
  for (const l of lines) ops.push(lib.moveTo(r(l.x1), r(l.y1)), lib.lineTo(r(l.x2), r(l.y2)));
  ops.push(lib.stroke(), lib.popGraphicsState());
  page.pushOperators(...ops);
}

/** PDF 裡的數字到小數 4 位就夠（1/10000 pt） */
const r = (v: number): number => {
  const k = Math.round(v * 10000) / 10000;
  return Object.is(k, -0) ? 0 : k;
};

/** 縮放的四個數到小數 6 位（4 位時 297 mm 會差到 0.01 mm）、位移到 4 位 */
const r6 = (v: number): number => {
  const k = Math.round(v * 1e6) / 1e6;
  return Object.is(k, -0) ? 0 : k;
};

const fix = (m: Mat): [number, number, number, number, number, number] => [
  r6(m[0]),
  r6(m[1]),
  r6(m[2]),
  r6(m[3]),
  r(m[4]),
  r(m[5]),
];
