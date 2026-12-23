/** 畫面共用：排好的書、圖片、目前在哪一頁，和原稿與頁面之間的跳轉 */
import { createContext, useContext, useDeferredValue, useMemo } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { type Book, buildBook, textOf } from './book';
import { useBookFont } from './fonts';
import { assets, imageIds, tool } from './model';

export interface Jump {
  chapter: number;
  start: number;
  end: number;
}

export interface BookCtx {
  book: Book;
  images: ReadonlyMap<string, ImageBitmap>;
  fontLoading: boolean;
  fontFailed: boolean;
  /** 目前的頁（0 起算） */
  page: number;
  /** 剛跳過去的那一行（在預覽上框起來） */
  spot: { page: number; column: number; line: number } | null;
  setPage: (page: number) => void;
  /** 跳到原稿並選起來 */
  toSource: (j: Jump) => void;
  /** 跳到排出這一段的頁 */
  toPage: (chapter: number, src: number) => void;
}

export const BookContext = createContext<BookCtx | null>(null);
export function useBookCtx(): BookCtx {
  const c = useContext(BookContext);
  if (!c) throw new Error('useBookCtx 必須在 App 裡使用');
  return c;
}

export function useBook() {
  const now = tool.use((d) => d);
  /* 打字先出現在原稿，排版晚一點跟上 */
  const doc = useDeferredValue(now);
  const text = useMemo(() => textOf(doc), [doc]);
  const bold = doc.chapter.bold || doc.titlePage.on || doc.toc.on || doc.colophon.on;
  const hasBold = bold || doc.chapters.some((c) => /\[(?:粗體|bold|b)\]/.test(c.body));
  const font = useBookFont(doc.text.font, text, hasBold ? text : '');
  const { bitmaps } = useAssetBitmaps(assets, imageIds(doc));
  const book = useMemo(() => buildBook(doc, font.env, font.key), [doc, font.env, font.key]);
  return { book, images: bitmaps, fontLoading: font.loading, fontFailed: font.failed };
}
