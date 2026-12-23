/**
 * 可以複選的縮圖格（2026-12-23，魔女結界挑剪紙、花紋紙、塗鴉）：每格一張即時畫的小圖加名字，點一下切換（aria-pressed）。
 * 單選用 `ThumbChoice`、`EffectGrid`；只有文字的複選用 `Chips`。`draw` 用 useCallback 記住，換了才重畫。
 *
 * 圖片動態產生器加的（選填，不給時行為不變）：選項的 `group` 分組顯示；`animate` 讓縮圖動起來
 * （'hover'＝滑鼠停留或鍵盤聚焦的那一格、'always'＝全部），`draw` 的第三個參數是循環的進度 0～1。
 */
import { Check } from 'lucide-react';
import { memo, useCallback, useState } from 'react';
import { cn, LIFT_ON_HOVER } from './cn';
import { LoopThumb } from './ThumbChoice';

type Draw<V> = (ctx: CanvasRenderingContext2D, value: V, t: number) => void;
export interface ThumbToggleOption<V extends string> {
  value: V;
  label: string;
  /** 分組標題（相同的放在一起，順序照第一次出現） */
  group?: string;
}

export function ThumbToggles<V extends string>({
  options,
  values,
  onToggle,
  draw,
  size = 96,
  minItemWidth = 72,
  dim = true,
  animate = 'none',
  period = 2,
  fps = 15,
  stillTime = 0.25,
  ...rest
}: {
  options: readonly ThumbToggleOption<V>[];
  values: readonly V[];
  onToggle: (value: V) => void;
  draw: Draw<V>;
  /** 縮圖畫布的邊長（像素） */
  size?: number;
  /** 每格最小寬度（px） */
  minItemWidth?: number;
  /** 沒選的畫淡一點（點一下就選好的清單關掉） */
  dim?: boolean;
  animate?: 'none' | 'hover' | 'always';
  /** 動起來時一輪幾秒、一秒畫幾格 */
  period?: number;
  fps?: number;
  /** 不動時畫哪一刻 */
  stillTime?: number;
  'aria-label': string;
}) {
  const [hot, setHot] = useState<V | null>(null);
  const groups: { name: string | null; items: ThumbToggleOption<V>[] }[] = [];
  for (const o of options) {
    const name = o.group ?? null;
    const g = groups.find((v) => v.name === name);
    if (g) g.items.push(o);
    else groups.push({ name, items: [o] });
  }
  const leave = (v: V) => setHot((h) => (h === v ? null : h));
  const grid = (items: readonly ThumbToggleOption<V>[]) =>
    items.map((o) => {
      const on = values.includes(o.value);
      return (
        <button
          key={o.value}
          type="button"
          aria-pressed={on}
          onClick={() => onToggle(o.value)}
          onPointerEnter={() => setHot(o.value)}
          onPointerLeave={() => leave(o.value)}
          onFocus={() => setHot(o.value)}
          onBlur={() => leave(o.value)}
          className={cn(
            'focus-visible:focus-ring relative flex min-w-0 flex-col overflow-hidden rounded-md border bg-surface-2 text-left hover:border-accent',
            LIFT_ON_HOVER,
            on ? 'border-accent ring-1 ring-accent' : 'border-border',
          )}
        >
          <span className={cn('block aspect-square w-full', !on && dim && 'opacity-60')}>
            <Thumb
              value={o.value}
              draw={draw as Draw<string>}
              size={size}
              playing={animate === 'always' || (animate === 'hover' && hot === o.value)}
              frames={Math.max(1, Math.round(period * fps))}
              fps={fps}
              stillTime={stillTime}
            />
          </span>
          {on ? (
            <span className="absolute top-1 right-1 rounded-full bg-accent p-0.5 text-accent-contrast">
              <Check className="size-3" aria-hidden="true" />
            </span>
          ) : null}
          <span className="truncate px-1.5 py-1 text-xs">{o.label}</span>
        </button>
      );
    });
  const columns = { gridTemplateColumns: `repeat(auto-fill, minmax(${minItemWidth}px, 1fr))` };
  if (groups.length === 1 && groups[0]?.name === null)
    return (
      // biome-ignore lint/a11y/useSemanticElements: 一組相關的按鈕，不是表單分組
      <div role="group" aria-label={rest['aria-label']} className="grid gap-2" style={columns}>
        {grid(options)}
      </div>
    );
  return (
    // biome-ignore lint/a11y/useSemanticElements: 一組相關的按鈕，不是表單分組
    <div role="group" aria-label={rest['aria-label']} className="flex min-w-0 flex-col gap-3">
      {groups.map((g) => (
        <div key={g.name ?? ''} className="flex min-w-0 flex-col gap-1.5">
          {g.name ? <div className="text-xs font-semibold text-muted">{g.name}</div> : null}
          <div className="grid gap-2" style={columns}>
            {grid(g.items)}
          </div>
        </div>
      ))}
    </div>
  );
}
const Thumb = memo(function Thumb({
  value,
  draw,
  size,
  ...play
}: {
  value: string;
  draw: Draw<string>;
  size: number;
  playing: boolean;
  frames: number;
  fps: number;
  stillTime: number;
}) {
  const paint = useCallback(
    (ctx: CanvasRenderingContext2D, t: number) => draw(ctx, value, t),
    [draw, value],
  );
  return <LoopThumb width={size} height={size} draw={paint} {...play} />;
});
