/** 匯出：向量 PDF、一頁一張的 PNG */

import { setPngDpi } from '@/core/encode';
import { safeFileName, type ZipEntry, zipFiles } from '@/core/files';
import {
  extractTtcFace,
  LocalFontError,
  localFontFile,
  readFontNamesAt,
  ttcFaceOffsets,
  uploadedFontFile,
} from '@/core/fonts';
import { canvasToBlob, loadImage } from '@/core/image';
import { mmToPx } from '@/core/paged/units';
import type { CanvasMatrix, VectorPdfItem } from '@/core/paged/vectorPdf';
import { type Book, drawPage } from './book';
import { type Colors, pageCanvas } from './draw';
import { BOLD, fakeBold, SPARE_FONTS } from './fonts';
import { plainText } from './markup';
import { assets } from './model';
import type { GlyphOp, Op } from './ops';

export const bookName = (b: Pick<Book, 'doc'>): string =>
  safeFileName(plainText(b.doc.title).replace(/\s+/g, ' ').trim(), { fallback: '小說本' });

export const outputColors = (b: Book): Colors =>
  b.doc.output.colors
    ? { paper: b.doc.output.paper, ink: b.doc.output.ink }
    : { paper: '#ffffff', ink: '#000000' };

/** 字的位置寫成畫布的矩陣（鏡像、轉 90°、壓縮） */
export function glyphMatrix(op: GlyphOp): CanvasMatrix {
  const f = op.mirror === undefined ? 1 : -1;
  const e = op.mirror === undefined ? op.x : op.mirror * 2 - op.x;
  return op.turn ? [0, op.sx, -f, 0, e, op.y] : [f * op.sx, 0, 0, 1, e, op.y];
}

/** 圖片：JPEG、PNG 原樣放進去；其他格式與灰階先轉 */
async function imageBytes(
  id: string,
  gray: boolean,
): Promise<{ bytes: Uint8Array; type: 'jpeg' | 'png' } | null> {
  const blob = await assets.get(id);
  if (!blob) return null;
  if (!gray && (blob.type === 'image/jpeg' || blob.type === 'image/png'))
    return {
      bytes: new Uint8Array(await blob.arrayBuffer()),
      type: blob.type === 'image/jpeg' ? 'jpeg' : 'png',
    };
  const bmp = await loadImage(blob);
  const canvas = document.createElement('canvas');
  canvas.width = bmp.width;
  canvas.height = bmp.height;
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  ctx.drawImage(bmp, 0, 0);
  bmp.close();
  if (gray) {
    const d = ctx.getImageData(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < d.data.length; i += 4) {
      const y = 0.2126 * d.data[i] + 0.7152 * d.data[i + 1] + 0.0722 * d.data[i + 2];
      d.data[i] = y;
      d.data[i + 1] = y;
      d.data[i + 2] = y;
    }
    ctx.putImageData(d, 0, 0);
  }
  const jpeg = blob.type === 'image/jpeg';
  const out = await canvasToBlob(canvas, jpeg ? 'image/jpeg' : 'image/png', 0.95);
  return { bytes: new Uint8Array(await out.arrayBuffer()), type: jpeg ? 'jpeg' : 'png' };
}

/** 字型集合（TTC）裡選名稱相同的那一個 */
export function faceOf(bytes: Uint8Array, family: string): Uint8Array {
  const at = ttcFaceOffsets(bytes)?.find((o) => {
    const n = readFontNamesAt(bytes, o);
    return n?.family === family || n?.familyEn === family;
  });
  return at === undefined ? bytes : extractTtcFace(bytes, at);
}

function localFontText(e: unknown, family: string): string {
  const kind = e instanceof LocalFontError ? e.kind : 'failed';
  const why = {
    unsupported: '這個瀏覽器讀不到電腦上的字型檔',
    insecure: '這個瀏覽器讀不到電腦上的字型檔',
    denied: '沒有允許讀取電腦上的字型',
    empty: `這台電腦上找不到「${family}」`,
    failed: `讀不出「${family}」的字型檔`,
  }[kind];
  return `${why}，沒辦法放進 PDF。改用「上傳字型」選這個字型的檔案，或換成線上字型。`;
}

export interface PdfResult {
  bytes: Uint8Array;
  /** 沒有字型收的字，沒印出來 */
  missing: string;
}

export async function bookPdf(
  b: Book,
  pages: readonly number[],
  o: { signal?: AbortSignal; onProgress?: (done: number, total: number) => void } = {},
): Promise<PdfResult> {
  const [{ vectorPagesToPdf }, { googleSubsetFallback, PdfFontError }] = await Promise.all([
    import('@/core/paged/vectorPdf'),
    import('@/core/paged/pdf'),
  ]);
  const { font } = b.doc.text;
  const colors = outputColors(b);
  const families = [font.family, ...SPARE_FONTS];
  const more = [
    ...new Set([
      ...(font.source === 'google' ? [font.family] : []),
      ...SPARE_FONTS,
      'Noto Sans Symbols 2',
      'Noto Sans',
    ]),
  ];
  const fonts =
    font.source === 'google'
      ? []
      : [
          {
            family: font.family,
            weight: 400,
            load: async () => {
              if (font.source === 'upload') {
                const f = await uploadedFontFile(font.family);
                if (!f) throw new PdfFontError(`找不到上傳的字型「${font.family}」，請再選一次。`);
                return new Uint8Array(f.data);
              }
              try {
                return faceOf(await localFontFile(font.family), font.family);
              } catch (e) {
                throw new PdfFontError(localFontText(e, font.family));
              }
            },
          },
        ];
  const fake = fakeBold(font);
  const item = (op: Op): VectorPdfItem => {
    if (op.k === 'i') return { k: 'image', id: op.id, x: op.x, y: op.y, w: op.w, h: op.h };
    const color = colors[op.tone];
    if (op.k === 'r') return { k: 'rect', x: op.x, y: op.y, w: op.w, h: op.h, color };
    if (op.k === 'c') return { k: 'circle', x: op.x, y: op.y, r: op.r, color };
    return {
      k: 'glyph',
      /* 異體字選擇符：嵌入的子集沒有，會變成方框 */
      ch: op.ch.replace(/[\ufe00-\ufe0f\u{e0100}-\u{e01ef}]/gu, ''),
      x: (-b.env.measure(op.ch, op.bold).w * op.size) / 2,
      baseline: b.env.central * op.size,
      size: op.size,
      weight: op.bold ? Math.max(BOLD, font.weight) : font.weight,
      color,
      families,
      matrix: glyphMatrix(op),
      embolden: op.bold && fake,
    };
  };
  let missing = '';
  const bytes = await vectorPagesToPdf({
    count: pages.length,
    page: (i) => drawPage(b, pages[i]).ops.map(item),
    width: b.geo.w,
    height: b.geo.h,
    bleed: mmToPx(b.doc.output.bleed),
    background: b.doc.output.colors ? colors.paper : undefined,
    image: (id) => imageBytes(id, b.doc.output.gray),
    fonts,
    fallback: { serif: families, sans: [] },
    missingGlyphs: googleSubsetFallback({ serif: more, sans: more }),
    onMissing: (c) => {
      missing = c;
    },
    title: plainText(b.doc.title).replace(/\s+/g, ' ').trim() || undefined,
    author: b.doc.author.trim() || undefined,
    ...o,
  });
  return { bytes, missing };
}

export const DPI_CHOICES = [150, 300, 350] as const;

export interface PngResult {
  blob: Blob;
  name: string;
  width: number;
  height: number;
}

/** PNG：一頁是一張圖，好幾頁包成 ZIP */
export async function bookPng(
  b: Book,
  pages: readonly number[],
  dpi: number,
  images: ReadonlyMap<string, CanvasImageSource>,
  o: { signal?: AbortSignal; onProgress?: (done: number, total: number) => void } = {},
): Promise<PngResult> {
  const scale = dpi / 96;
  const entries: ZipEntry[] = [];
  const canvas = document.createElement('canvas');
  const digits = Math.max(3, String(b.pages.length).length);
  let one: Uint8Array | null = null;
  for (const [i, index] of pages.entries()) {
    o.signal?.throwIfAborted();
    pageCanvas(b, index, scale, {
      colors: outputColors(b),
      images,
      canvas,
      gray: b.doc.output.gray,
    });
    const blob = await canvasToBlob(canvas, 'image/png');
    one = setPngDpi(new Uint8Array(await blob.arrayBuffer()), dpi);
    entries.push({
      name: `${bookName(b)}-${String(index + 1).padStart(digits, '0')}.png`,
      data: one,
      level: 0,
    });
    o.onProgress?.(i + 1, pages.length);
  }
  const { width, height } = canvas;
  if (entries.length === 1 && one)
    return {
      blob: new Blob([one as Uint8Array<ArrayBuffer>], { type: 'image/png' }),
      name: entries[0].name,
      width,
      height,
    };
  return {
    blob: new Blob([zipFiles(entries)], { type: 'application/zip' }),
    name: `${bookName(b)}-PNG.zip`,
    width,
    height,
  };
}
