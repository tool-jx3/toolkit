/** 用到的 Lottie 檔：讀出來、開好播放器；不用了就關掉 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { AssetStore } from '@/core/assets';
import { type LottieFilm, openLottie } from './lottie';

export function useLottieFilms(
  assets: AssetStore,
  ids: readonly string[],
): { films: ReadonlyMap<string, LottieFilm>; failed: readonly string[] } {
  const key = [...new Set(ids)].sort().join(',');
  const open = useRef(new Map<string, LottieFilm>());
  const [state, setState] = useState<{ tick: number; failed: string[] }>({ tick: 0, failed: [] });
  useEffect(() => {
    let live = true;
    const wanted = key ? key.split(',') : [];
    const map = open.current;
    for (const [id, film] of map)
      if (!wanted.includes(id)) {
        map.delete(id);
        film.close();
      }
    void Promise.all(
      wanted
        .filter((id) => !map.has(id))
        .map(async (id) => {
          try {
            const blob = await assets.get(id);
            if (!blob) return id;
            const film = await openLottie(await blob.text());
            if (!live || map.has(id)) film.close();
            else map.set(id, film);
            return null;
          } catch {
            return id;
          }
        }),
    ).then((r) => {
      if (live) setState((s) => ({ tick: s.tick + 1, failed: r.filter((v) => v !== null) }));
    });
    return () => {
      live = false;
    };
  }, [assets, key]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick 變了＝開好的播放器變了
  const films = useMemo(() => new Map(open.current), [state.tick]);
  return { films, failed: state.failed };
}
