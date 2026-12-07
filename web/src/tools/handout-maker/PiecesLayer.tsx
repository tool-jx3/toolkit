/**
 * 散開時拖曳碎片（2026-12-07 補充，規格 F76、D50）：疊在散開的預覽上，每一片一個透明的按鈕（裁掉空白後的範圍、跟著傾斜）。
 * - 按下：照預覽的像素找最上面那一片（碎片的範圍會重疊，斜三片尤其如此），拖曳時那一片跟著指標移動；
 *   拖曳一次一步復原；拖曳中散開的範圍固定（按下時的那一張），放開時才加大到放得下。
 * - 鍵盤：Tab 到碎片，方向鍵 1 px（Shift 10 px），每按一次一步復原。
 * 位移存在這一張的 `tear.moved`（只在拖過時有）；散開的 PNG 照這個位置畫，碎片 ZIP 不受影響。
 */
import { type PointerEvent as ReactPointerEvent, useRef } from 'react';
import { clientToLocal } from '@/core/layout';
import { cn } from '@/ui';
import { pieceOffset } from './evidence';
import type { Handout } from './model';
import type { PiecePlace } from './render/compose';
import { activeNow, gesture, movePiece, setView, useView } from './store';
import { S } from './strings';
import type { Piece } from './tear';

/** 指標在不在這一片不透明的像素上（place＝畫面 px；piece＝預覽倍率的像素） */
export function hitsPiece(place: PiecePlace, piece: Piece, x: number, y: number): boolean {
  const a = (-place.rot * Math.PI) / 180;
  const dx = x - place.cx;
  const dy = y - place.cy;
  const lx = dx * Math.cos(a) - dy * Math.sin(a) + place.width / 2;
  const ly = dx * Math.sin(a) + dy * Math.cos(a) + place.height / 2;
  const k = piece.width / place.width;
  const ix = Math.floor(lx * k);
  const iy = Math.floor(ly * k);
  if (ix < 0 || iy < 0 || ix >= piece.width || iy >= piece.height) return false;
  return piece.data[(iy * piece.width + ix) * 4 + 3] > 0;
}

interface Drag {
  pointer: number;
  index: number;
  from: { x: number; y: number };
  start: { dx: number; dy: number };
}

export function PiecesLayer({
  width,
  height,
  places,
  pieces,
}: {
  /** 整張（散開＋桌面）的大小，畫面 px */
  width: number;
  height: number;
  places: readonly PiecePlace[];
  /** 預覽切好的碎片（找最上面那一片用；順序同 places） */
  pieces: readonly Piece[];
}) {
  const root = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const selected = useView((v) => v.piece);

  const toLocal = (e: ReactPointerEvent) => {
    const r = root.current?.getBoundingClientRect();
    if (!r) return { x: 0, y: 0 };
    return clientToLocal(e.clientX, e.clientY, r, { width, height });
  };

  /** 按下的地方最上面的那一片（照像素）；都不在像素上時用按到的那個按鈕 */
  const pick = (x: number, y: number, fallback: number): number => {
    for (let i = places.length - 1; i >= 0; i--) {
      const piece = pieces[i];
      if (piece && hitsPiece(places[i], piece, x, y)) return places[i].index;
    }
    return fallback;
  };

  const begin = (e: ReactPointerEvent<HTMLButtonElement>, fallback: number) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    /* preventDefault 讓按鈕拿不到焦點：自己聚焦，按下之後方向鍵就能移動 */
    e.currentTarget.focus({ preventScroll: true });
    const p = toLocal(e);
    const index = pick(p.x, p.y, fallback);
    const h: Handout = activeNow();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drag.current = { pointer: e.pointerId, index, from: p, start: pieceOffset(h.tear, index) };
    gesture.begin();
    setView({ piece: index, pieceFrame: h });
  };
  const move = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    const p = toLocal(e);
    movePiece(d.index, d.start.dx + p.x - d.from.x, d.start.dy + p.y - d.from.y);
  };
  const end = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    drag.current = null;
    setView({ pieceFrame: null });
    gesture.commit();
  };

  const nudge = (index: number, key: string, big: boolean): boolean => {
    const step = big ? 10 : 1;
    const d =
      key === 'ArrowLeft'
        ? [-step, 0]
        : key === 'ArrowRight'
          ? [step, 0]
          : key === 'ArrowUp'
            ? [0, -step]
            : key === 'ArrowDown'
              ? [0, step]
              : null;
    if (!d) return false;
    const cur = pieceOffset(activeNow().tear, index);
    movePiece(index, cur.dx + d[0], cur.dy + d[1]);
    return true;
  };

  return (
    // biome-ignore lint/a11y/useSemanticElements: 疊在預覽上的一組可拖曳的碎片，不是表單分組
    <div
      ref={root}
      role="group"
      aria-label={S.pieceLayer}
      className="pointer-events-none absolute inset-0 select-none"
      data-testid="pieces-layer"
    >
      {places.map((pl, i) => (
        <button
          key={pl.index}
          type="button"
          aria-label={S.pieceLabel(pl.index + 1)}
          aria-pressed={selected === pl.index}
          data-piece={pl.index}
          data-place={`${Math.round(pl.cx)},${Math.round(pl.cy)}`}
          className={cn(
            'pointer-events-auto absolute cursor-move touch-none bg-transparent',
            selected === pl.index
              ? '[outline:calc(2px/var(--stage-scale,1))_dashed_var(--accent)]'
              : 'outline-none',
          )}
          style={{
            left: pl.cx - pl.width / 2,
            top: pl.cy - pl.height / 2,
            width: pl.width,
            height: pl.height,
            transform: pl.rot ? `rotate(${pl.rot}deg)` : undefined,
            zIndex: i,
          }}
          onPointerDown={(e) => begin(e, pl.index)}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
          onFocus={() => setView({ piece: pl.index })}
          onKeyDown={(e) => {
            if (e.ctrlKey || e.metaKey || e.altKey) return;
            if (nudge(pl.index, e.key, e.shiftKey)) e.preventDefault();
          }}
        />
      ))}
    </div>
  );
}
