/** 這一頁的立體人偶畫面：看不到的畫布，只用來畫姿勢的縮圖與設定圖上的姿勢（要用到時才建立）。 */
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { initialDoc } from '@/core/doll/doc';
import { poseOf } from '@/core/doll/library';
import { DollStage, FOV } from '@/core/doll/stage';
import type { Shot } from './model';
import { cropOf, lookOf, sceneOf } from './prompt';

let stage: DollStage | null = null;
let failed = false;
let timer = 0;
const watchers = new Set<() => void>();
const watch = (w: () => void) => {
  watchers.add(w);
  /* 先讓頁面畫出來，再建立 3D 畫面 */
  if (!stage && !failed && !timer)
    timer = window.setTimeout(() => {
      try {
        stage = new DollStage(document.createElement('canvas'));
      } catch {
        failed = true;
      }
      for (const v of watchers) v();
    }, 60);
  return () => {
    watchers.delete(w);
  };
};
/** null＝還沒好，或這個瀏覽器不行 */
export const useStage = (): DollStage | null => useSyncExternalStore(watch, () => stage);
export const useStageFailed = (): boolean => useSyncExternalStore(watch, () => failed);

const SIZE = { width: 960, height: 720 };
/** 目前的姿勢畫成圖（給設定圖和預覽）；沒有姿勢或畫不出來是 null */
export function usePoseImage(
  shot: Shot,
  on = true,
): { image: HTMLCanvasElement; name: string } | null {
  const s = useStage();
  const { pose, staged, angle, flip, crop, aim } = shot;
  const [made, setMade] = useState<{ image: HTMLCanvasElement; name: string } | null>(null);
  const ask = useMemo(
    () => ({ pose, staged, angle, flip, crop, aim }),
    [pose, staged, angle, flip, crop, aim],
  );
  useEffect(() => {
    const scene = on ? sceneOf(ask) : null;
    if (!s || !scene) {
      setMade(null);
      return;
    }
    /* 連續換好幾個時只畫最後一個 */
    const t = window.setTimeout(() => {
      const doc = { ...initialDoc(), ...scene, lineWidth: 130 };
      const look = s.fit(
        scene.figures,
        { ...lookOf(ask), fov: FOV },
        SIZE.width / SIZE.height,
        cropOf(ask),
      );
      setMade({
        image: s.shoot({
          kind: 'doll',
          doc,
          figures: scene.figures,
          look,
          transparent: true,
          ...SIZE,
        }),
        name: ask.staged ? '自己擺的姿勢' : (poseOf(ask.pose)?.name ?? ''),
      });
    }, 40);
    return () => window.clearTimeout(t);
  }, [s, ask, on]);
  return made;
}
