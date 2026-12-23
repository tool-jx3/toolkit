/** 「圖上的字型」和畫圖之間的接線（`@/core/vector/faces`）：預覽登記用到的字型、文件的替換套到這一頁 */
import { useEffect, useLayoutEffect, useSyncExternalStore } from 'react';
import { ensureFont, type FontValue, fontFamilyCss, resolveFontWeight } from '@/core/fonts';
import type { FontSwaps } from '@/core/fonts/swaps';
import type { Picture } from '@/core/vector';
import {
  facesVersion,
  onFacesChange,
  type PictureFace,
  pictureFaces,
  setPictureFaces,
  showFaces,
  shownFaces,
} from '@/core/vector/faces';

/** 登記這個預覽用到的字型；回傳的數字變了就要重畫。pictures 只在 source 換了時才叫 */
export function useShownFaces(pictures: () => Iterable<Picture>, source: unknown): number {
  // biome-ignore lint/correctness/useExhaustiveDependencies: 圖由 source 決定
  useEffect(() => showFaces(pictureFaces([...pictures()])), [source]);
  return useFacesVersion();
}
/** 換了字型、字載好時會變的數字：自己把圖存成畫布的工具放進相依 */
export const useFacesVersion = (): number => useSyncExternalStore(onFacesChange, facesVersion);

export const usePreviewFaces = (): readonly string[] =>
  useSyncExternalStore(onFacesChange, shownFaces);

const faceOf = (font: FontValue): PictureFace => ({
  css: fontFamilyCss(font.family),
  /* 上傳與本站的字型只有一種粗細：不要讓瀏覽器自己加粗 */
  weight: (wanted) => (font.source === 'upload' ? 400 : resolveFontWeight(font, wanted)),
  load: (weight, chars) => ensureFont(font.family, weight, chars),
});

const NONE: ReadonlyMap<string, PictureFace> = new Map();
export function useFontSwaps(swaps: FontSwaps | undefined): void {
  useLayoutEffect(() => {
    setPictureFaces(
      swaps ? new Map(Object.entries(swaps).map(([key, font]) => [key, faceOf(font)])) : NONE,
    );
  }, [swaps]);
  useLayoutEffect(() => () => setPictureFaces(NONE), []);
}
