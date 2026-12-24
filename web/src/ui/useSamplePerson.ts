import { useEffect, useState } from 'react';
import { loadSample, peekSample, type SampleSpec } from '@/core/figure/sample';

/** 示範人物的圖；`spec` 是 null 時不載（例如使用者已經放了圖）。`spec` 放在元件外面，不要每次重做 */
export function useSamplePerson(spec: SampleSpec | null): HTMLCanvasElement | null {
  const [, ready] = useState(0);
  useEffect(() => {
    if (!spec || peekSample(spec)) return;
    let alive = true;
    void loadSample(spec).then(() => {
      if (alive) ready((n) => n + 1);
    });
    return () => {
      alive = false;
    };
  }, [spec]);
  return spec ? peekSample(spec) : null;
}
/** 同時要好幾個人；全部畫好才給 */
export function useSamplePeople(specs: readonly SampleSpec[] | null): HTMLCanvasElement[] | null {
  const [people, set] = useState<HTMLCanvasElement[] | null>(null);
  useEffect(() => {
    if (!specs) return;
    let alive = true;
    void Promise.all(specs.map(loadSample)).then((list) => {
      if (alive && list.every((c) => c)) set(list as HTMLCanvasElement[]);
    });
    return () => {
      alive = false;
    };
  }, [specs]);
  return specs && people;
}
