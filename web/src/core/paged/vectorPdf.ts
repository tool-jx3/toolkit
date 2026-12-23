/**
 * 自己排版的書頁 → 向量 PDF（小說本排版引入時新增，2026-12-23；另外 `await import('@/core/paged/vectorPdf')`）。
 *
 * `pagesToPdf` 讀瀏覽器排好的 DOM，`drawnPagesToPdf` 每頁墊一張點陣；這個整頁都是向量，頁數多也不大：
 * - 每頁一串照順序畫的東西：字（可以轉、翻、壓縮：`matrix` 是畫布的寫法 [a b c d e f]，y 往下）、方塊、圓點、圖片；
 * - 座標是 px（96 dpi），原點在裁切後的左上角；`bleed` 時頁面四邊各多出這麼多，並寫進 TrimBox、BleedBox；
 * - 字用嵌入的字型（只含用到的字）寫成真的文字；字型的找法、補字和另外兩個相同，都沒有的字列在 `onMissing`。
 */
import * as fontkitModule from '@pdf-lib/fontkit';
import {
  appendBezierCurve,
  beginText,
  closePath,
  endText,
  fill,
  moveTo,
  PDFDocument,
  type PDFImage,
  type PDFOperator,
  popGraphicsState,
  pushGraphicsState,
  rectangle,
  rgb,
  setFillingColor,
  setFontAndSize,
  setLineWidth,
  setStrokingColor,
  setTextMatrix,
  setTextRenderingMode,
  showText,
  TextRenderingMode,
} from 'pdf-lib';
import { FontBook, type LoadedFont, type PdfFontSource, type PdfOptions } from './pdf';
import { PX_PT } from './units';

export type CanvasMatrix = readonly [number, number, number, number, number, number];

export type VectorPdfItem =
  | {
      k: 'glyph';
      ch: string;
      /** 筆位與基線（matrix 之前的座標） */
      x: number;
      baseline: number;
      size: number;
      weight: number;
      color: string;
      families: readonly string[];
      matrix?: CanvasMatrix;
      /** 字型沒有粗的字重時用描邊加粗 */
      embolden?: boolean;
    }
  | { k: 'rect'; x: number; y: number; w: number; h: number; color: string }
  | { k: 'circle'; x: number; y: number; r: number; color: string }
  | { k: 'image'; id: string; x: number; y: number; w: number; h: number };

export interface VectorPdfOptions {
  /** 頁數，與第 i 頁的內容（依序呼叫，可以邊算邊丟） */
  count: number;
  page: (index: number) => readonly VectorPdfItem[];
  /** 裁切後的大小（px） */
  width: number;
  height: number;
  /** 出血（px） */
  bleed?: number;
  /** 底色（不給＝不畫，紙的顏色） */
  background?: string;
  image?: (id: string) => Promise<{ bytes: Uint8Array; type: 'jpeg' | 'png' } | null>;
  fonts: readonly PdfFontSource[];
  fallback: PdfOptions['fallback'];
  missingGlyphs?: PdfOptions['missingGlyphs'];
  /** 所有字型都沒有的字 */
  onMissing?: (chars: string) => void;
  title?: string;
  author?: string;
  signal?: AbortSignal;
  onProgress?: (done: number, total: number) => void;
}

/** 畫布的矩陣＋字的筆位 → PDF 的文字矩陣（y 往上，單位 pt）；h 是頁面高（pt），b 是出血（px） */
export function textMatrix(
  m: CanvasMatrix,
  x: number,
  baseline: number,
  h: number,
  b: number,
): CanvasMatrix {
  const [a, bb, c, d, e, f] = m;
  const px = a * x + c * baseline + e + b;
  const py = bb * x + d * baseline + f + b;
  return [a, -bb, -c, d, px * PX_PT, h - py * PX_PT];
}

const color = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((k) => Number.parseInt(hex.slice(k, k + 2), 16) / 255);
  return rgb(r || 0, g || 0, b || 0);
};
const round = (n: number) => Math.round(n * 1000) / 1000;
/** 四段貝茲曲線的圓 */
const K = 0.5523;

export async function vectorPagesToPdf(o: VectorPdfOptions): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const fontkit =
    (fontkitModule as unknown as { default?: typeof fontkitModule }).default ?? fontkitModule;
  doc.registerFontkit(fontkit as unknown as Parameters<typeof doc.registerFontkit>[0]);
  if (o.title) doc.setTitle(o.title);
  if (o.author) doc.setAuthor(o.author);
  doc.setCreator('TRPG Toolkit');
  doc.setProducer('TRPG Toolkit（pdf-lib）');
  const book = new FontBook(doc, o.fonts, o.fallback);
  const lower = (f: readonly string[]) => f.map((n) => n.toLowerCase());

  /* 第一遍：每個字要用的字型（同一個字、同一種樣式只找一次） */
  type Glyph = Extract<VectorPdfItem, { k: 'glyph' }>;
  const keyOf = (g: Glyph) => `${g.weight}|${g.families.join(',')}|${g.ch}`;
  const found = new Map<string, LoadedFont | null>();
  const pending = new Map<string, Glyph>();
  const look = async (g: Glyph): Promise<LoadedFont | null> => {
    const cp = g.ch.codePointAt(0) ?? 0;
    const f = await book.fontFor(lower(g.families), g.weight, cp);
    if (f) for (const c of g.ch) book.note(f, c.codePointAt(0) ?? 0);
    return f;
  };
  for (let i = 0; i < o.count; i++) {
    o.signal?.throwIfAborted();
    for (const it of o.page(i)) {
      if (it.k !== 'glyph' || !it.ch.trim()) continue;
      const key = keyOf(it);
      if (found.has(key)) continue;
      const f = await look(it);
      found.set(key, f);
      if (!f) pending.set(key, it);
    }
  }
  if (pending.size && o.missingGlyphs) {
    const groups = new Map<number, Set<string>>();
    for (const g of pending.values()) {
      const set = groups.get(g.weight) ?? new Set<string>();
      groups.set(g.weight, set);
      for (const c of g.ch) set.add(c);
    }
    for (const [weight, chars] of groups) {
      o.signal?.throwIfAborted();
      const text = [...chars].join('');
      book.addExtra(
        'serif',
        weight,
        await o.missingGlyphs({ text, generic: 'serif', weight, signal: o.signal }),
      );
    }
    for (const [key, g] of pending) {
      const f = await look(g);
      found.set(key, f);
      if (f) pending.delete(key);
    }
  }
  if (pending.size) o.onMissing?.([...new Set([...pending.values()].map((g) => g.ch))].join(''));

  const bleed = o.bleed ?? 0;
  const wPt = (o.width + bleed * 2) * PX_PT;
  const hPt = (o.height + bleed * 2) * PX_PT;
  const images = new Map<string, Promise<PDFImage | null>>();
  const imageOf = (id: string) => {
    let p = images.get(id);
    if (!p) {
      p = (async () => {
        const src = await o.image?.(id);
        if (!src) return null;
        return src.type === 'jpeg' ? doc.embedJpg(src.bytes) : doc.embedPng(src.bytes);
      })();
      images.set(id, p);
    }
    return p;
  };

  for (let i = 0; i < o.count; i++) {
    o.signal?.throwIfAborted();
    const page = doc.addPage([wPt, hPt]);
    if (bleed) {
      const b = bleed * PX_PT;
      page.setTrimBox(b, b, wPt - b * 2, hPt - b * 2);
      page.setBleedBox(0, 0, wPt, hPt);
    }
    if (o.background)
      page.drawRectangle({ x: 0, y: 0, width: wPt, height: hPt, color: color(o.background) });
    const X = (v: number) => (v + bleed) * PX_PT;
    const Y = (v: number) => hPt - (v + bleed) * PX_PT;
    let ops: PDFOperator[] = [];
    let inText = false;
    let fillColor = '';
    let fontKey = '';
    let bold = '';
    const names = new Map<LoadedFont, ReturnType<typeof page.node.newFontDictionary>>();
    const text = (on: boolean) => {
      if (on === inText) return;
      ops.push(on ? beginText() : endText());
      inText = on;
    };
    const paint = (c: string) => {
      if (c === fillColor) return;
      ops.push(setFillingColor(color(c)));
      fillColor = c;
    };
    const flush = () => {
      text(false);
      if (ops.length) page.pushOperators(pushGraphicsState(), ...ops, popGraphicsState());
      ops = [];
      fillColor = '';
      fontKey = '';
      bold = '';
    };
    for (const it of o.page(i)) {
      if (it.k === 'image') {
        const img = await imageOf(it.id);
        if (!img) continue;
        flush();
        page.drawImage(img, {
          x: X(it.x),
          y: Y(it.y + it.h),
          width: it.w * PX_PT,
          height: it.h * PX_PT,
        });
      } else if (it.k === 'rect') {
        text(false);
        paint(it.color);
        ops.push(
          rectangle(
            round(X(it.x)),
            round(Y(it.y + it.h)),
            round(it.w * PX_PT),
            round(it.h * PX_PT),
          ),
          fill(),
        );
      } else if (it.k === 'circle') {
        text(false);
        paint(it.color);
        ops.push(...circle(X(it.x), Y(it.y), it.r * PX_PT), fill());
      } else {
        if (!it.ch.trim()) continue;
        const f = found.get(keyOf(it));
        if (!f) continue;
        const font = await book.embed(f);
        text(true);
        paint(it.color);
        let name = names.get(f);
        if (!name) {
          name = page.node.newFontDictionary(font.name, font.ref);
          names.set(f, name);
        }
        const size = round(it.size * PX_PT);
        const key = `${name}|${size}`;
        if (key !== fontKey) {
          ops.push(setFontAndSize(name, size));
          fontKey = key;
        }
        const wantBold = it.embolden ? `${it.color}|${size}` : '';
        if (wantBold !== bold) {
          ops.push(
            ...(wantBold
              ? [
                  setTextRenderingMode(TextRenderingMode.FillAndOutline),
                  setStrokingColor(color(it.color)),
                  setLineWidth(round(size * 0.035)),
                ]
              : [setTextRenderingMode(TextRenderingMode.Fill)]),
          );
          bold = wantBold;
        }
        const m = textMatrix(it.matrix ?? [1, 0, 0, 1, 0, 0], it.x, it.baseline, hPt, bleed);
        ops.push(
          setTextMatrix(
            round(m[0]),
            round(m[1]),
            round(m[2]),
            round(m[3]),
            round(m[4]),
            round(m[5]),
          ),
          showText(font.encodeText(it.ch)),
        );
      }
    }
    flush();
    o.onProgress?.(i + 1, o.count);
    /* 頁數多時讓畫面有機會更新、按取消 */
    if (i % 8 === 7) await new Promise((r) => setTimeout(r));
  }
  return doc.save();
}

function circle(x: number, y: number, r: number): PDFOperator[] {
  const k = r * K;
  const n = round;
  return [
    moveTo(n(x + r), n(y)),
    appendBezierCurve(n(x + r), n(y + k), n(x + k), n(y + r), n(x), n(y + r)),
    appendBezierCurve(n(x - k), n(y + r), n(x - r), n(y + k), n(x - r), n(y)),
    appendBezierCurve(n(x - r), n(y - k), n(x - k), n(y - r), n(x), n(y - r)),
    appendBezierCurve(n(x + k), n(y - r), n(x + r), n(y - k), n(x + r), n(y)),
    closePath(),
  ];
}
