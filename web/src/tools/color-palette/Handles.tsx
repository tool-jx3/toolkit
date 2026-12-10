/**
 * 畫布上的分段交界把手（F18）：放在 Stage 裡、疊在 canvas 上，以畫布座標定位，所以會跟著預覽倍率移動、
 * 始終對準交界；大小則固定在螢幕上（寬＝max(粗細＋12, 20)、高 10 螢幕 px，和舊版相同，預覽縮小時也抓得到）。上下拖動只改變交界上下那兩段的比例（兩段比例和不變、每段至少 0.05、四捨五入到小數 3 位）；
 * 拖動距離依目前的預覽倍率換算回畫布 px。聚焦時 ↑／↓ 移動 1 px（Shift 10 px）。
 */
import { type KeyboardEvent, type PointerEvent, useRef } from 'react';
import { useStageScale } from '@/ui';
import {
  type Bar,
  type BarLayout,
  HANDLE_HEIGHT,
  handleWidth,
  moveBoundary,
  pxToRatio,
} from './logic';
import { S } from './strings';

export interface BoundaryChange {
  barId: string;
  /** 交界上下兩段在 bar.segments 裡的索引（沒有標「無」的段時是 [k, k＋1]） */
  pair: [number, number];
  ratios: [number, number];
  /** 方向鍵：那一下按鍵的時間（鍵盤事件的 timeStamp；連按要不要併成一步看它，2026-12-09） */
  at?: number;
}

export interface HandlesProps {
  bars: readonly Bar[];
  layouts: readonly BarLayout[];
  thickness: number;
  onChange: (change: BoundaryChange) => void;
  /** 拖曳開始／結束（整次拖曳記成一步復原） */
  onDragStart?: () => void;
  onDragEnd?: () => void;
}

interface DragState {
  pointerId: number;
  barId: string;
  pair: [number, number];
  startY: number;
  a0: number;
  b0: number;
  total: number;
  length: number;
}

export function Handles({
  bars,
  layouts,
  thickness,
  onChange,
  onDragStart,
  onDragEnd,
}: HandlesProps) {
  const scale = useStageScale();
  const drag = useRef<DragState | null>(null);
  /* 把手的大小以螢幕 px 計：換算回畫布座標（Stage 會再乘上預覽倍率） */
  const z = scale || 1;
  const w = handleWidth(thickness) / z;
  const h = HANDLE_HEIGHT / z;

  const down = (e: PointerEvent<HTMLDivElement>, bar: Bar, layout: BarLayout, k: number) => {
    if (e.button !== 0 || drag.current) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const pair = layout.pairs[k];
    drag.current = {
      pointerId: e.pointerId,
      barId: bar.id,
      pair,
      startY: e.clientY,
      a0: bar.segments[pair[0]].ratio,
      b0: bar.segments[pair[1]].ratio,
      total: layout.total,
      length: layout.length,
    };
    onDragStart?.();
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const dy = (e.clientY - d.startY) / (scale || 1);
    const ratios = moveBoundary(d.a0, d.b0, pxToRatio(dy, d.total, d.length));
    if (ratios) onChange({ barId: d.barId, pair: d.pair, ratios });
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    drag.current = null;
    onDragEnd?.();
  };
  const key = (e: KeyboardEvent<HTMLDivElement>, bar: Bar, layout: BarLayout, k: number) => {
    const dir = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
    if (!dir || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const px = dir * (e.shiftKey ? 10 : 1);
    const pair = layout.pairs[k];
    const ratios = moveBoundary(
      bar.segments[pair[0]].ratio,
      bar.segments[pair[1]].ratio,
      pxToRatio(px, layout.total, layout.length),
    );
    if (ratios) onChange({ barId: bar.id, pair, ratios, at: e.timeStamp });
  };

  return (
    <>
      {layouts.map((layout, i) => {
        const bar = bars[i];
        if (!bar || layout.total <= 0) return null;
        return layout.boundaries.map((y, k) => {
          const [ia, ib] = layout.pairs[k];
          const a = bar.segments[ia].ratio;
          const b = bar.segments[ib].ratio;
          const pos = layout.length > 0 ? ((y - layout.top) / layout.length) * 100 : 0;
          return (
            <div
              key={`${bar.id}:${bar.segments[ia].id}`}
              role="slider"
              tabIndex={0}
              aria-label={S.handleLabel(i + 1, k + 1)}
              aria-orientation="vertical"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(pos * 10) / 10}
              aria-valuetext={S.handleValue(a, b)}
              data-handle={`${i}-${k}`}
              onPointerDown={(e) => down(e, bar, layout, k)}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
              onLostPointerCapture={up}
              onKeyDown={(e) => key(e, bar, layout, k)}
              className="absolute cursor-ns-resize touch-none rounded-sm shadow-1 outline-none hover:brightness-90 focus-visible:ring-2 focus-visible:ring-focus"
              style={{
                left: layout.x + layout.width / 2 - w / 2,
                top: y - h / 2,
                width: w,
                height: h,
                /* 疊在使用者選的顏色上：固定白底深框，不跟著深淺色主題變 */
                background: '#ffffff',
                border: `${1 / z}px solid rgb(0 0 0 / 0.7)`,
              }}
            />
          );
        });
      })}
    </>
  );
}
