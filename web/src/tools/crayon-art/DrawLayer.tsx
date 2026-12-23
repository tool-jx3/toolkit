/** 自己畫：疊在預覽上的畫布，畫的時候只畫這一筆，放開才寫進文件 */
import { type PointerEvent, useEffect, useRef } from 'react';
import { clientToLocal } from '@/core/layout';
import { type ArtDoc, MAX_POINTS, type Obj, type Stroke, sizeOf, toLocal } from './model';
import { paintLive } from './scene';

export interface Pen {
  b: Stroke['b'];
  c: string;
  w: number;
}
export function DrawLayer({
  doc,
  target,
  pen,
  onStroke,
}: {
  doc: ArtDoc;
  /** 接著畫的那一張；null＝開一張新的（中心在圖的中心） */
  target: Obj | null;
  pen: Pen;
  onStroke: (s: Stroke) => void;
}) {
  const [w, h] = sizeOf(doc);
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef<{ id: number; p: number[] } | null>(null);
  const raf = useRef(0);
  const place = target ?? { x: w / 2, y: h / 2, scale: 100, turn: 0, flip: false };
  const strokeOf = (p: number[]): Stroke => ({
    ...pen,
    /* 放大過的東西：筆在圖上看起來一樣粗 */
    w: Math.round((pen.w / (place.scale / 100)) * 10) / 10,
    p,
  });
  const clear = () => {
    const c = canvas.current;
    c?.getContext('2d')?.clearRect(0, 0, c.width, c.height);
  };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  const add = (e: { clientX: number; clientY: number }) => {
    const r = canvas.current?.getBoundingClientRect();
    const s = live.current;
    if (!r || !s || s.p.length >= MAX_POINTS * 2) return;
    const q = clientToLocal(e.clientX, e.clientY, r, { width: w, height: h });
    const [x, y] = toLocal(place, q.x, q.y).map(Math.round) as [number, number];
    const n = s.p.length;
    /* 太近的點不記：線才會順、檔案也小 */
    if (n && Math.hypot(x - s.p[n - 2]!, y - s.p[n - 1]!) < 4 / (place.scale / 100)) return;
    s.p.push(x, y);
  };
  const draw = () => {
    raf.current = 0;
    const ctx = canvas.current?.getContext('2d');
    if (!ctx || !live.current) return;
    clear();
    const stroke = strokeOf(live.current.p);
    const at = {
      ...(target ?? { kind: 'draw', strokes: [], solid: true }),
      ...place,
      id: target?.id ?? 'new',
    } as Obj;
    /* 圈起來塗色時，畫到一半先看線 */
    paintLive(
      ctx,
      doc,
      at,
      stroke.b === 'shape' ? { ...stroke, b: 'crayon', c: doc.line, w: doc.pen } : stroke,
      1,
    );
  };
  const end = (e: PointerEvent) => {
    const s = live.current;
    if (s?.id !== e.pointerId) return;
    live.current = null;
    cancelAnimationFrame(raf.current);
    raf.current = 0;
    clear();
    if (e.type === 'pointerup' && s.p.length) onStroke(strokeOf(s.p));
  };
  return (
    <canvas
      ref={canvas}
      width={w}
      height={h}
      data-testid="crayon-draw"
      aria-label="在這裡畫"
      role="img"
      className="absolute inset-0 size-full cursor-crosshair touch-none"
      onPointerDown={(e) => {
        if (e.button || live.current) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        live.current = { id: e.pointerId, p: [] };
        add(e);
        draw();
      }}
      onPointerMove={(e) => {
        if (live.current?.id !== e.pointerId) return;
        const list = e.nativeEvent.getCoalescedEvents?.() ?? [];
        for (const v of list.length ? list : [e]) add(v);
        if (!raf.current) raf.current = requestAnimationFrame(draw);
      }}
      onPointerUp={end}
      onPointerCancel={end}
    />
  );
}
