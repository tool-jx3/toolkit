/**
 * 地圖用到的字型：只下載用到的字；載入好之後 tick 加 1，預覽重畫、重新排版（字寬變了）。
 */
import { useEffect } from 'react';
import { create } from 'zustand';
import { ensureFont, type FontValue } from '@/core/fonts';
import type { Doc } from './model';
import { S } from './strings';
import { nameFontOf, textFontOf } from './themes';

export const useFontTick = create<{ tick: number }>(() => ({ tick: 0 }));

const loads = new Map<string, Promise<boolean>>();

/** 名字用的字型：地點名、標題、頁名；標示用的字型：其他全部 */
function textsOf(d: Doc): { name: string; text: string } {
  const names = [d.title, ...d.pages.flatMap((p) => [p.name, ...p.places.map((q) => q.name)])];
  const rest = [
    '0123456789↑↓⇒・（）…',
    S.sheet.hidden,
    S.sheet.secretMark,
    S.page.untitled(1),
    ...d.routes.map((r) => r.label),
    ...d.pages.flatMap((p) => p.places.flatMap((q) => [...q.tags, ...q.people.map((n) => n.name)])),
  ];
  return { name: `${names.join('')}第頁`, text: [...names, ...rest].join('') };
}

const uniq = (t: string) => [...new Set(Array.from(t.replace(/\s+/g, '')))].sort().join('');

/** 確保字型都載入（新的字型或新的字才載）；有新載入的回傳 true */
export async function ensureMapFonts(d: Doc): Promise<boolean> {
  const { name, text } = textsOf(d);
  const jobs: Promise<boolean>[] = [];
  const add = (f: FontValue, chars: string) => {
    const key = `${f.family}|${f.weight}|${chars}`;
    if (loads.has(key)) return;
    const p = ensureFont(f.family, f.weight, chars, { timeoutMs: 6000 }).catch(() => false);
    loads.set(key, p);
    jobs.push(p);
  };
  add(nameFontOf(d.look), uniq(name));
  add(textFontOf(d.look), uniq(text));
  if (!jobs.length) return false;
  await Promise.all(jobs);
  return true;
}

/** React：文件變了就確保字型（0.3 秒防抖） */
export function useMapFonts(d: Doc): void {
  useEffect(() => {
    const timer = setTimeout(() => {
      void ensureMapFonts(d).then((fresh) => {
        if (fresh) useFontTick.setState((s) => ({ tick: s.tick + 1 }));
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [d]);
}
