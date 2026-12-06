/**
 * card-print 的測試用工具：
 * - solidPng：單色（或左右兩色）的小 PNG（fflate 壓縮，不需要 canvas）；
 * - readPdfDraws：用 pdf-lib 讀回 PDF，照內容串流的 q／Q／cm 算出每個 `Do`（圖片、嵌入的頁）的變換與裁切範圍、
 *   每條線段的兩端（都是 pt，PDF 的座標：左下原點）；嵌入的頁另外讀出它內容裡的文字（`(…) Tj`）。
 */
import { zlibSync } from 'fflate';
import {
  decodePDFRawStream,
  PDFArray,
  PDFDict,
  type PDFDocument,
  PDFName,
  type PDFPage,
  PDFRawStream,
  PDFRef,
} from 'pdf-lib';

/* ---------- PNG ---------- */

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

/** RGBA 的 PNG；color(x, y) 回傳 [r, g, b, a] */
export function makePng(
  width: number,
  height: number,
  color: (x: number, y: number) => readonly [number, number, number, number],
): Uint8Array {
  const raw = new Uint8Array(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    raw[y * (1 + width * 4)] = 0;
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = color(x, y);
      const o = y * (1 + width * 4) + 1 + x * 4;
      raw[o] = r;
      raw[o + 1] = g;
      raw[o + 2] = b;
      raw[o + 3] = a;
    }
  }
  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, width);
  dv.setUint32(4, height);
  ihdr.set([8, 6, 0, 0, 0], 8);
  const parts = [
    Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlibSync(raw)),
    chunk('IEND', new Uint8Array()),
  ];
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

export const solidPng = (w: number, h: number, rgb: readonly [number, number, number]) =>
  makePng(w, h, () => [rgb[0], rgb[1], rgb[2], 255]);

/** 不透明的 RGB PNG（色彩類型 2；可以直接搬進 PDF） */
export function rgbPng(
  width: number,
  height: number,
  color: (x: number, y: number) => readonly [number, number, number],
): Uint8Array {
  const raw = new Uint8Array(height * (1 + width * 3));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b] = color(x, y);
      const o = y * (1 + width * 3) + 1 + x * 3;
      raw[o] = r;
      raw[o + 1] = g;
      raw[o + 2] = b;
    }
  }
  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, width);
  dv.setUint32(4, height);
  ihdr.set([8, 2, 0, 0, 0], 8);
  const parts = [
    Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlibSync(raw)),
    chunk('IEND', new Uint8Array()),
  ];
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at2 = 0;
  for (const p of parts) {
    out.set(p, at2);
    at2 += p.length;
  }
  return out;
}

/* ---------- 讀回 PDF 的畫法 ---------- */

type M = [number, number, number, number, number, number];
const mul = (m: M, n: M): M => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];
export const at = (m: readonly number[], x: number, y: number): [number, number] => [
  m[0] * x + m[2] * y + m[4],
  m[1] * x + m[3] * y + m[5],
];

export interface PdfDraw {
  /** XObject 的名稱與種類 */
  name: string;
  subtype: 'Image' | 'Form';
  /** 畫的時候的 CTM（單位正方形或表單空間 → 頁面 pt） */
  ctm: M;
  /** 裁切範圍（頁面 pt 的外接長方形；沒有裁切時 null） */
  clip: { x: number; y: number; w: number; h: number } | null;
  /** 圖片的像素寬高；表單的文字 */
  width?: number;
  height?: number;
  text?: string;
}

export interface PdfLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  gray: number;
}

function contentBytes(page: PDFPage): Uint8Array {
  const c = page.node.Contents();
  const streams = c instanceof PDFArray ? c.asArray().map((r) => page.doc.context.lookup(r)) : [c];
  const parts = streams.map((s) =>
    s instanceof PDFRawStream ? decodePDFRawStream(s).decode() : new Uint8Array(),
  );
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length + 1, 0));
  let at2 = 0;
  for (const p of parts) {
    out.set(p, at2);
    at2 += p.length + 1;
    out[at2 - 1] = 10;
  }
  return out;
}

const latin1 = (b: Uint8Array) => {
  let s = '';
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return s;
};

/** 內容串流拆成 token（數字、名稱、運算子、字串） */
function tokens(src: string): string[] {
  return (
    src.match(
      /\((?:\\.|[^\\)])*\)|\/[^\s/[\]()<>]+|[-+]?\d*\.?\d+(?:e[-+]?\d+)?|[A-Za-z*'"]+|\[|\]/g,
    ) ?? []
  );
}

export function readPdfDraws(
  doc: PDFDocument,
  pageIndex: number,
): { draws: PdfDraw[]; lines: PdfLine[] } {
  const page = doc.getPage(pageIndex);
  const res = page.node.Resources();
  const xo = res?.lookupMaybe(PDFName.of('XObject'), PDFDict);
  const toks = tokens(latin1(contentBytes(page)));
  const draws: PdfDraw[] = [];
  const lines: PdfLine[] = [];
  let ctm: M = [1, 0, 0, 1, 0, 0];
  let clip: PdfDraw['clip'] = null;
  let width = 1;
  let gray = 0;
  const stack: { ctm: M; clip: PdfDraw['clip']; width: number; gray: number }[] = [];
  const nums: number[] = [];
  let pendingRect: PdfDraw['clip'] = null;
  let path: [number, number][] = [];
  const segs: [number, number, number, number][] = [];
  let name = '';
  for (const t of toks) {
    if (/^[-+]?\d*\.?\d+/.test(t)) {
      nums.push(Number(t));
      continue;
    }
    if (t.startsWith('/')) {
      name = t.slice(1);
      continue;
    }
    switch (t) {
      case 'q':
        stack.push({ ctm, clip, width, gray });
        break;
      case 'Q':
        ({ ctm, clip, width, gray } = stack.pop() ?? { ctm, clip, width, gray });
        break;
      case 'cm':
        ctm = mul(ctm, nums.slice(-6) as M);
        break;
      case 're': {
        const [x, y, w, h] = nums.slice(-4);
        const pts = [at(ctm, x, y), at(ctm, x + w, y), at(ctm, x, y + h), at(ctm, x + w, y + h)];
        const xs = pts.map((p) => p[0]);
        const ys = pts.map((p) => p[1]);
        pendingRect = {
          x: Math.min(...xs),
          y: Math.min(...ys),
          w: Math.max(...xs) - Math.min(...xs),
          h: Math.max(...ys) - Math.min(...ys),
        };
        break;
      }
      case 'W':
        clip = pendingRect;
        break;
      case 'n':
        pendingRect = null;
        break;
      case 'w':
        width = nums[nums.length - 1];
        break;
      case 'G':
        gray = nums[nums.length - 1];
        break;
      case 'm':
        path = [at(ctm, nums[nums.length - 2], nums[nums.length - 1])];
        break;
      case 'l': {
        const p = at(ctm, nums[nums.length - 2], nums[nums.length - 1]);
        const prev = path[path.length - 1];
        if (prev) segs.push([prev[0], prev[1], p[0], p[1]]);
        path.push(p);
        break;
      }
      case 'S':
        for (const [x1, y1, x2, y2] of segs.splice(0)) lines.push({ x1, y1, x2, y2, width, gray });
        path = [];
        break;
      case 'Do': {
        const ref = xo?.get(PDFName.of(name));
        const obj = ref instanceof PDFRef ? doc.context.lookup(ref) : ref;
        if (obj instanceof PDFRawStream) {
          const sub = obj.dict.get(PDFName.of('Subtype'))?.toString();
          if (sub === '/Image') {
            draws.push({
              name,
              subtype: 'Image',
              ctm,
              clip,
              width: Number(obj.dict.get(PDFName.of('Width'))?.toString()),
              height: Number(obj.dict.get(PDFName.of('Height'))?.toString()),
            });
          } else {
            const text = (latin1(decodePDFRawStream(obj).decode()).match(/\(([^)]*)\)\s*Tj/g) ?? [])
              .map((x) => x.replace(/^\(|\)\s*Tj$/g, ''))
              .join(' ');
            draws.push({ name, subtype: 'Form', ctm, clip, text });
          }
        }
        break;
      }
      default:
        break;
    }
    if (t !== 'cm' && t !== 're') nums.length = 0;
    else nums.length = 0;
  }
  return { draws, lines };
}

/** 圖片的單位正方形畫在頁面上的範圍（pt） */
export function unitBounds(m: readonly number[]) {
  const pts = [at(m, 0, 0), at(m, 1, 0), at(m, 0, 1), at(m, 1, 1)];
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return {
    x: Math.min(...xs),
    y: Math.min(...ys),
    w: Math.max(...xs) - Math.min(...xs),
    h: Math.max(...ys) - Math.min(...ys),
  };
}
