/** 內文的字型：載入、量字寬。繁中字型沒有的字（日文漢字等）用 Noto Serif TC、Noto Serif JP 補。 */
import { useEffect, useMemo, useState } from 'react';
import {
  ensureFont,
  type FontValue,
  findGoogleFont,
  missingGlyphs,
  nearestWeight,
  registerUploadedFonts,
} from '@/core/fonts';
import type { Env } from './book';
import type { GlyphBox } from './flow';

export const SPARE_FONTS = ['Noto Serif TC', 'Noto Serif JP'] as const;
export const BOLD = 700;

const quote = (f: string) => `"${f.replace(/["\\]/g, '')}"`;
export const fontStack = (f: FontValue): string =>
  [...new Set([f.family, ...SPARE_FONTS])].map(quote).concat('serif').join(', ');
export const canvasFont = (f: FontValue, px: number, bold: boolean): string =>
  `${bold ? Math.max(BOLD, f.weight) : f.weight} ${px}px ${fontStack(f)}`;

/** 粗體是瀏覽器加粗的（字型沒有粗的字重） */
export function fakeBold(f: FontValue): boolean {
  if (f.source !== 'google') return true;
  const g = findGoogleFont(f.family);
  return !g || nearestWeight(g.weights, BOLD) < 600;
}

const PX = 200;
export function canvasEnv(f: FontValue): Env {
  const ctx = document.createElement('canvas').getContext('2d') as CanvasRenderingContext2D;
  const seen = [new Map<string, GlyphBox>(), new Map<string, GlyphBox>()];
  const measure = (ch: string, bold: boolean): GlyphBox => {
    const map = seen[bold ? 1 : 0];
    let m = map.get(ch);
    if (!m) {
      ctx.font = canvasFont(f, PX, bold);
      const t = ctx.measureText(ch);
      m = {
        w: t.width / PX,
        l: t.actualBoundingBoxLeft / PX,
        r: t.actualBoundingBoxRight / PX,
        a: t.actualBoundingBoxAscent / PX,
        d: t.actualBoundingBoxDescent / PX,
      };
      map.set(ch, m);
    }
    return m;
  };
  const m = measure('永', false);
  const central = (m.a - m.d) / 2;
  return { measure, central: central > 0.2 && central < 0.6 ? central : 0.38 };
}

export interface BookFont {
  env: Env;
  /** 字型換過或載好時會變 */
  key: string;
  loading: boolean;
  /** 載不到選的字型（離線、上傳的字型不見了），先用替代的 */
  failed: boolean;
}

export function useBookFont(font: FontValue, text: string, bold: string): BookFont {
  const { source, family, weight } = font;
  const [state, setState] = useState({ tick: 0, loading: true, failed: false });
  useEffect(() => {
    let live = true;
    setState((s) => (s.loading ? s : { ...s, loading: true }));
    const run = async () => {
      if (source === 'upload') await registerUploadedFonts().catch(() => undefined);
      const w = bold ? Math.max(BOLD, weight) : weight;
      const ok = await ensureFont(family, weight, text).catch(() => false);
      if (bold) await ensureFont(family, w, bold).catch(() => false);
      if (family !== SPARE_FONTS[0])
        await ensureFont(SPARE_FONTS[0], weight, text).catch(() => false);
      /* 前兩個都沒有的字才下載日文字型 */
      const lack = await missingGlyphs({ family, weight }, text).catch(() => [] as string[]);
      const rest =
        lack.length && family !== SPARE_FONTS[0]
          ? await missingGlyphs({ family: SPARE_FONTS[0], weight }, lack.join('')).catch(
              () => [] as string[],
            )
          : lack;
      if (rest.length) await ensureFont(SPARE_FONTS[1], weight, rest.join('')).catch(() => false);
      return ok;
    };
    void run().then((ok) => {
      if (live) setState((s) => ({ tick: s.tick + 1, loading: false, failed: !ok }));
    });
    return () => {
      live = false;
    };
  }, [source, family, weight, text, bold]);
  const key = `${source}|${family}|${weight}|${state.tick}`;
  // biome-ignore lint/correctness/useExhaustiveDependencies: key 變了就是字型換過或剛載好，要重新量
  const env = useMemo(() => canvasEnv({ source, family, weight }), [key]);
  return { env, key, loading: state.loading, failed: state.failed };
}
