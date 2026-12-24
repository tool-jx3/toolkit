/** 疊在場景上點、拖的那一層：指到的格子從算圖時記下的「這個像素是哪一格」找，鍵盤用方向鍵走格子 */
import { type KeyboardEvent, type PointerEvent, useRef, useState } from 'react';
import type { Rendered } from './render';

export interface Spot {
  x: number;
  y: number;
}
export function IsoPainter({
  r,
  w,
  h,
  label,
  heightAt,
  footprint,
  describe,
  onStart,
  onPaint,
  onEnd,
  onTurn,
}: {
  r: Rendered;
  w: number;
  h: number;
  label: string;
  /** 這一格的地面多高（格） */
  heightAt: (x: number, y: number) => number;
  /** 指到這一格時要框起來的範圍（左上角與大小） */
  footprint: (at: Spot, from: Spot | null) => { x: number; y: number; w: number; h: number };
  describe: (at: Spot) => string;
  onStart: (at: Spot, erase: boolean) => void;
  onPaint: (at: Spot, erase: boolean) => void;
  onEnd: (at: Spot) => void;
  onTurn: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  /* 一筆畫到一半，格子會變高變低；這一筆都照開始時的樣子找格子 */
  const stroke = useRef<{ r: Rendered; at: Spot; seen: Set<number>; erase: boolean } | null>(null);
  const [cur, setCur] = useState<Spot | null>(null);
  const [from, setFrom] = useState<Spot | null>(null);
  const [keys, setKeys] = useState(false);
  const find = (e: PointerEvent): Spot | null => {
    const b = root.current!.getBoundingClientRect();
    const p = stroke.current?.r ?? r;
    const px = Math.floor(((e.clientX - b.left) / b.width) * p.width);
    const py = Math.floor(((e.clientY - b.top) / b.height) * p.height);
    if (px < 0 || py < 0 || px >= p.width || py >= p.height) return null;
    const i = p.pick[py * p.width + px]!;
    if (i >= 0) return { x: i % w, y: Math.floor(i / w) };
    /* 空的地方：當成高度 0 的平面 */
    const s = (py + 0.5 - p.top) / 8;
    const d = (px + 0.5 - p.left) / 16;
    const x = Math.floor((s + d) / 2);
    const y = Math.floor((s - d) / 2);
    return x >= 0 && y >= 0 && x < w && y < h ? { x, y } : null;
  };
  const go = (at: Spot) => {
    const s = stroke.current;
    if (!s) return;
    s.at = at;
    const k = at.y * w + at.x;
    if (s.seen.has(k)) return;
    s.seen.add(k);
    onPaint(at, s.erase);
  };
  const end = () => {
    const s = stroke.current;
    if (!s) return;
    stroke.current = null;
    setFrom(null);
    onEnd(s.at);
  };
  const press = (e: KeyboardEvent) => {
    const c = cur ?? { x: Math.floor(w / 2), y: Math.floor(h / 2) };
    const move = (
      { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as const
    )[e.key as 'ArrowLeft'];
    if (move) {
      e.preventDefault();
      setKeys(true);
      setCur({
        x: Math.min(w - 1, Math.max(0, c.x + move[0])),
        y: Math.min(h - 1, Math.max(0, c.y + move[1])),
      });
    } else if (e.key === ' ' || e.key === 'Enter' || e.key === 'Delete') {
      e.preventDefault();
      setKeys(true);
      setCur(c);
      const erase = e.key === 'Delete';
      onStart(c, erase);
      onPaint(c, erase);
      onEnd(c);
    } else if ((e.key === 'r' || e.key === 'R') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      onTurn();
    }
  };
  const box = cur ? footprint(cur, from) : null;
  const corner = (x: number, y: number, z: number) =>
    `${r.left + (x - y) * 16},${r.top + (x + y) * 8 - z * 20}`;
  const z = box
    ? Math.max(
        ...Array.from({ length: box.w * box.h }, (_, i) =>
          heightAt(box.x + (i % box.w), box.y + Math.floor(i / box.w)),
        ),
      )
    : 0;
  const points = box
    ? [
        corner(box.x, box.y, z),
        corner(box.x + box.w, box.y, z),
        corner(box.x + box.w, box.y + box.h, z),
        corner(box.x, box.y + box.h, z),
      ].join(' ')
    : '';
  return (
    <div
      ref={root}
      role="application"
      aria-label={label}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: 整張圖是一個可以用鍵盤畫的區域
      tabIndex={0}
      data-testid="iso-paint"
      className="absolute inset-0 cursor-crosshair touch-none focus-visible:outline-2 focus-visible:outline-focus"
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        if (e.button !== 0 && e.button !== 2) return;
        const at = find(e);
        if (!at) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        setKeys(false);
        setCur(at);
        setFrom(at);
        stroke.current = { r, at, seen: new Set(), erase: e.button === 2 };
        onStart(at, e.button === 2);
        go(at);
      }}
      onPointerMove={(e) => {
        const at = find(e);
        if (!keys || stroke.current) setCur(at);
        if (at && stroke.current) go(at);
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onPointerLeave={() => {
        if (!stroke.current && !keys) setCur(null);
      }}
      onKeyDown={press}
      onFocus={(e) => {
        if (e.currentTarget.matches(':focus-visible'))
          setCur((c) => c ?? { x: Math.floor(w / 2), y: Math.floor(h / 2) });
      }}
      onBlur={() => {
        setKeys(false);
        setCur(null);
      }}
    >
      {box ? (
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full"
          viewBox={`0 0 ${r.width} ${r.height}`}
          preserveAspectRatio="none"
        >
          <polygon
            points={points}
            fill="rgba(255,255,255,.22)"
            stroke="#1b1720"
            strokeWidth={2.4}
          />
          <polygon points={points} fill="none" stroke="#fff6c8" strokeWidth={1.1} />
        </svg>
      ) : null}
      <span className="sr-only" role="status">
        {keys && cur ? describe(cur) : ''}
      </span>
    </div>
  );
}
