/** 可以拖的畫布：拖曳、兩指、滾輪、方向鍵 */
import { type KeyboardEvent, type PointerEvent, type RefObject, useEffect, useRef } from 'react';
import { createPointerGesture } from '@/ui/pointerGesture';

export interface Handling {
  /** dx、dy 是佔畫布寬、高的幾成（從上一次算） */
  onDrag: (dx: number, dy: number) => void;
  onZoom: (k: number) => void;
  onReset: () => void;
  begin?: () => void;
  commit?: () => void;
}
export function useHandling(ref: RefObject<HTMLCanvasElement | null>, h: Handling) {
  const now = useRef(h);
  now.current = h;
  const g = useRef(createPointerGesture());
  const last = useRef({ x: 0, y: 0, k: 1 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let timer = 0;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      now.current.begin?.();
      now.current.onZoom(Math.exp(-e.deltaY * 0.0012));
      window.clearTimeout(timer);
      timer = window.setTimeout(() => now.current.commit?.(), 350);
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => {
      window.clearTimeout(timer);
      el.removeEventListener('wheel', wheel);
    };
  }, [ref]);
  const rebase = () => {
    last.current = { x: 0, y: 0, k: 1 };
  };
  const up = (e: PointerEvent) => {
    if (g.current.up(e.pointerId)) rebase();
    if (!g.current.active()) now.current.commit?.();
  };
  return {
    onPointerDown: (e: PointerEvent<HTMLCanvasElement>) => {
      if (e.button) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      if (!g.current.active()) now.current.begin?.();
      if (g.current.down(e.pointerId, e.clientX, e.clientY)) rebase();
    },
    onPointerMove: (e: PointerEvent<HTMLCanvasElement>) => {
      const s = g.current.move(e.pointerId, e.clientX, e.clientY);
      if (!s) return;
      const r = e.currentTarget.getBoundingClientRect();
      const [x, y] = [s.dx / r.width, s.dy / r.height];
      now.current.onDrag(x - last.current.x, y - last.current.y);
      const k = s.kind === 'pinch' ? s.scale : 1;
      if (k !== last.current.k) now.current.onZoom(k / last.current.k);
      last.current = { x, y, k };
    },
    onPointerUp: up,
    onPointerCancel: up,
    onKeyDown: (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = now.current;
      const act: Record<string, () => void> = {
        ArrowLeft: () => t.onDrag(-0.04, 0),
        ArrowRight: () => t.onDrag(0.04, 0),
        ArrowUp: () => t.onDrag(0, -0.04),
        ArrowDown: () => t.onDrag(0, 0.04),
        '+': () => t.onZoom(1.1),
        '=': () => t.onZoom(1.1),
        '-': () => t.onZoom(1 / 1.1),
        Home: t.onReset,
      };
      const run = act[e.key];
      if (!run) return;
      e.preventDefault();
      run();
    },
  };
}
