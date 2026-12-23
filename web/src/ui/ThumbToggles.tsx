/**
 * 可以複選的縮圖格（2026-12-23，魔女結界挑剪紙、花紋紙、塗鴉）：每格一張即時畫的小圖加名字，點一下切換（aria-pressed）。
 * 單選用 `ThumbChoice`；只有文字的複選用 `Chips`。`draw` 用 useCallback 記住，換了才重畫。
 */
import { Check } from 'lucide-react';
import { memo, useCallback } from 'react';
import { cn, LIFT_ON_HOVER } from './cn';
import { LoopThumb } from './ThumbChoice';

type Draw<V> = (ctx: CanvasRenderingContext2D, value: V) => void;

export function ThumbToggles<V extends string>({
  options,
  values,
  onToggle,
  draw,
  size = 96,
  minItemWidth = 72,
  dim = true,
  ...rest
}: {
  options: readonly { value: V; label: string }[];
  values: readonly V[];
  onToggle: (value: V) => void;
  draw: Draw<V>;
  /** 縮圖畫布的邊長（像素） */
  size?: number;
  /** 每格最小寬度（px） */
  minItemWidth?: number;
  /** 沒選的畫淡一點（點一下就選好的清單關掉） */
  dim?: boolean;
  'aria-label': string;
}) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: 一組相關的按鈕，不是表單分組
    <div
      role="group"
      aria-label={rest['aria-label']}
      className="grid gap-2"
      style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${minItemWidth}px, 1fr))` }}
    >
      {options.map((o) => {
        const on = values.includes(o.value);
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => onToggle(o.value)}
            className={cn(
              'focus-visible:focus-ring relative flex min-w-0 flex-col overflow-hidden rounded-md border bg-surface-2 text-left hover:border-accent',
              LIFT_ON_HOVER,
              on ? 'border-accent ring-1 ring-accent' : 'border-border',
            )}
          >
            <span className={cn('block aspect-square w-full', !on && dim && 'opacity-60')}>
              <Thumb value={o.value} draw={draw as Draw<string>} size={size} />
            </span>
            {on ? (
              <span className="absolute top-1 right-1 rounded-full bg-accent p-0.5 text-accent-contrast">
                <Check className="size-3" aria-hidden="true" />
              </span>
            ) : null}
            <span className="truncate px-1.5 py-1 text-xs">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
const Thumb = memo(function Thumb({
  value,
  draw,
  size,
}: {
  value: string;
  draw: Draw<string>;
  size: number;
}) {
  const paint = useCallback((ctx: CanvasRenderingContext2D) => draw(ctx, value), [draw, value]);
  return <LoopThumb width={size} height={size} draw={paint} playing={false} />;
});
