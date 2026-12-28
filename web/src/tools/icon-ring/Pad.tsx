/** 疊在預覽上：拖曳移動、滾輪與兩指縮放、方向鍵與加減號。動的是目前選的那一層 */
import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from 'react';
import { createPointerGesture } from '@/ui/pointerGesture';
import { type Layer, moveTo, type Place, placeOf, tool, zoomAround } from './model';

export function Pad({ layer, label }: { layer: Layer; label: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  const [gesture] = useState(createPointerGesture);
  const from = useRef<Place | null>(null);
  const wheel = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const start = () => {
    const p = placeOf(tool.now(), layer);
    from.current = p ? { ...p } : null;
  };
  const edit = (run: (p: Place) => void) =>
    tool.edit((d) => {
      const p = placeOf(d, layer);
      if (p) run(p);
    });
  /** 螢幕座標 → 邊長的 %，從中心算 */
  const spot = (x: number, y: number): [number, number] => {
    const b = ref.current!.getBoundingClientRect();
    return [((x - b.left) / b.width - 0.5) * 100, ((y - b.top) / b.height - 0.5) * 100];
  };
  const settle = () => {
    if (wheel.current === undefined) return;
    clearTimeout(wheel.current);
    wheel.current = undefined;
    tool.gesture.commit();
  };
  const onWheel = useRef<(e: WheelEvent) => void>(() => undefined);
  onWheel.current = (e) => {
    /* 按住 Ctrl 是放大整個預覽，交給舞台 */
    if (e.ctrlKey || e.metaKey || gesture.active()) return;
    const p = placeOf(tool.now(), layer);
    if (!p) return;
    e.preventDefault();
    if (wheel.current === undefined) tool.gesture.begin();
    clearTimeout(wheel.current);
    wheel.current = setTimeout(settle, 350);
    const by = Math.max(-240, Math.min(240, e.deltaMode ? e.deltaY * 33 : e.deltaY));
    const next = p.zoom * Math.exp(-by * 0.0012);
    /* 很小的時候也至少動 1% */
    const zoom = Math.abs(next - p.zoom) < 1 ? p.zoom - Math.sign(by) : next;
    const old = { ...p };
    edit((q) => zoomAround(q, old, zoom, ...spot(e.clientX, e.clientY)));
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: 事件只掛一次，內容看 ref
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const run = (e: WheelEvent) => onWheel.current(e);
    el.addEventListener('wheel', run, { passive: false });
    return () => {
      el.removeEventListener('wheel', run);
      settle();
    };
  }, []);

  const up = (e: PointerEvent) => {
    if (!gesture.active()) return;
    if (gesture.up(e.pointerId)) start();
    if (!gesture.active()) tool.gesture.commit();
  };
  const key = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const by = e.shiftKey ? 2 : 0.2;
    const move = (
      { ArrowLeft: [-by, 0], ArrowRight: [by, 0], ArrowUp: [0, -by], ArrowDown: [0, by] } as Record<
        string,
        [number, number]
      >
    )[e.key];
    const zoom = e.key === '+' || e.key === '=' ? 1.04 : e.key === '-' ? 1 / 1.04 : 0;
    if (!move && !zoom) return;
    e.preventDefault();
    e.stopPropagation();
    edit((p) => {
      if (move) moveTo(p, p.x + move[0], p.y + move[1]);
      else zoomAround(p, { ...p }, p.zoom * zoom, 0, 0);
    });
  };
  return (
    <button
      ref={ref}
      type="button"
      data-testid="ring-pad"
      aria-label={label}
      className="absolute inset-0 block size-full cursor-grab touch-none appearance-none border-0 bg-transparent p-0 outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-inset active:cursor-grabbing"
      onPointerDown={(e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        settle();
        e.currentTarget.setPointerCapture(e.pointerId);
        if (!gesture.active()) tool.gesture.begin();
        if (
          gesture.down(
            e.pointerId,
            ...(spot(e.clientX, e.clientY).map((v) => v * 10) as [number, number]),
          )
        )
          start();
      }}
      onPointerMove={(e) => {
        const [x, y] = spot(e.clientX, e.clientY);
        const g = gesture.move(e.pointerId, x * 10, y * 10);
        const old = from.current;
        if (!g || !old) return;
        edit((p) => {
          if (g.kind === 'pan') moveTo(p, old.x + g.dx / 10, old.y + g.dy / 10);
          else {
            zoomAround(p, old, old.zoom * g.scale, g.originX / 10, g.originY / 10);
            moveTo(p, p.x + g.dx / 10, p.y + g.dy / 10);
          }
        });
      }}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={key}
    />
  );
}
