/**
 * 一行復古招牌字（向量）：載好字型、逐字找有這個字的字型，排成一行折線。給用向量圖的工具（菜單等）用；
 * 懷舊招牌自己排字，只用 `glyph.ts`。
 */
import { ensureFont, missingGlyphs } from '@/core/fonts';
import { makeCanvas } from '@/core/image';
import type { Shape } from '@/core/vector';
import { evenBold, type GlyphSource, penGlyph } from './glyph';
import { BOLD, MITER } from './inline';
import type { Stroke } from './skeleton';

/** 照哪個字型的字形寫：筆畫細、方正的；前面的沒有這個字時用後面的 */
export const PEN_FACES = [
  { family: 'M PLUS 1p', weight: 100 },
  { family: 'Noto Sans TC', weight: 100 },
  { family: 'Noto Sans JP', weight: 100 },
  { family: 'Noto Sans KR', weight: 100 },
] as const;

type PenFace = (typeof PEN_FACES)[number];
const cssOf = (f: PenFace) => (px: number) => `${f.weight} ${px}px "${f.family}", sans-serif`;

export interface LetteredLine {
  /** 這一行多寬、多高（和 size 同單位） */
  width: number;
  shapes: Shape[];
}

export interface Lettering {
  /**
   * 這行字寫成圖形：(x, y) 是整行的中心。cut 是挖空的地方透出來的顏色，不給＝實心。
   * 整行一樣粗，照筆畫最密的字；even 給同一張圖上別行的字，幾行就一樣粗。太寬時縮到 max。有任何一個字沒有字型可以寫時回傳 null（呼叫的人改用一般的字）。
   */
  line(
    text: string,
    x: number,
    y: number,
    size: number,
    o: { fill: string; cut?: string; bold?: number; max?: number; even?: string },
  ): LetteredLine | null;
}

/** 字距（字身的倍數） */
const TRACK = 0.03;

const pathOf = (list: readonly Stroke[], x: number, y: number, k: number): string =>
  list
    .map(
      (s) =>
        `M${s.points
          .map(([a, b]) => `${(x + a * k).toFixed(2)} ${(y + b * k).toFixed(2)}`)
          .join('L')}${s.closed ? 'Z' : ''}`,
    )
    .join('');

/** 載好這些字要用的字型；一個字型都載不到時每一行都回傳 null */
export async function loadLettering(text: string): Promise<Lettering> {
  const owner = new Map<string, PenFace>();
  let rest = [...new Set(Array.from(text))].filter((c) => c.trim());
  for (const f of PEN_FACES) {
    if (!rest.length) break;
    const chars = rest.join('');
    if (!(await ensureFont(f.family, f.weight, `${chars}永`).catch(() => false))) continue;
    const none = new Set(await missingGlyphs(f, chars));
    for (const c of rest) if (!none.has(c)) owner.set(c, f);
    rest = rest.filter((c) => none.has(c));
  }
  const ctx = makeCanvas(1, 1).getContext('2d') as
    | CanvasRenderingContext2D
    | OffscreenCanvasRenderingContext2D
    | null;
  const mids = new Map<PenFace, number>();
  const sourceOf = (ch: string): GlyphSource | null => {
    const f = owner.get(ch);
    if (!f || !ctx) return null;
    const css = cssOf(f);
    ctx.font = css(100);
    let mid = mids.get(f);
    if (mid === undefined) {
      const m = ctx.measureText('永');
      mid = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 200;
      mids.set(f, mid);
    }
    return { ch, css, adv: ctx.measureText(ch).width / 100, mid };
  };
  return {
    line(t, x, y, size, { fill, cut, bold = BOLD.normal, max, even = '' }) {
      const row: (GlyphSource | null)[] = [];
      for (const ch of Array.from(t.trim())) {
        const g = ch.trim() ? sourceOf(ch) : null;
        if (ch.trim() && !g) return null;
        row.push(g);
      }
      if (!row.length) return null;
      const step = (g: GlyphSource | null) => (g ? g.adv + TRACK : 0.4);
      const wide = row.reduce((n, g) => n + step(g), -TRACK);
      const k = max && wide * size > max ? max / wide : size;
      const weight = evenBold(
        [...row, ...Array.from(even, sourceOf)].filter((g) => g !== null),
        bold,
      );
      let at = x - (wide * k) / 2;
      const bodies: Shape[] = [];
      const holes: Shape[] = [];
      for (const g of row) {
        if (g) {
          const pen = penGlyph(g, weight);
          const cx = at + (g.adv * k) / 2;
          bodies.push({
            type: 'path',
            d: pathOf(pen.strokes, cx, y, k),
            stroke: fill,
            width: pen.weight * k,
            join: 'miter',
            miter: MITER,
          });
          if (cut && pen.cuts.length)
            holes.push({
              type: 'path',
              d: pathOf(pen.cuts, cx, y, k),
              stroke: cut,
              width: pen.cut * k,
              join: 'miter',
              miter: MITER,
            });
        }
        at += step(g) * k;
      }
      return { width: wide * k, shapes: [...bodies, ...holes] };
    },
  };
}
