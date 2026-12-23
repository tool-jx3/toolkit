/** 三種字型（名字、標題、內文）：載入、量字寬。字型沒有的字用思源黑體、宋體補。 */
import { useEffect, useMemo, useState } from 'react';
import {
  ensureFont,
  type FontValue,
  findGoogleFont,
  nearestWeight,
  registerUploadedFonts,
} from '@/core/fonts';
import type { FontCss, FontRole, Fonts, Measure } from './flow';
import type { Look } from './model';

export const ROLES = ['title', 'head', 'body'] as const satisfies readonly FontRole[];
const BOLD = 700;
const quote = (f: string) => `"${f.replace(/["\\]/g, '')}"`;
const isSerif = (family: string) => /serif|明|宋|song|ming/i.test(family);
/** 選的字型沒有的字依序用哪些補 */
export const sparesOf = (family: string): string[] =>
  isSerif(family)
    ? ['Noto Serif TC', 'Noto Serif JP', 'Noto Sans TC']
    : ['Noto Sans TC', 'Noto Sans JP', 'Noto Serif TC'];

const weightOf = (f: FontValue, wanted: number): number => {
  const g = f.source === 'google' ? findGoogleFont(f.family) : undefined;
  return g ? nearestWeight(g.weights, wanted) : wanted;
};
/** 內文的粗體是瀏覽器加粗的（字型沒有粗的字重） */
export const fakeBold = (f: FontValue): boolean => f.source !== 'google' || weightOf(f, BOLD) < 600;

export function fontsOf(fonts: Look['fonts']): Fonts {
  const css = (role: FontRole): FontCss => {
    const f = fonts[role];
    const family = [...new Set([f.family, ...sparesOf(f.family)])]
      .map(quote)
      .concat(isSerif(f.family) ? 'serif' : 'sans-serif')
      .join(', ');
    const weight = weightOf(f, f.weight);
    /* 名字、標題照選的字重；內文裡的粗體至少 700 */
    return { family, weight, bold: role === 'body' ? Math.max(BOLD, weight) : weight };
  };
  return { title: css('title'), head: css('head'), body: css('body') };
}

const PX = 100;
export function canvasMeasure(fonts: Fonts): Measure {
  const ctx = document.createElement('canvas').getContext('2d') as CanvasRenderingContext2D;
  const seen = new Map<string, number>();
  return (t, role, bold) => {
    const key = `${role}${bold ? 1 : 0}${t}`;
    let w = seen.get(key);
    if (w === undefined) {
      const f = fonts[role];
      ctx.font = `${bold ? f.bold : f.weight} ${PX}px ${f.family}`;
      w = ctx.measureText(t).width / PX;
      seen.set(key, w);
    }
    return w;
  };
}

export interface RuleFonts {
  fonts: Fonts;
  measure: Measure;
  loading: boolean;
  /** 載不到的字型（離線、上傳的字型不見了），先用替代的 */
  failed: string[];
}
export function useRuleFonts(value: Look['fonts'], text: string): RuleFonts {
  const key = JSON.stringify(value);
  const [state, setState] = useState({ tick: 0, loading: true, failed: [] as string[] });
  useEffect(() => {
    let live = true;
    setState((s) => (s.loading ? s : { ...s, loading: true }));
    const fonts = JSON.parse(key) as Look['fonts'];
    const run = async () => {
      const list = ROLES.map((r) => fonts[r]);
      if (list.some((f) => f.source === 'upload'))
        await registerUploadedFonts().catch(() => undefined);
      const css = fontsOf(fonts);
      const failed: string[] = [];
      await Promise.all([
        ...ROLES.flatMap((r) =>
          [...new Set([css[r].weight, css[r].bold])].map(async (w) => {
            const ok = await ensureFont(fonts[r].family, w, text).catch(() => false);
            if (!ok && w === css[r].weight) failed.push(fonts[r].family);
          }),
        ),
        ...[...new Set(list.map((f) => sparesOf(f.family)[0] ?? ''))].flatMap((f) =>
          [400, BOLD].map((w) => ensureFont(f, w, text).catch(() => false)),
        ),
      ]);
      return [...new Set(failed)];
    };
    void run().then((failed) => {
      if (live) setState((s) => ({ tick: s.tick + 1, loading: false, failed }));
    });
    return () => {
      live = false;
    };
  }, [key, text]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 剛載好（tick 變了）要重新量
  const env = useMemo(() => {
    const fonts = fontsOf(JSON.parse(key) as Look['fonts']);
    return { fonts, measure: canvasMeasure(fonts) };
  }, [key, state.tick]);
  return { ...env, loading: state.loading, failed: state.failed };
}
