/** 換特效時下載它的程式、先編好著色程式；好了才開始畫 */
import { useEffect, useRef, useState } from 'react';
import { warmUp } from './clip';
import type { FxModule } from './fx';
import { type EffectId, loadFx } from './loaders';
import type { VfxDoc } from './model';

type State = { id: EffectId | null; module: FxModule | null; error: string | null };
const EMPTY: State = { id: null, module: null, error: null };
export function useModule(d: VfxDoc): { module: FxModule | null; error: string | null } {
  const [state, setState] = useState<State>(EMPTY);
  const now = useRef(d);
  now.current = d;
  const { effect } = d;
  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const module = await loadFx(effect);
        if (alive) await warmUp(now.current, module);
        if (alive) setState({ id: effect, module, error: null });
      } catch {
        if (alive)
          setState({ id: effect, module: null, error: '特效下載失敗，請檢查網路後再試一次。' });
      }
    })();
    return () => {
      alive = false;
    };
  }, [effect]);
  return state.id === effect ? state : EMPTY;
}
