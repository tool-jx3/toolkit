/**
 * 版面用到的字型：標題、規則帶、介面小字。載入好之後 tick 加 1，預覽重畫（部件的快取以 tick 為鍵的一部分）。
 */

import { useEffect } from 'react';
import { create } from 'zustand';
import { ensureFont } from '@/core/fonts';
import { useFacesRepaint } from '@/ui/usePictureFaces';
import { ruleText } from './draw/items';
import { type FontSpec, RULE_FONTS, titleFont, UI_FONT } from './draw/text';
import type { Doc } from './model';

export const useFontTick = create<{ tick: number }>(() => ({ tick: 0 }));
const bump = () => useFontTick.setState((s) => ({ tick: s.tick + 1 }));

const fontLoads = new Map<string, Promise<boolean>>();

function need(
  spec: FontSpec,
  text: string,
  out: Map<string, { family: string; weight: number; text: string }>,
) {
  for (const family of new Set([spec.family, spec.cjk])) {
    const key = `${family}|${spec.weight}`;
    const cur = out.get(key);
    out.set(key, { family, weight: spec.weight, text: (cur?.text ?? '') + text });
  }
}

/** 這份版面要的字型與字（Google Fonts 的中日韓字型只下載用到的字） */
export function fontNeeds(d: Doc): { family: string; weight: number; text: string }[] {
  const out = new Map<string, { family: string; weight: number; text: string }>();
  need(UI_FONT, '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ·', out);
  need({ ...UI_FONT, weight: 600 }, '', out);
  need({ ...UI_FONT, weight: 700 }, '', out);
  for (const it of d.items) {
    if (it.kind === 'title') {
      need(titleFont(it.font), it.text, out);
      need({ ...UI_FONT, weight: 600 }, it.sub, out);
    } else if (it.kind === 'rules') {
      const text = it.rules.map((r) => ruleText(it, r.key, r.label)).join('');
      need(RULE_FONTS[it.style].spec, it.lang === 'en' ? text.toUpperCase() : text, out);
    } else if (it.kind === 'frame') {
      need({ ...UI_FONT, weight: 600 }, it.folioTop + it.folioBottom, out);
    } else if (it.kind === 'card') {
      need({ ...UI_FONT, weight: 700 }, it.label, out);
      need({ ...UI_FONT, weight: 400 }, it.sub, out);
    } else if (it.kind === 'standee' || it.kind === 'mapSlot') {
      need({ ...UI_FONT, weight: 700 }, it.kind === 'standee' ? it.tag + it.sub : it.label, out);
    } else if (it.kind === 'polaroid') {
      need(titleFont('rounded'), it.caption, out);
      need(UI_FONT, it.date, out);
    }
  }
  return [...out.values()];
}

/** 確保字型都載入（新的字型或新的字才載）；全部好了之後 tick 加 1 */
export async function ensureDocFonts(d: Doc): Promise<void> {
  const jobs: Promise<boolean>[] = [];
  for (const n of fontNeeds(d)) {
    const chars = [...new Set(Array.from(n.text))].sort().join('');
    const key = `${n.family}|${n.weight}|${chars}`;
    let p = fontLoads.get(key);
    if (!p) {
      p = ensureFont(n.family, n.weight, chars || undefined, { timeoutMs: 6000 }).catch(
        () => false,
      );
      fontLoads.set(key, p);
      jobs.push(p);
    }
  }
  if (!jobs.length) return;
  await Promise.all(jobs);
  bump();
}

/** React：版面變了就確保字型（0.3 秒防抖） */
export function useDocFonts(d: Doc): void {
  useFacesRepaint(bump);
  useEffect(() => {
    const t = setTimeout(() => {
      void ensureDocFonts(d);
    }, 300);
    return () => clearTimeout(t);
  }, [d]);
}
