/** 紙上用到的字型：只下載用到的字；載入好之後 tick 加 1，預覽重畫 */
import { useEffect } from 'react';
import { create } from 'zustand';
import { ensureFont } from '@/core/fonts';
import type { Puzzle } from './make';
import type { Doc } from './model';
import { hiddenText } from './sheet';
import { ruleText, S } from './strings';

export const useFontTick = create<{ tick: number }>(() => ({ tick: 0 }));

const loads = new Map<string, Promise<boolean>>();

function bodyText(d: Doc, p: Puzzle): string {
  const own =
    p.kind === 'words'
      ? [d.words.list, ...p.grid]
      : p.kind === 'maze'
        ? [d.maze.startLabel, d.maze.goalLabel, ...p.letters]
        : p.kind === 'sudoku'
          ? p.symbols
          : [];
  return [
    'ABCDEFGHIJKL0123456789國→個字（）、',
    S.sheet.answerTag,
    S.sheet.noHint,
    S.sheet.hidden(''),
    S.sheet.lengths(1, 1),
    d.note,
    ruleText(d, p),
    hiddenText(d, p),
    ...own,
  ].join('');
}

const uniq = (text: string) => [...new Set(Array.from(text.replace(/\s/g, '')))].sort().join('');

/** 確保這份題目的字型；有新載入的時 tick 加 1 */
export async function ensureSheetFonts(d: Doc, p: Puzzle): Promise<void> {
  const { titleFont, bodyFont } = d.look;
  const want: [string, number, string][] = [
    [titleFont.family, Math.max(700, titleFont.weight), uniq(`國${d.title}`)],
    [bodyFont.family, bodyFont.weight, uniq(bodyText(d, p))],
    [bodyFont.family, Math.max(700, bodyFont.weight), uniq(bodyText(d, p))],
  ];
  const jobs: Promise<boolean>[] = [];
  let fresh = false;
  for (const [family, weight, text] of want) {
    const key = `${family}|${weight}|${text}`;
    let job = loads.get(key);
    if (!job) {
      fresh = true;
      job = ensureFont(family, weight, text, { timeoutMs: 6000 }).catch(() => false);
      loads.set(key, job);
    }
    jobs.push(job);
  }
  await Promise.all(jobs);
  if (fresh) useFontTick.setState((s) => ({ tick: s.tick + 1 }));
}

export function useSheetFonts(d: Doc, p: Puzzle | null): void {
  useEffect(() => {
    if (!p) return;
    const timer = setTimeout(() => void ensureSheetFonts(d, p), 200);
    return () => clearTimeout(timer);
  }, [d, p]);
}
