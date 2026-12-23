/** 存成 PDF：圖樣、立繪、框線畫成一張底圖，內文寫成真的文字 */
import {
  extractTtcFace,
  type FontValue,
  fetchGoogleFontSubset,
  localFontFile,
  readFontNamesAt,
  ttcFaceOffsets,
  uploadedFontFile,
} from '@/core/fonts';
import { canvasToBlob } from '@/core/image';
import type { PdfFontSource } from '@/core/paged/pdf';
import type { VectorPdfItem } from '@/core/paged/vectorPdf';
import { drawPicture } from '@/core/vector';
import { MM } from './env';
import type { FontRole, Fonts, Measure, Run } from './flow';
import { fakeBold, sparesOf } from './fonts';
import type { RuleDoc } from './model';
import { type Page, pagePicture } from './page';

/** 排版的單位是 192 dpi，PDF 的是 96 dpi */
const K = 0.5;
export const PDF_DPI = [200, 350, 600] as const;
export type PdfDpi = (typeof PDF_DPI)[number];
/** 底圖的 PNG 比這個大就改用 JPEG */
const PNG_MAX = 6_000_000;

const styleOf = (r: Pick<Run, 'role' | 'bold'>): string => `${r.role}${r.bold ? '-b' : ''}`;

/** canvas 的中線到基線多遠（字級為 1） */
function centralOf(fonts: Fonts, role: FontRole, bold: boolean): number {
  const ctx = document.createElement('canvas').getContext('2d') as CanvasRenderingContext2D;
  const f = fonts[role];
  ctx.font = `${bold ? f.bold : f.weight} 200px ${f.family}`;
  ctx.textBaseline = 'middle';
  const a = ctx.measureText('永').actualBoundingBoxAscent;
  ctx.textBaseline = 'alphabetic';
  return (ctx.measureText('永').actualBoundingBoxAscent - a) / 200;
}

/** 一段字 → 一個字一個字的位置 */
export function runGlyphs(
  r: Run,
  o: { measure: Measure; central: number; weight: number; families: string[]; embolden: boolean },
): VectorPdfItem[] {
  const out: VectorPdfItem[] = [];
  const chars = [...r.t];
  const size = r.size * K;
  const sx = r.sx ?? 1;
  let before = '';
  for (const c of chars) {
    /* 用前面整串的寬算位置，英文的字距才會和畫面一樣 */
    const at = before ? o.measure(before + c, r.role, r.bold) - o.measure(c, r.role, r.bold) : 0;
    before += c;
    /* 異體字選擇符：嵌入的子集沒有，會變成方框 */
    if (!c.trim() || /[\ufe00-\ufe0f\u{e0100}-\u{e01ef}\u200d]/u.test(c)) continue;
    out.push({
      k: 'glyph',
      ch: c,
      x: at * size,
      baseline: o.central * size,
      size,
      weight: o.weight,
      color: r.color,
      families: o.families,
      matrix: r.turn ? [0, sx, -1, 0, r.x * K, r.y * K] : [sx, 0, 0, 1, r.x * K, r.y * K],
      embolden: o.embolden,
    });
  }
  return out;
}

const localFace = (bytes: Uint8Array, family: string): Uint8Array => {
  const at = ttcFaceOffsets(bytes)?.find((o) => {
    const n = readFontNamesAt(bytes, o);
    return n?.family === family || n?.familyEn === family;
  });
  return at === undefined ? bytes : extractTtcFace(bytes, at);
};
async function fontFiles(
  f: FontValue,
  weight: number,
  text: string,
  signal?: AbortSignal,
): Promise<Uint8Array[]> {
  if (f.source === 'google') return fetchGoogleFontSubset(f.family, weight, text, { signal });
  if (f.source === 'upload') {
    const file = await uploadedFontFile(f.family);
    if (!file) throw new Error(`找不到上傳的字型「${f.family}」，請再選一次。`);
    return [new Uint8Array(file.data)];
  }
  return [localFace(await localFontFile(f.family), f.family)];
}

export interface RulePdf {
  bytes: Uint8Array;
  /** 沒有字型收的字，沒印出來 */
  missing: string;
}
export async function rulePdf(
  d: RuleDoc,
  pages: readonly Page[],
  env: { fonts: Fonts; measure: Measure },
  o: {
    dpi: PdfDpi;
    /** mm */
    bleed: number;
    signal?: AbortSignal;
    onProgress?: (done: number, total: number) => void;
  },
): Promise<RulePdf> {
  const first = pages[0];
  if (!first) throw new Error('還沒有職業。');
  const [{ vectorPagesToPdf }, { googleSubsetFallback, PdfFontError }] = await Promise.all([
    import('@/core/paged/vectorPdf'),
    import('@/core/paged/pdf'),
  ]);
  const { fonts, measure } = env;
  /* 每種字型（名字、標題、內文，粗與不粗）各自用到的字 */
  const used = new Map<string, { role: FontRole; bold: boolean; chars: Set<string> }>();
  for (const p of pages)
    for (const r of p.runs) {
      const key = styleOf(r);
      const u = used.get(key) ?? { role: r.role, bold: r.bold, chars: new Set<string>() };
      for (const c of r.t) if (c.trim()) u.chars.add(c);
      used.set(key, u);
    }
  const sources: PdfFontSource[] = [];
  const styles = new Map<string, Omit<Parameters<typeof runGlyphs>[1], 'measure'>>();
  for (const [key, u] of used) {
    const f = d.look.fonts[u.role];
    const css = fonts[u.role];
    const weight = u.bold ? css.bold : css.weight;
    let files: Uint8Array[];
    try {
      files = await fontFiles(f, weight, [...u.chars].join(''), o.signal);
    } catch (e) {
      o.signal?.throwIfAborted();
      throw new PdfFontError(
        f.source === 'google'
          ? `下載不到字型「${f.family}」，檢查網路後再試一次。`
          : `讀不出字型「${f.family}」，沒辦法放進 PDF。改用「上傳字型」選這個字型的檔案，或換成線上字型。`,
        { cause: e },
      );
    }
    const families = files.map((_, i) => `rule-${key}-${i}`);
    files.forEach((bytes, i) => {
      sources.push({ family: families[i] ?? '', weight, load: async () => bytes });
    });
    styles.set(key, {
      central: centralOf(fonts, u.role, u.bold),
      weight,
      families,
      embolden: u.role === 'body' && u.bold && fakeBold(f),
    });
  }
  const bleed = o.bleed * MM;
  const scale = o.dpi / 192;
  const canvas = document.createElement('canvas');
  const items = (i: number): VectorPdfItem[] => {
    const p = pages[i];
    if (!p) return [];
    return [
      {
        k: 'image',
        id: String(i),
        x: -bleed * K,
        y: -bleed * K,
        w: (p.width + bleed * 2) * K,
        h: (p.height + bleed * 2) * K,
      },
      ...p.runs.flatMap((r) => {
        const s = styles.get(styleOf(r));
        return s ? runGlyphs(r, { ...s, measure }) : [];
      }),
    ];
  };
  const spare = [
    ...new Set([
      ...sparesOf(d.look.fonts.body.family),
      ...sparesOf(d.look.fonts.head.family),
      'Noto Sans Symbols 2',
      'Noto Sans',
    ]),
  ];
  let missing = '';
  const bytes = await vectorPagesToPdf({
    count: pages.length,
    page: items,
    width: first.width * K,
    height: first.height * K,
    bleed: bleed * K,
    image: async (id) => {
      const p = pages[Number(id)];
      if (!p) return null;
      const pic = pagePicture([{ ...p, runs: [] }], fonts, bleed);
      canvas.width = Math.round(pic.width * scale);
      canvas.height = Math.round(pic.height * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('這個瀏覽器畫不出這麼大的頁面，換小一點的解析度。');
      drawPicture(ctx, pic, scale);
      const png = await canvasToBlob(canvas, 'image/png');
      const jpeg = png.size > PNG_MAX;
      const blob = jpeg ? await canvasToBlob(canvas, 'image/jpeg', 0.95) : png;
      return { bytes: new Uint8Array(await blob.arrayBuffer()), type: jpeg ? 'jpeg' : 'png' };
    },
    fonts: sources,
    fallback: { serif: [], sans: [] },
    missingGlyphs: googleSubsetFallback({ serif: spare, sans: spare }),
    onMissing: (c) => {
      missing = c;
    },
    title: d.title.trim() || undefined,
    signal: o.signal,
    onProgress: o.onProgress,
  });
  canvas.width = 1;
  canvas.height = 1;
  return { bytes, missing };
}
