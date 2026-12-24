/** 圖上用到 Google 字型時先載好，載好後加 1（放進 useMemo 的相依，圖就會重畫；2026-12-23） */

import { useEffect, useState } from 'react';
import { ensureFont } from '@/core/fonts';
import { useFacesVersion } from './usePictureFaces';

export function usePictureFonts(
  fonts: readonly (readonly [family: string, weight: number])[],
  text: string,
): number {
  const [tick, setTick] = useState(0);
  const key = JSON.stringify([fonts, [...new Set(text)].sort().join('')]);
  useEffect(() => {
    let live = true;
    const [list, chars] = JSON.parse(key) as [[string, number][], string];
    void Promise.all(list.map(([f, w]) => ensureFont(f, w, chars).catch(() => false))).then(() => {
      if (live) setTick((n) => n + 1);
    });
    return () => {
      live = false;
    };
  }, [key]);
  return tick + useFacesVersion();
}
