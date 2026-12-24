/**
 * 地圖用到的字型：思源宋體（標題、時代名、房間名）、思源黑體（規則、牌上的小字）、Roboto Mono（數字與 FILE 代碼）；
 * 第三批加芫荽（Iansui，手寫字：便利貼上的字、UV 隱形訊息），只在有這些字時載入。
 * CCFOLIA 房間的說明板（room.ts）的字也一起。只下載用到的字；載入好之後 tick 加 1，預覽重畫（底的快取以 tick 為鍵的一部分）。
 */

import { useEffect } from 'react';
import { create } from 'zustand';
import { ensureFont } from '@/core/fonts';
import { useFacesRepaint } from '@/ui/usePictureFaces';
import { type Doc, SIDES } from './model';
import { hintLines, roomGuide, sheetPlay } from './puzzle';
import { S } from './strings';

export const useFontTick = create<{ tick: number }>(() => ({ tick: 0 }));
const bump = () => useFontTick.setState((s) => ({ tick: s.tick + 1 }));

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
    ...SIDES.flatMap((side) => roomGuide(d, side)),
    S.room.board.side('A'),
    S.room.board.side('B'),
    S.room.board.foot,
  ].join('');
}

/** 手寫字（芫荽）要寫的字：便利貼與 UV 訊息（都沒有時空字串） */
function handText(d: Doc): string {
  const notes = d.marks.list.filter((m) => m.kind === 'note').map((m) => m.text);
  return [...notes, ...d.uv].join('').replace(/\s+/g, '');
}

const FAMILIES: readonly { family: string; weights: readonly number[] }[] = [
  { family: 'Noto Serif TC', weights: [600, 700] },
  { family: 'Noto Sans TC', weights: [500, 600, 700] },
  { family: 'Roboto Mono', weights: [600, 700] },
  { family: 'Iansui', weights: [400] },
];

/** 確保字型都載入（新的字型或新的字才載）；全部好了之後 tick 加 1 */
export async function ensureSheetFonts(d: Doc): Promise<void> {
  const chars = [...new Set(Array.from(sheetText(d)))].sort().join('');
  const hand = [...new Set(Array.from(handText(d)))].sort().join('');
  const jobs: Promise<boolean>[] = [];
  for (const { family, weights } of FAMILIES)
    for (const w of weights) {
      const text =
        family === 'Roboto Mono'
          ? 'FILE0123456789ACDEGHJKMNPQRTUVWXY'
          : family === 'Iansui'
            ? hand
            : chars;
      if (!text) continue;
      const key = `${family}|${w}|${text}`;
      if (loads.has(key)) continue;
      const p = ensureFont(family, w, text, { timeoutMs: 6000 }).catch(() => false);
      loads.set(key, p);
      jobs.push(p);
    }
  if (!jobs.length) return;
  await Promise.all(jobs);
  bump();
}

/** React：題目變了就確保字型（0.3 秒防抖） */
export function useSheetFonts(d: Doc): void {
  useFacesRepaint(bump);
  useEffect(() => {
    const timer = setTimeout(() => {
      void ensureSheetFonts(d);
    }, 300);
    return () => clearTimeout(timer);
  }, [d]);
}
