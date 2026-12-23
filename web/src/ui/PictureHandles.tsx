/**
 * 疊在 PictureStage 上、可以拖曳的把手（2026-12-23，手電筒線索、藏寶圖共用）：每個東西一顆透明的按鈕，
 * 拖曳或用方向鍵（Shift＝大步）移動，拖曳放開才記一步復原。座標是圖的原始尺寸，指的是中心點。
 */
import { type PointerEvent, useRef } from 'react';

export interface PictureHandle {
  id: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export function PictureHandles({
  width,
  height,
  items,
  selectedId,
  onSelect,
  onMove,
  gesture,
  label,
}: {
  width: number;
  height: number;
  items: readonly PictureHandle[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** 座標已經夾在圖裡 */
  onMove: (id: string, x: number, y: number) => void;
  gesture: { begin: () => void; commit: () => void };
  label: string;
}) {
  const root = useRef<HTMLFieldSetElement>(null);
  const drag = useRef<{ id: string; dx: number; dy: number } | null>(null);
  const at = (e: PointerEvent): [number, number] => {
    const b = root.current?.getBoundingClientRect();
    if (!b?.width || !b.height) return [0, 0];
    return [((e.clientX - b.left) / b.width) * width, ((e.clientY - b.top) / b.height) * height];
  };
  const move = (id: string, x: number, y: number) =>
    onMove(
      id,
      Math.round(Math.min(width, Math.max(0, x))),
      Math.round(Math.min(height, Math.max(0, y))),
    );
  const end = () => {
    if (drag.current) gesture.commit();
    drag.current = null;
  };
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
  return (
    <fieldset ref={root} aria-label={label} className="absolute inset-0 m-0 border-0 p-0">
      {items.map((i) => (
        <button
          key={i.id}
          type="button"
          aria-label={i.label}
          aria-pressed={i.id === selectedId}
          className="absolute -translate-x-1/2 -translate-y-1/2 cursor-move touch-none rounded-md border-2 border-dashed border-transparent bg-transparent p-0 hover:border-accent/70 focus-visible:outline-2 focus-visible:outline-focus aria-pressed:border-accent"
          style={{
            left: pct(i.x, width),
            top: pct(i.y, height),
            width: pct(i.w, width),
            height: pct(i.h, height),
            minWidth: 24,
            minHeight: 24,
          }}
          onClick={() => onSelect(i.id)}
          onPointerDown={(e) => {
            if (e.button) return;
            onSelect(i.id);
            const [x, y] = at(e);
            drag.current = { id: i.id, dx: i.x - x, dy: i.y - y };
            e.currentTarget.setPointerCapture(e.pointerId);
            gesture.begin();
          }}
          onPointerMove={(e) => {
            const g = drag.current;
            if (g?.id !== i.id) return;
            const [x, y] = at(e);
            move(i.id, x + g.dx, y + g.dy);
          }}
          onPointerUp={end}
          onPointerCancel={end}
          onKeyDown={(e) => {
            const by = e.shiftKey ? 20 : 4;
            const d = (
              {
                ArrowLeft: [-by, 0],
                ArrowRight: [by, 0],
                ArrowUp: [0, -by],
                ArrowDown: [0, by],
              } as Record<string, [number, number]>
            )[e.key];
            if (!d) return;
            e.preventDefault();
            move(i.id, i.x + d[0], i.y + d[1]);
          }}
        />
      ))}
    </fieldset>
  );
}
