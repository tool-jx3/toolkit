/** 畫面共用的小勾子：字型與自己的圖、零件做好了要重畫、畫布的大小 */
import { type RefObject, useEffect, useMemo, useRef, useState } from 'react';
import { useAssetBitmaps } from '@/core/assets';
import { ensureFont, fontCss } from '@/core/fonts';
import { useFacesVersion } from '@/ui/usePictureFaces';
import type { Darkroom, Extras } from './darkroom';
import { assets, type BoothDoc, imageIds, tool } from './model';
import { lease } from './session';

/** 相紙、貼紙、牌子上全部的字 */
export function textOf(d: BoothDoc): string {
  const all = [d.paper.caption, d.paper.note];
  for (const m of d.marks) if (m.kind === 'text') all.push(m.text);
  for (const c of d.cuts)
    for (const [i] of d.dolls.entries()) all.push(c.acts[i]?.prop ? (c.acts[i]?.text ?? '') : '');
  return [...new Set(all.join(''))].sort().join('');
}
export const loadFonts = (d: BoothDoc) =>
  ensureFont(d.font.family, d.font.weight, textOf(d) || '字');

export function useExtras(): Extras {
  const d = tool.use((v) => v);
  const ids = useMemo(() => [...new Set(imageIds(d).filter((x): x is string => !!x))], [d]);
  const { bitmaps } = useAssetBitmaps(assets, ids);
  const { font } = d;
  const text = textOf(d);
  const [tick, setTick] = useState(0);
  const faces = useFacesVersion();
  useEffect(() => {
    let live = true;
    void ensureFont(font.family, font.weight, text || '字')
      .catch(() => false)
      .then(() => live && setTick((n) => n + 1));
    return () => {
      live = false;
    };
  }, [font.family, font.weight, text]);
  /* tick、faces：字載好了要換一份，畫面才會重畫 */
  return useMemo<Extras>(
    () => ({
      image: (id) => bitmaps.get(id) ?? null,
      font: (px) => fontCss(font, px),
      sign: `${font.family}|${font.weight}|${tick}|${faces}|${bitmaps.size}`,
    }),
    [bitmaps, font, tick, faces],
  );
}

/** 零件做好時會變的數字；一次來很多件時隔一段才變一次，不會每一件都重畫 */
export function usePartsTick(room: Darkroom | null): number {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!room) return;
    let timer = 0;
    const off = room.parts.subscribe(() => {
      if (!room.parts.waiting) {
        window.clearTimeout(timer);
        timer = 0;
        setN(room.parts.version);
      } else if (!timer)
        timer = window.setTimeout(() => {
          timer = 0;
          setN(room.parts.version);
        }, 420);
    });
    return () => {
      off();
      window.clearTimeout(timer);
    };
  }, [room]);
  return n;
}

/** 下一格畫面才畫，連續的變化只畫最後一次；匯出中先等 */
export function usePaint(paint: () => void, wait = 0): void {
  const latest = useRef(paint);
  latest.current = paint;
  useEffect(() => {
    /* paint 換了就排一次 */
    void paint;
    let raf = 0;
    let timer = 0;
    const go = () => {
      if (lease.busy) timer = window.setTimeout(go, 250);
      else raf = requestAnimationFrame(() => latest.current());
    };
    if (wait) timer = window.setTimeout(go, wait);
    else go();
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [paint, wait]);
}

/** 畫布要畫多大（像素）：跟著顯示的大小與螢幕的倍率 */
export function useCanvasSize(
  ref: RefObject<HTMLElement | null>,
  aspect: number,
  most = 1400,
): [number, number] {
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const k = Math.min(2, window.devicePixelRatio || 1);
      if (r.width > 1) setW(Math.round((r.width * k) / 8) * 8);
    };
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    measure();
    return () => watch.disconnect();
  }, [ref]);
  const width = Math.min(w, aspect >= 1 ? most : Math.round(most * aspect));
  return [width, Math.round(width / aspect)];
}
