/** 字 → 中心線：字畫成點陣再削細；同一個字型的同一個字只算一次。 */
import { makeCanvas } from '@/core/image';
import { evenWeight, type InlineGlyph, inlineGlyph, tidy } from './inline';
import { type Bitmap, centreLines, erode, inkWidth, type Pt, type Stroke } from './skeleton';

/** 要畫的字：css 是 `ctx.font` 的寫法；adv 是字寬、mid 是字身中心在基線上方多少（都是字級的倍數） */
export interface GlyphSource {
  ch: string;
  css: (px: number) => string;
  adv: number;
  mid: number;
}

/** 字身 em 像素、置中的黑白點陣（四周留 pad） */
export function glyphBitmap(g: GlyphSource, em: number, pad: number): Bitmap {
  const w = Math.ceil(Math.max(1, g.adv) * em) + pad * 2;
  const h = Math.ceil(em * 1.3) + pad * 2;
  const ctx = makeCanvas(w, h).getContext('2d', { willReadFrequently: true }) as
    | CanvasRenderingContext2D
    | OffscreenCanvasRenderingContext2D
    | null;
  if (!ctx) throw new Error('無法建立畫布');
  ctx.font = g.css(em);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(g.ch, w / 2 - (g.adv * em) / 2, h / 2 + g.mid * em);
  const { data } = ctx.getImageData(0, 0, w, h);
  const bits = new Uint8Array(w * h);
  for (let i = 0; i < bits.length; i++) bits[i] = data[i * 4 + 3] > 127 ? 1 : 0;
  return { data: bits, w, h };
}

/** 點陣的座標 → 以字身中心為原點、字身高 1 */
export const unitStrokes = (lines: readonly Stroke[], bmp: Bitmap, em: number): Stroke[] =>
  lines.map((s) => ({
    ...s,
    points: s.points.map(([x, y]): Pt => [(x + 0.5 - bmp.w / 2) / em, (y + 0.5 - bmp.h / 2) / em]),
  }));

export interface GlyphLines {
  /** 整理過的中心線（字身的倍數） */
  lines: Stroke[];
  /** 原本的字型筆畫多粗、線總共多長（字身的倍數） */
  thick: number;
  length: number;
}

const EM = 300;
const PAD = 40;
const cache = new Map<string, GlyphLines>();

export function glyphLines(g: GlyphSource): GlyphLines {
  const key = `${g.css(1)}\n${g.ch}\n${g.adv}`;
  const old = cache.get(key);
  if (old) return old;
  const bmp = glyphBitmap(g, EM, PAD);
  const lines = tidy(unitStrokes(centreLines(bmp), bmp, EM));
  let length = 0;
  for (const { points: p } of lines)
    for (let i = 1; i < p.length; i++)
      length += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  const out = { lines, thick: inkWidth(bmp, erode(bmp)) / EM, length };
  cache.set(key, out);
  if (cache.size > 600) cache.delete(cache.keys().next().value as string);
  return out;
}

/**
 * 這個字型的筆畫太粗或太密，削不出乾淨的中心線（要換筆畫細的字型來寫）。
 */
export const tooHeavy = ({ thick, length }: GlyphLines): boolean =>
  thick > 0.125 || thick * length > 0.6;

/** 放在一起的字（一個店名）要用的粗細：整組一樣粗，照筆畫最密的字；bold 是最粗幾個字身 */
export const evenBold = (list: readonly GlyphSource[], bold: number): number =>
  evenWeight(
    list.map((g) => glyphLines(g).lines),
    bold,
  );

/** 平頭粗線的字（bold 是筆畫幾個字身；同一組字先用 evenBold 算） */
export const penGlyph = (g: GlyphSource, bold: number): InlineGlyph =>
  inlineGlyph(glyphLines(g).lines, bold);
