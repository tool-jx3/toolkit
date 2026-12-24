/** 畫面要用的外部資料：字型外框、放進來的圖（切成格子）、當材質的圖。 */
import { useEffect, useRef, useState } from 'react';
import type { FontValue } from '@/core/fonts';
import { loadOutlines, type OutlineBook } from '@/core/fonts/outline';
import type { Sources } from './build';
import { outlineChars, type Picture, pixelPicture } from './glyphs';
import { assets, FONT, type LayerDoc, type TitleDoc } from './model';
import type { Tile } from './paint';

export interface Loaded extends Sources {
  /** 哪些字選的字型沒有（用內建的補） */
  borrowed: string;
  missing: string;
  /** 字型讀不到 */
  failed: boolean;
}
/** 當材質的圖縮成多大的格子 */
const TILE = 48;

/** 縮成最長邊 side 格；一次最多縮一半，細節才不會漏掉 */
function shrink(bmp: ImageBitmap, side: number): ImageData | null {
  const k = side / Math.max(bmp.width, bmp.height);
  const [w, h] = [bmp.width, bmp.height].map((v) => Math.max(1, Math.round(v * k))) as [
    number,
    number,
  ];
  let from: ImageBitmap | HTMLCanvasElement = bmp;
  let [fw, fh] = [bmp.width, bmp.height];
  for (;;) {
    const last = fw <= w * 2 && fh <= h * 2;
    const [nw, nh] = last ? [w, h] : [Math.ceil(fw / 2), Math.ceil(fh / 2)];
    const c = document.createElement('canvas');
    c.width = nw;
    c.height = nh;
    const ctx = c.getContext('2d', { willReadFrequently: last });
    if (!ctx) return null;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(from, 0, 0, nw, nh);
    if (last) return ctx.getImageData(0, 0, w, h);
    from = c;
    [fw, fh] = [nw, nh];
  }
}
/** 連不上網、別的字型都沒有這個字的時候，用本站附帶的 */
async function outlinesOf(font: FontValue, chars: string): Promise<OutlineBook> {
  const book = await loadOutlines(font, chars);
  if (!book.missing) return book;
  const more = await loadOutlines(FONT, book.missing);
  return {
    ...book,
    glyphs: new Map([...book.glyphs, ...more.glyphs]),
    borrowed: book.borrowed + [...more.glyphs.keys()].join(''),
    missing: more.missing,
  };
}
/** 哪些東西變了才要重新讀 */
const needOf = (layers: readonly LayerDoc[]): string =>
  JSON.stringify(
    layers.map((l) => [
      l.id,
      outlineChars(l) ? [l.font, [...outlineChars(l)].sort().join('')] : 0,
      l.kind === 'shape' && l.shape === 'image' && l.image ? [l.image.id, l.res] : 0,
      l.tex === 'image' && l.pattern ? l.pattern.id : 0,
    ]),
  );
export async function loadSources(layers: readonly LayerDoc[]): Promise<Loaded> {
  const books = new Map<string, OutlineBook | null>();
  const pictures = new Map<string, Picture | null>();
  const tiles = new Map<string, Tile>();
  let [borrowed, missing, failed] = ['', '', false];
  await Promise.all(
    layers.flatMap((l) => {
      const jobs: Promise<void>[] = [];
      const chars = outlineChars(l);
      if (chars)
        jobs.push(
          outlinesOf(l.font, chars).then((b) => {
            books.set(l.id, b);
            borrowed += b.borrowed;
            missing += b.missing;
            failed ||= b.failed;
          }),
        );
      const { image, pattern } = l;
      if (l.kind === 'shape' && l.shape === 'image' && image)
        jobs.push(
          assets.bitmap(image.id).then((bmp) => {
            const p = bmp && shrink(bmp, l.res);
            pictures.set(l.id, p ? pixelPicture(p.data, p.width, p.height) : null);
          }),
        );
      if (l.tex === 'image' && pattern)
        jobs.push(
          assets.bitmap(pattern.id).then((bmp) => {
            const p = bmp && shrink(bmp, TILE);
            if (p) tiles.set(pattern.id, { w: p.width, h: p.height, data: p.data });
          }),
        );
      return jobs.map((j) => j.catch(() => undefined));
    }),
  );
  const once = (s: string) => [...new Set(s)].join('');
  return { books, pictures, tiles, borrowed: once(borrowed), missing: once(missing), failed };
}
/** 換字、換字型時舊的先留著，畫面才不會閃 */
export function useSources(d: TitleDoc): { loaded: Loaded | null; busy: boolean } {
  const need = needOf(d.layers);
  const [state, setState] = useState<{ need: string; loaded: Loaded } | null>(null);
  const layers = useRef(d.layers);
  layers.current = d.layers;
  useEffect(() => {
    let live = true;
    void loadSources(layers.current).then((loaded) => {
      if (live) setState({ need, loaded });
    });
    return () => {
      live = false;
    };
  }, [need]);
  return { loaded: state?.loaded ?? null, busy: state?.need !== need };
}
