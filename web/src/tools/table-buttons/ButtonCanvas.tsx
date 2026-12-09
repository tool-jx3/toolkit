/**
 * 一張按鈕圖的 canvas（設定變了、字型載好、底圖讀好時重畫）。
 */
import { useLayoutEffect, useRef } from 'react';
import { cn } from '@/ui';
import { envFor, useFontTick } from './images';
import type { RollTable } from './model';
import { buttonPixelSize, drawButton, type RenderInfo } from './render';

export interface ButtonCanvasProps {
  table: RollTable;
  /** 每格 px */
  cellPx: number;
  bitmaps: ReadonlyMap<string, ImageBitmap>;
  className?: string;
  onInfo?: (info: RenderInfo) => void;
  'aria-label'?: string;
  'data-testid'?: string;
}

export function ButtonCanvas({
  table,
  cellPx,
  bitmaps,
  className,
  onInfo,
  ...rest
}: ButtonCanvasProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const tick = useFontTick((s) => s.tick);
  const { width, height } = buttonPixelSize(table.style, cellPx);
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick＝字型載好了要重畫
  useLayoutEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const info = drawButton(ctx, table, cellPx, envFor(table, bitmaps));
    onInfo?.(info);
  }, [table, cellPx, bitmaps, tick, width, height, onInfo]);
  return (
    <canvas
      ref={ref}
      width={Math.max(1, width)}
      height={Math.max(1, height)}
      role={rest['aria-label'] ? 'img' : undefined}
      className={cn('block max-w-full', className)}
      {...rest}
    />
  );
}
