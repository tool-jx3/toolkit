/** 「圖上的字型」和畫圖之間的接線（`@/core/vector/faces`）：預覽登記用到的字型、文件的替換套到這一頁 */
import { useEffect, useLayoutEffect, useSyncExternalStore } from 'react';
import { type FontValue, fontFamilyCss, loadFont, resolveFontWeight } from '@/core/fonts';
import {
  DEFAULT_FACE,
  faceOf,
  facesVersion,
  needFace,
  onFacesChange,
  type PictureFace,
  setPictureFaces,
  showFaces,
  shownFaces,
  swappedFace,
} from '@/core/fonts/faces';
import type { FontSwaps } from '@/core/fonts/swaps';
import type { Picture } from '@/core/vector';
import { pictureFaces } from '@/core/vector/faces';

/** 登記這個預覽用到的字型；回傳的數字變了就要重畫。pictures 只在 source 換了時才叫 */
export function useShownFaces(pictures: () => Iterable<Picture>, source: unknown): number {
  // biome-ignore lint/correctness/useExhaustiveDependencies: 圖由 source 決定
  useEffect(() => {
    const id = {};
    showFaces(id, pictureFaces([...pictures()]));
    return () => showFaces(id, null);
  }, [source]);
  return useFacesVersion();
}
/** 換了字型、字載好時會變的數字：自己把圖存成畫布的工具放進相依 */
export const useFacesVersion = (): number => useSyncExternalStore(onFacesChange, facesVersion);

/** 工具有自己的「字型載好就重畫」計數時：換了字型也叫它（repaint 用模組裡固定的函式） */
export const useFacesRepaint = (repaint: () => void): void =>
  useEffect(() => onFacesChange(repaint), [repaint]);

/** 畫面上的文字（不是畫布）：這種字型換成別的時，要寫在 style 的 font-family；沒換是 undefined */
export function useFaceFamily(family = DEFAULT_FACE): string | undefined {
  const version = useFacesVersion();
  /* 樣式表要先在頁面上，之後瀏覽器自己載用到的字 */
  // biome-ignore lint/correctness/useExhaustiveDependencies: version：換了字型
  useEffect(() => {
    const face = swappedFace(family);
    if (face) for (const w of [400, 700]) needFace(face, face.weight(w), '永A');
  }, [family, version]);
  const now = faceOf(family).family;
  return now === family ? undefined : now;
}

export const usePreviewFaces = (): readonly string[] =>
  useSyncExternalStore(onFacesChange, shownFaces);

const toFace = (font: FontValue): PictureFace => ({
  family: font.family,
  css: fontFamilyCss(font.family),
  /* 上傳與本站的字型只有一種粗細：不要讓瀏覽器自己加粗 */
  weight: (wanted) => (font.source === 'upload' ? 400 : resolveFontWeight(font, wanted)),
  load: (weight, chars) => loadFont(font.family, weight, chars),
});

const NONE: ReadonlyMap<string, PictureFace> = new Map();
export function useFontSwaps(swaps: FontSwaps | undefined): void {
  useLayoutEffect(() => {
    setPictureFaces(
      swaps ? new Map(Object.entries(swaps).map(([key, font]) => [key, toFace(font)])) : NONE,
    );
  }, [swaps]);
  useLayoutEffect(() => () => setPictureFaces(NONE), []);
}
