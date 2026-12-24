/** 疊在預覽上：直接拖曳橫幅的圖，也可以用方向鍵（Shift＝大步） */
import { useRef } from 'react';
import type { Box, Place } from './logic';

export function PanLayer({
  width,
  height,
  box,
  per,
  place,
  gesture,
  onMove,
}: {
  /** 預覽圖的大小 */
  width: number;
  height: number;
  /** 橫幅在預覽圖上的範圍 */
  box: Box;
  /** 預覽圖的 1 px 是橫幅的幾 px */
  per: number;
  place: Place;
  gesture: { begin: () => void; commit: () => void };
  onMove: (x: number, y: number) => void;
}) {
  const drag = useRef<{ px: number; py: number; x: number; y: number; k: number } | null>(null);
  const end = () => {
    if (drag.current) gesture.commit();
    drag.current = null;
  };
  return (
    <button
      type="button"
      aria-label="拖曳移動圖片"
      className="absolute cursor-move touch-none border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-focus"
      style={{
        left: `${(box.x / width) * 100}%`,
        top: `${(box.y / height) * 100}%`,
        width: `${(box.w / width) * 100}%`,
        height: `${(box.h / height) * 100}%`,
      }}
      onPointerDown={(e) => {
        const w = e.currentTarget.getBoundingClientRect().width;
        if (e.button || !w) return;
        drag.current = {
          px: e.clientX,
          py: e.clientY,
          x: place.x,
          y: place.y,
          k: (box.w / w) * per,
        };
        e.currentTarget.setPointerCapture(e.pointerId);
        gesture.begin();
      }}
      onPointerMove={(e) => {
        const g = drag.current;
        if (g) onMove(g.x + (e.clientX - g.px) * g.k, g.y + (e.clientY - g.py) * g.k);
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onKeyDown={(e) => {
        const by = e.shiftKey ? 50 : 10;
        const step = (
          {
            ArrowLeft: [-by, 0],
            ArrowRight: [by, 0],
            ArrowUp: [0, -by],
            ArrowDown: [0, by],
          } as Record<string, [number, number]>
        )[e.key];
        if (!step) return;
        e.preventDefault();
        onMove(place.x + step[0], place.y + step[1]);
      }}
    />
  );
}
