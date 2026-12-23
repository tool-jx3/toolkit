/** 目前的設定 → 每頁的版面、段落、頁面上的標示 */
import { useDeferredValue, useMemo, useRef } from 'react';
import { type PageLayout, type ReadOptions, readPage } from '@/core/pdf/reading/columns';
import { buildParagraphs, type Paragraph, wholeText } from '@/core/pdf/reading/paragraphs';
import type { Sheet } from '@/core/pdf/reading/runs';
import { type Overlay, overlaysOf } from './overlay';
import { type Book, type Overrides, type Settings, useReader, useSettings } from './store';

export interface Reading {
  book: Book;
  layouts: PageLayout[];
  paras: Paragraph[];
  overlays: Overlay[];
  text: string;
}

export function readOptions(s: Settings, override: 'one' | 'two' | undefined): ReadOptions {
  return {
    mode: override ?? s.mode,
    split: s.split / 100,
    preferFound: override === 'two',
    top: s.top / 100,
    bottom: s.bottom / 100,
    dropHeads: s.dropHeads,
    dropRuby: s.dropRuby,
  };
}

/** 只重算設定變了的頁面（單獨改一頁時，其他頁不用重來） */
function useLayouts(book: Book | null, settings: Settings, overrides: Overrides): PageLayout[] {
  const cache = useRef(new WeakMap<Sheet, { key: string; layout: PageLayout }>());
  return useMemo(
    () =>
      (book?.sheets ?? []).map((sheet) => {
        const options = readOptions(settings, overrides[sheet.number]);
        const key = JSON.stringify(options);
        const hit = cache.current.get(sheet);
        if (hit?.key === key) return hit.layout;
        const layout = readPage(sheet, options);
        cache.current.set(sheet, { key, layout });
        return layout;
      }),
    [book, settings, overrides],
  );
}

export function useReading(): Reading | null {
  const book = useReader((s) => s.book);
  const overrides = useReader((s) => s.overrides);
  /* 拖滑桿時先讓滑桿動，頁面晚一步跟上 */
  const settings = useDeferredValue(useSettings((s) => s.data));
  const layouts = useLayouts(book, settings, overrides);
  const { joinLines, pageMarks } = settings;
  return useMemo(() => {
    if (!book) return null;
    const paras = buildParagraphs(
      layouts.map((layout, i) => ({ number: i + 1, layout })),
      { joinLines, pageMarks },
    );
    return { book, layouts, paras, overlays: overlaysOf(layouts, paras), text: wholeText(paras) };
  }, [book, layouts, joinLines, pageMarks]);
}
