/**
 * 手繪的格子（規格 F31）：按下的那一格決定是塗還是擦，拖曳照同樣的動作（拖得快時中間補滿）；按下到放開算一步復原。
 * 鍵盤：方向鍵移動、空白鍵塗或擦掉。推不出來的格子、改了就好的格子疊上顏色。
 */
import { type PointerEvent, useCallback, useEffect, useRef, useState } from 'react';
import { paintBits } from './picture';
import { docNow, edit, gesture, useDoc } from './store';
import { S } from './strings';

export interface PictureMarks {
  unsure: readonly number[];
  edits: readonly number[];
}

/** 兩格之間經過的格子 */
function between(a: number, b: number, cols: number): number[] {
  const [r0, c0, r1, c1] = [Math.floor(a / cols), a % cols, Math.floor(b / cols), b % cols];
  const n = Math.max(Math.abs(r1 - r0), Math.abs(c1 - c0), 1);
  return Array.from(
    { length: n + 1 },
    (_, i) => Math.round(r0 + ((r1 - r0) * i) / n) * cols + Math.round(c0 + ((c1 - c0) * i) / n),
  );
}

export function PictureEditor({ marks, testId }: { marks: PictureMarks; testId: string }) {
  const { cols, rows, bits } = useDoc((s) => s.data.nonogram);
  const ref = useRef<HTMLCanvasElement>(null);
  const brush = useRef<{ value: 0 | 1; last: number; id: number } | null>(null);
  const [cursor, setCursor] = useState<number | null>(null);
  const [width, setWidth] = useState(0);

  /* 寬度照容器；高度不超過畫面的六成 */
  useEffect(() => {
    const el = ref.current?.parentElement?.parentElement;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  const tall = typeof window === 'undefined' ? 600 : window.innerHeight * 0.62;
  const cell = Math.max(4, Math.min(34, width / cols, tall / rows));

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !width) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(cols * cell * dpr);
    canvas.height = Math.round(rows * cell * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cols * cell, rows * cell);
    const box = (k: number, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect((k % cols) * cell, Math.floor(k / cols) * cell, cell, cell);
    };
    for (let k = 0; k < bits.length; k++) if (bits[k] === '1') box(k, '#24252c');
    for (const k of marks.unsure) box(k, 'rgba(232, 150, 20, 0.5)');
    ctx.lineWidth = 2;
    for (const k of marks.edits) {
      ctx.strokeStyle = '#1d8a55';
      ctx.strokeRect((k % cols) * cell + 1, Math.floor(k / cols) * cell + 1, cell - 2, cell - 2);
    }
    const lines = (every: number, color: string, w: number) => {
      ctx.beginPath();
      for (let i = 0; i <= cols; i += every) {
        ctx.moveTo(i * cell, 0);
        ctx.lineTo(i * cell, rows * cell);
      }
      for (let i = 0; i <= rows; i += every) {
        ctx.moveTo(0, i * cell);
        ctx.lineTo(cols * cell, i * cell);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.stroke();
    };
    lines(1, 'rgba(120, 124, 140, 0.45)', 0.5);
    lines(5, 'rgba(80, 84, 100, 0.8)', 1);
    if (cursor !== null) {
      ctx.strokeStyle = '#7c4dff';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(
        (cursor % cols) * cell + 1,
        Math.floor(cursor / cols) * cell + 1,
        cell - 2,
        cell - 2,
      );
    }
  }, [bits, cols, rows, cell, width, marks, cursor]);

  const cellAt = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      const r = e.currentTarget.getBoundingClientRect();
      const c = Math.floor(((e.clientX - r.left) / r.width) * cols);
      const y = Math.floor(((e.clientY - r.top) / r.height) * rows);
      return c < 0 || y < 0 || c >= cols || y >= rows ? -1 : y * cols + c;
    },
    [cols, rows],
  );
  const put = (cells: readonly number[], value: 0 | 1) =>
    edit((d) => {
      d.nonogram.bits = paintBits(d.nonogram.bits, cells, value);
    });
  const end = (e: PointerEvent<HTMLDivElement>) => {
    if (brush.current?.id !== e.pointerId) return;
    brush.current = null;
    gesture.commit();
  };

  return (
    <div className="flex min-w-0 flex-col gap-1">
      <div className="flex justify-center">
        <div
          role="application"
          aria-label={S.nonogram.paintLabel(cols, rows)}
          // biome-ignore lint/a11y/noNoninteractiveTabindex: 畫圖的格子可以用鍵盤操作（方向鍵、空白鍵）
          tabIndex={0}
          data-testid={testId}
          className="block focus-visible:focus-ring touch-none rounded-sm border border-border-strong"
          style={{ width: cols * cell, height: rows * cell }}
          onPointerDown={(e) => {
            if (e.button !== 0 || brush.current) return;
            const k = cellAt(e);
            if (k < 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            const value = docNow().nonogram.bits[k] === '1' ? 0 : 1;
            brush.current = { value, last: k, id: e.pointerId };
            gesture.begin();
            setCursor(null);
            put([k], value);
          }}
          onPointerMove={(e) => {
            const b = brush.current;
            if (!b || b.id !== e.pointerId) return;
            const k = cellAt(e);
            if (k < 0 || k === b.last) return;
            put(between(b.last, k, cols), b.value);
            b.last = k;
          }}
          onPointerUp={end}
          onPointerCancel={end}
          onBlur={() => setCursor(null)}
          onKeyDown={(e) => {
            if (e.ctrlKey || e.metaKey || e.altKey) return;
            const at = cursor ?? 0;
            const [r, c] = [Math.floor(at / cols), at % cols];
            const next = {
              ArrowLeft: r * cols + Math.max(0, c - 1),
              ArrowRight: r * cols + Math.min(cols - 1, c + 1),
              ArrowUp: Math.max(0, r - 1) * cols + c,
              ArrowDown: Math.min(rows - 1, r + 1) * cols + c,
            }[e.key];
            if (next !== undefined) setCursor(cursor === null ? 0 : next);
            else if (e.key === ' ' || e.key === 'Enter') {
              put([at], bits[at] === '1' ? 0 : 1);
              setCursor(at);
            } else return;
            e.preventDefault();
          }}
        >
          <canvas ref={ref} aria-hidden className="block size-full" />
        </div>
      </div>
      <p className="sr-only" role="status">
        {cursor === null
          ? ''
          : S.nonogram.paintAt(
              Math.floor(cursor / cols) + 1,
              (cursor % cols) + 1,
              bits[cursor] === '1',
            )}
      </p>
    </div>
  );
}
