/**
 * 地圖用到的字型：思源宋體（標題、時代名、房間名）、思源黑體（規則、牌上的小字）、Roboto Mono（數字與 FILE 代碼）。
 * 只下載用到的字；載入好之後 tick 加 1，預覽重畫（底的快取以 tick 為鍵的一部分）。
 */
import { useEffect } from 'react';
import { create } from 'zustand';
import { ensureFont } from '@/core/fonts';
import { type Doc, SIDES } from './model';
import { hintLines, sheetPlay } from './puzzle';
import { S } from './strings';

export const useFontTick = create<{ tick: number }>(() => ({ tick: 0 }));

const loads = new Map<string, Promise<boolean>>();

/** 這份題目畫在地圖上的字 */
function sheetText(d: Doc): string {
  return [
    'AB0123456789',
    S.sheet.file,
    S.sheet.next,
    d.title,
    ...d.eras,
    ...d.rooms.flat(),
    ...d.traces.flat(),
    ...S.emblems,
    ...Object.values(S.planLabels),
    ...SIDES.flatMap((side) => {
      const p = sheetPlay(d, side);
      return [p.role, ...p.cycle, p.loop, p.example, p.note];
    }),
    ...hintLines(d),
    S.sheet.reads([1, 2, 3]),
    S.sheet.gm(d.answer),
    S.sheet.gmSteps([1, 2]),
    S.sheet.side('A'),
    S.sheet.empty,
  ].join('');
}

const FAMILIES: readonly { family: string; weights: readonly number[] }[] = [
  { family: 'Noto Serif TC', weights: [600, 700] },
  { family: 'Noto Sans TC', weights: [500, 600, 700] },
  { family: 'Roboto Mono', weights: [600, 700] },
];

/** 確保字型都載入（新的字型或新的字才載）；全部好了之後 tick 加 1 */
export async function ensureSheetFonts(d: Doc): Promise<void> {
  const chars = [...new Set(Array.from(sheetText(d)))].sort().join('');
  const jobs: Promise<boolean>[] = [];
  for (const { family, weights } of FAMILIES)
    for (const w of weights) {
      const text = family === 'Roboto Mono' ? 'FILE0123456789ACDEGHJKMNPQRTUVWXY' : chars;
      const key = `${family}|${w}|${text}`;
      if (loads.has(key)) continue;
      const p = ensureFont(family, w, text, { timeoutMs: 6000 }).catch(() => false);
      loads.set(key, p);
      jobs.push(p);
    }
  if (!jobs.length) return;
  await Promise.all(jobs);
  useFontTick.setState((s) => ({ tick: s.tick + 1 }));
}

/** React：題目變了就確保字型（0.3 秒防抖） */
export function useSheetFonts(d: Doc): void {
  useEffect(() => {
    const timer = setTimeout(() => {
      void ensureSheetFonts(d);
    }, 300);
    return () => clearTimeout(timer);
  }, [d]);
}
