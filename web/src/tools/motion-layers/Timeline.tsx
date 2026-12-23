/** 時間表：一條是一層。拖中間整段移動，拖兩端改出現與離開；鍵盤用方向鍵（Shift 一次 0.5 秒） */
import { type KeyboardEvent, type PointerEvent, useRef } from 'react';
import { cn, usePlaybackTime } from '@/ui';
import type { PlaybackClock } from '@/ui/usePlayback';
import type { Layer } from './model';

const snap = (v: number) => Math.round(v * 20) / 20;
type Grip = 'start' | 'end' | 'move';

export interface TimelineRow {
  layer: Layer;
  name: string;
}
export function Timeline({
  rows,
  duration,
  clock,
  selectedId,
  onSelect,
  onChange,
  onSeek,
  gesture,
}: {
  /** 由上（前面）往下 */
  rows: readonly TimelineRow[];
  duration: number;
  clock: PlaybackClock;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onChange: (id: string, start: number, end: number) => void;
  onSeek: (t: number) => void;
  gesture: { begin: () => void; commit: () => void };
}) {
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef<{ grip: Grip; at: number; start: number; end: number } | null>(null);
  const timeAt = (x: number): number => {
    const b = track.current?.getBoundingClientRect();
    if (!b?.width) return 0;
    return ((x - b.left) / b.width) * duration;
  };
  const shift = (l: Layer, grip: Grip, from: { start: number; end: number }, by: number) => {
    if (grip === 'start')
      onChange(l.id, snap(Math.min(from.end - 0.1, Math.max(0, from.start + by))), from.end);
    else if (grip === 'end')
      onChange(
        l.id,
        from.start,
        snap(Math.max(from.start + 0.1, Math.min(duration, from.end + by))),
      );
    else {
      const long = from.end - from.start;
      const start = snap(Math.min(duration - long, Math.max(0, from.start + by)));
      onChange(l.id, start, Math.min(duration, start + long));
    }
  };
  const handlers = (l: Layer, grip: Grip) => ({
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.button) return;
      e.stopPropagation();
      onSelect(l.id);
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { grip, at: timeAt(e.clientX), start: l.start, end: l.end };
      gesture.begin();
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const g = drag.current;
      if (g?.grip === grip) shift(l, grip, g, timeAt(e.clientX) - g.at);
    },
    onPointerUp: () => {
      if (drag.current) gesture.commit();
      drag.current = null;
    },
    onPointerCancel: () => {
      if (drag.current) gesture.commit();
      drag.current = null;
    },
    onKeyDown: (e: KeyboardEvent) => {
      const dir = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
      if (!dir) return;
      e.preventDefault();
      shift(l, grip, l, dir * (e.shiftKey ? 0.5 : 0.05));
    },
  });
  const pct = (t: number) => `${(Math.min(duration, Math.max(0, t)) / duration) * 100}%`;
  const every = duration > 12 ? 2 : duration > 5 ? 1 : 0.5;
  const ticks = Array.from(
    { length: Math.floor(duration / every + 1e-6) + 1 },
    (_, i) => i * every,
  );
  return (
    <section
      aria-label="時間表"
      className="flex min-w-0 flex-col rounded-md border border-border bg-surface p-2"
      data-testid="layer-timeline"
    >
      <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-2">
        <span className="self-end truncate text-xs text-muted">圖層</span>
        <div
          ref={track}
          className="relative h-6 cursor-pointer touch-none border-b border-border"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            onSeek(Math.min(duration, Math.max(0, timeAt(e.clientX))));
          }}
          onPointerMove={(e) => {
            if (e.buttons & 1) onSeek(Math.min(duration, Math.max(0, timeAt(e.clientX))));
          }}
        >
          {ticks.map((t) => (
            <span
              key={t}
              className="pointer-events-none absolute bottom-0 border-l border-border pl-1 text-xs text-muted tabular-nums"
              style={{ left: pct(t) }}
            >
              {t < duration - every * 0.4 ? Number(t.toFixed(1)) : ''}
            </span>
          ))}
          <Playhead clock={clock} duration={duration} />
        </div>
      </div>
      <ul className="m-0 flex max-h-56 list-none flex-col overflow-y-auto p-0">
        {rows.map(({ layer: l, name }) => {
          const on = l.id === selectedId;
          const long = Math.max(0.01, l.end - l.start);
          const part = (s: number) => `${Math.min(100, (s / long) * 100)}%`;
          return (
            <li
              key={l.id}
              className={cn(
                'grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-x-2',
                !l.on && 'opacity-50',
              )}
            >
              <button
                type="button"
                aria-pressed={on}
                onClick={() => onSelect(l.id)}
                className="focus-visible:focus-ring min-h-8 truncate rounded-sm border-0 bg-transparent px-1 text-left text-xs text-fg hover:bg-surface-2 aria-pressed:font-bold aria-pressed:text-accent"
              >
                {name}
              </button>
              <div className="relative h-8 border-b border-border/60">
                <div
                  className={cn(
                    'absolute inset-y-1 flex overflow-hidden rounded-sm border',
                    on ? 'border-accent bg-accent-soft' : 'border-border-strong bg-surface-3',
                  )}
                  style={{ left: pct(l.start), width: `calc(${pct(long)})`, minWidth: 12 }}
                >
                  {l.inKind !== 'none' && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-0 left-0 bg-success/35"
                      style={{ width: part(l.inSeconds) }}
                    />
                  )}
                  {l.outKind !== 'none' && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-0 right-0 bg-warning/35"
                      style={{ width: part(l.outSeconds) }}
                    />
                  )}
                  {l.steps.map((s) => (
                    <span
                      key={s.id}
                      aria-hidden="true"
                      className="absolute inset-y-1.5 rounded-sm bg-accent"
                      style={{ left: part(s.at - l.start), width: `max(4px, ${part(s.seconds)})` }}
                    />
                  ))}
                  <Handle
                    l={l}
                    name={name}
                    grip="start"
                    duration={duration}
                    {...handlers(l, 'start')}
                  />
                  <button
                    type="button"
                    aria-label={`移動「${name}」：${l.start.toFixed(2)} 到 ${l.end.toFixed(2)} 秒`}
                    className="focus-visible:focus-ring relative min-w-0 flex-1 cursor-grab touch-none border-0 bg-transparent p-0"
                    {...handlers(l, 'move')}
                  />
                  <Handle
                    l={l}
                    name={name}
                    grip="end"
                    duration={duration}
                    {...handlers(l, 'end')}
                  />
                </div>
                <Playhead clock={clock} duration={duration} />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
function Handle({
  l,
  name,
  grip,
  duration,
  ...on
}: {
  l: Layer;
  name: string;
  grip: 'start' | 'end';
  duration: number;
} & Pick<
  React.HTMLAttributes<HTMLElement>,
  'onPointerDown' | 'onPointerMove' | 'onPointerUp' | 'onPointerCancel' | 'onKeyDown'
>) {
  const v = grip === 'start' ? l.start : l.end;
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={`「${name}」${grip === 'start' ? '出現' : '離開'}的時間`}
      aria-valuemin={0}
      aria-valuemax={duration}
      aria-valuenow={v}
      aria-valuetext={`${v.toFixed(2)} 秒`}
      className="focus-visible:focus-ring relative z-1 w-2 shrink-0 cursor-ew-resize touch-none bg-border-strong/60 hover:bg-accent"
      {...on}
    />
  );
}
function Playhead({ clock, duration }: { clock: PlaybackClock; duration: number }) {
  const at = usePlaybackTime(clock, (t) => Math.round((t / duration) * 1000) / 10);
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 w-px bg-danger"
      style={{ left: `${Math.min(100, at)}%` }}
    />
  );
}
