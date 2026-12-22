/**
 * 向量圖排成 PDF（2026-12-23，賓果卡、紙立牌）：每張圖點陣化後放滿一頁，紙張大小照公釐。
 * pdf-lib 按下匯出時才載入。
 */
import { type Picture, type PictureFinish, pictureBlob } from './index';

export interface PdfPage {
  picture: Picture;
  finish?: PictureFinish;
}

export async function picturesPdf(
  pages: readonly PdfPage[],
  size: { width: number; height: number },
  { dpi = 220, title = '' }: { dpi?: number; title?: string } = {},
  onProgress?: (done: number, total: number) => void,
): Promise<Blob> {
  if (!pages.length) throw new Error('沒有東西可以印。');
  const { PDFDocument } = await import('pdf-lib');
  const doc = await PDFDocument.create();
  if (title) doc.setTitle(title);
  doc.setProducer('TRPG Toolkit（pdf-lib）');
  const pt = (mm: number) => (mm * 72) / 25.4;
  const { width, height } = size;
  for (const [i, p] of pages.entries()) {
    const scale = ((width / 25.4) * dpi) / p.picture.width;
    const { blob } = await pictureBlob(p.picture, 'jpeg', scale, p.finish);
    const img = await doc.embedJpg(await blob.arrayBuffer());
    doc
      .addPage([pt(width), pt(height)])
      .drawImage(img, { x: 0, y: 0, width: pt(width), height: pt(height) });
    onProgress?.(i + 1, pages.length);
  }
  return new Blob([(await doc.save()) as Uint8Array<ArrayBuffer>], { type: 'application/pdf' });
}
