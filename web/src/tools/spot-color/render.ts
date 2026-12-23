/** 畫面上的預覽與範本的小圖：分色在 Worker 裡算，永遠只追最新的一份 */
import { type RefObject, useEffect, useReducer, useRef, useState } from 'react';
import { loadArt } from '@/core/artlib/sources';
import { imageSize } from '@/core/image';
import { allParts, paint, sourceOf } from './compose';
import { artsOf, blankDoc, fitPlace, type SpotDoc, sizeOf } from './model';
import { applyPreset, PRESETS } from './presets';
import { type Canvas, inspect } from './toner';

/** 預覽最長邊的 px */
const PREVIEW = 1400;
/** 停手多久之後畫清楚的（毫秒） */
const REST = 200;

/**
 * 把 d 畫進 ref 的畫布：剛改的時候先畫一半大小的（拖曳才跟得上），停手之後再畫清楚的。
 * stamp 變了（圖、字型載好）也重畫。回傳 ready＝畫過第一張、busy＝還在算。
 */
export function useSpotPreview(
  ref: RefObject<HTMLCanvasElement | null>,
  d: SpotDoc,
  own: ImageBitmap | undefined,
  stamp: string,
): { ready: boolean; busy: boolean; failed: boolean } {
  const [state, setState] = useState({ ready: false, busy: true, failed: false });
  const want = useRef<{ d: SpotDoc; own: ImageBitmap | undefined; at: number } | null>(null);
  const running = useRef(false);
  const first = useRef(true);
  /* 這台電腦畫一半大小的還是慢：改畫三分之一 */
  const slow = useRef(false);
  const wake = useRef<() => void>(() => undefined);
  // biome-ignore lint/correctness/useExhaustiveDependencies: stamp 變了＝用到的圖或字型載好了，要重畫
  useEffect(() => {
    /* 第一張畫好之前畫布就有對的長寬比 */
    if (first.current && ref.current) {
      const [w, h] = sizeOf(d);
      const k = Math.min(1, PREVIEW / Math.max(w, h));
      Object.assign(ref.current, { width: Math.round(w * k), height: Math.round(h * k) });
    }
    want.current = { d, own, at: performance.now() };
    const loop = async () => {
      if (running.current) return;
      running.current = true;
      let sharp: unknown = null;
      try {
        while (want.current && want.current !== sharp) {
          const job = want.current;
          const [w, h] = sizeOf(job.d);
          const full = Math.min(1, PREVIEW / Math.max(w, h));
          const wait = REST - (performance.now() - job.at);
          const rough = !first.current && wait > 0;
          const scale = rough ? full * (slow.current ? 0.34 : 0.5) : full;
          const from = performance.now();
          const parts = await allParts(job.d, sourceOf(job.d, job.own), full, { quick: scale });
          /* 算的時候又改了：這張如果是清楚的就不用畫了 */
          if (!rough && want.current !== job) continue;
          if (ref.current) paint(job.d, { scale, parts }, ref.current);
          if (ref.current) ref.current.dataset.quality = rough ? 'rough' : 'sharp';
          if (rough) {
            slow.current = performance.now() - from > (slow.current ? 60 : 110);
            /* 等停手；又改了就馬上醒來 */
            if (want.current === job)
              await new Promise<void>((done) => {
                wake.current = done;
                setTimeout(done, wait);
              });
          } else sharp = job;
          first.current = false;
          setState((s) => (s.ready && !s.failed ? s : { ready: true, busy: true, failed: false }));
        }
        setState({ ready: true, busy: false, failed: false });
      } catch {
        want.current = null;
        setState((s) => ({ ...s, busy: false, failed: true }));
      } finally {
        running.current = false;
      }
    };
    setState((s) => (s.busy ? s : { ...s, busy: true }));
    wake.current();
    void loop();
  }, [d, own, stamp, ref]);
  return state;
}

const THUMB = 0.17;
/**
 * 範本的小圖：用放上的圖（沒有就用範本自己的人）真的畫一次，一張一張補上。
 * 回傳的 key 變了＝又好了一張。
 */
export function usePresetThumbs(
  own: { id: string; bitmap: ImageBitmap; cut: boolean } | null,
  waiting: boolean,
): { get: (id: string) => Canvas | undefined; done: number } {
  const [done, bump] = useReducer((n: number) => n + 1, 0);
  const store = useRef(new Map<string, Canvas>());
  const { id = '', bitmap, cut = false } = own ?? {};
  useEffect(() => {
    if (waiting) return;
    let live = true;
    void (async () => {
      for (const p of PRESETS) {
        const d = blankDoc();
        applyPreset(d, p.id);
        if (bitmap) {
          d.image = { id, name: '', width: bitmap.width, height: bitmap.height };
          d.cut = cut;
          fitPlace(d, bitmap, inspect(bitmap, bitmap.width, bitmap.height).box);
        }
        await Promise.all(artsOf(d).map((a) => loadArt(a).catch(() => undefined)));
        if (!live) return;
        const source = sourceOf(d, bitmap);
        if (!source) continue;
        if (!bitmap) fitPlace(d, imageSize(source.image as HTMLCanvasElement));
        try {
          const parts = await allParts(d, source, THUMB, { once: true });
          if (!live) return;
          store.current.set(p.id, paint(d, { scale: THUMB, parts }));
          bump();
        } catch {
          return;
        }
      }
    })();
    return () => {
      live = false;
    };
  }, [id, bitmap, cut, waiting]);
  return { get: (p) => store.current.get(p), done };
}
