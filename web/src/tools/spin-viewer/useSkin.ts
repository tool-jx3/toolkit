/** 展示用的貼圖：設定改了就重畫；放了自己的圖時要等圖讀好 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { PICTURE_FONT } from '@/core/vector';
import { facesReady } from '@/core/vector/faces';
import { titleFrame } from '@/core/vector/stage';
import { useShownFaces } from '@/ui/usePictureFaces';
import { layoutOf, type SpinArt } from './art';
import type { SpinDoc } from './model';
import { makeSkin, NO_SKIN, plateText, type Skin, skinKey } from './skin';

export function useSkin(
  d: SpinDoc,
  art: SpinArt | null,
): { skin: Skin; words: string[]; error: string; fresh: (art: SpinArt) => Promise<Skin> } {
  const text = JSON.stringify(plateText(d.display, d.title));
  const words = useMemo(() => JSON.parse(text) as string[], [text]);
  const faces = useShownFaces(() => [titleFrame(1, 1, PICTURE_FONT, words)], words);
  const key = skinKey(d.display, d.title, art && layoutOf(d, art));
  const [state, setState] = useState<{ skin: Skin; error: string }>({ skin: NO_SKIN, error: '' });
  const now = useRef({ d, art });
  now.current = { d, art };
  // biome-ignore lint/correctness/useExhaustiveDependencies: key 是會影響貼圖的設定，faces 是字型載好了
  useEffect(() => {
    let alive = true;
    /* 拖滑桿、選顏色時不要每動一下就重畫 */
    const t = setTimeout(async () => {
      const { d: doc, art: a } = now.current;
      const at = a && layoutOf(doc, a);
      try {
        const skin = at ? await makeSkin(doc.display, doc.title, at) : NO_SKIN;
        if (alive) setState({ skin, error: '' });
      } catch {
        if (alive) setState((s) => ({ ...s, error: '背板或佈景的圖讀不了，請換一張試試。' }));
      }
    }, 60);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [key, faces]);
  /** 匯出用：照現在的設定重新畫一次，等字型載好 */
  const fresh = useRef(async (a: SpinArt) => {
    const doc = now.current.d;
    const at = layoutOf(doc, a);
    if (!at) return NO_SKIN;
    const list = plateText(doc.display, doc.title);
    if (list.length) await facesReady(() => [titleFrame(1, 1, PICTURE_FONT, list)]);
    return makeSkin(doc.display, doc.title, at);
  }).current;
  return { ...state, words, fresh };
}
