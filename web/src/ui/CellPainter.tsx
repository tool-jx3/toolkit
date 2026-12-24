/**
 * 疊在一格一格的圖上直接畫（2026-12-24，範例長地圖、等距像素場景以外的方格圖共用）：滑鼠、觸控拖曳一筆，
 * 鍵盤用方向鍵移動、空白鍵或 Enter 畫。放在有 `relative` 的外框裡，蓋滿整張圖。
 */
import { type KeyboardEvent, type PointerEvent, useRef, useState } from 'react';

export function CellPainter({
  width,
  height,
  label,
  onStart,
  onPaint,
  onEnd,
  describe,
  testId,
}: {
  width: number;
  height: number;
  label: string;
  /** 一筆開始（拿著右鍵時 erase 是 true） */
  onStart?: (index: number, erase: boolean) => void;
  /** 經過的格子（同一筆裡不重複；中間跳過的會補上） */
  onPaint: (indexes: readonly number[], erase: boolean) => void;
  onEnd?: () => void;
  /** 給螢幕報讀器：現在這一格是什麼 */
  describe?: (index: number) => string;
  testId?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const stroke = useRef<{ x: number; y: number; erase: boolean; seen: Set<number> } | null>(null);
  const [cur, setCur] = useState<{ x: number; y: number } | null>(null);
  const [keys, setKeys] = useState(false);
  const at = (e: PointerEvent) => {
    const b = root.current!.getBoundingClientRect();
    return {
      x: Math.min(width - 1, Math.max(0, Math.floor(((e.clientX - b.left) / b.width) * width))),
      y: Math.min(height - 1, Math.max(0, Math.floor(((e.clientY - b.top) / b.height) * height))),
    };
  };
  const go = (x: number, y: number) => {
    const s = stroke.current;
    if (!s) return;
    const n = Math.max(Math.abs(x - s.x), Math.abs(y - s.y), 1);
    const cells: number[] = [];
    for (let i = 0; i <= n; i++) {
      const c =
        Math.round(s.x + ((x - s.x) * i) / n) + Math.round(s.y + ((y - s.y) * i) / n) * width;
      if (!s.seen.has(c)) {
        s.seen.add(c);
        cells.push(c);
      }
    }
    s.x = x;
    s.y = y;
    if (cells.length) onPaint(cells, s.erase);
  };
  const end = () => {
    if (!stroke.current) return;
    stroke.current = null;
    onEnd?.();
  };
  const press = (e: KeyboardEvent) => {
    const c = cur ?? { x: 0, y: 0 };
    const move = (
      { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as const
    )[e.key as 'ArrowLeft'];
    if (move) {
      e.preventDefault();
      setKeys(true);
      setCur({
        x: Math.min(width - 1, Math.max(0, c.x + move[0])),
        y: Math.min(height - 1, Math.max(0, c.y + move[1])),
      });
    } else if (e.key === ' ' || e.key === 'Enter' || e.key === 'Delete') {
      e.preventDefault();
      const i = c.x + c.y * width;
      const erase = e.key === 'Delete';
      onStart?.(i, erase);
      onPaint([i], erase);
      onEnd?.();
    }
  };
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
  return (
    <div
      ref={root}
      role="application"
      aria-label={label}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: 整張圖是一個可以用鍵盤畫的區域
      tabIndex={0}
      data-testid={testId}
      className="absolute inset-0 cursor-crosshair touch-none focus-visible:outline-2 focus-visible:outline-focus"
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        if (e.button !== 0 && e.button !== 2) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        const p = at(e);
        setKeys(false);
        stroke.current = { ...p, erase: e.button === 2, seen: new Set() };
        onStart?.(p.x + p.y * width, e.button === 2);
        go(p.x, p.y);
      }}
      onPointerMove={(e) => {
        const p = at(e);
        if (!keys || stroke.current) setCur(p);
        if (stroke.current) go(p.x, p.y);
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onPointerLeave={() => {
        if (!stroke.current && !keys) setCur(null);
      }}
      onKeyDown={press}
      onFocus={() => setCur((c) => c ?? { x: 0, y: 0 })}
      onBlur={() => {
        setKeys(false);
        setCur(null);
      }}
    >
      {cur ? (
        <span
          aria-hidden
          className="pointer-events-none absolute border-2 border-white shadow-[0_0_0_1px_#000]"
          style={{
            left: pct(cur.x, width),
            top: pct(cur.y, height),
            width: pct(1, width),
            height: pct(1, height),
          }}
        />
      ) : null}
      <span className="sr-only" role="status">
        {keys && cur && describe ? describe(cur.x + cur.y * width) : ''}
      </span>
    </div>
  );
}
