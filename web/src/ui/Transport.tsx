/**
 * 播放列：回到開頭、重播、播放／暫停、可拖曳的時間軸（可顯示階段分色）、循環開關、目前時間／總長。
 * 「回到開頭」＝暫停並停在第一格；「重播」＝回到 0 並播放。
 * 時間軸有焦點時：←／→ 一格（1/fps 秒，Shift 十格）、PageUp／PageDown 一秒、Home／End 到頭尾。
 * 拖曳時暫停，放開後恢復原本的播放狀態。
 *
 * G2 擴充（選填，不給時行為不變）：
 * - `onRateChange`（＋`rate`、`rateRange`、`rateStep`）：顯示「預覽速度」數字欄（只影響預覽，不影響匯出）。
 * - `frames`（影格表）：時間軸聚焦時 ←／→ 移到上一格／下一格的開始（每格長度不同時用）。
 *
 * music-frame 加的選填（不給時行為不變）：
 * - `formatTime`：時間的寫法（例如音樂的「分:秒」）；給了就顯示「目前／總長」不加「秒」，螢幕閱讀器也念這個寫法。
 *
 * 2026-12「動畫預覽不要每格重繪」加的選填：
 * - `clock`（usePlayback 的時鐘）：沒給 `time` 時，播放列自己訂閱時間；播放中只有時間軸（滑塊、進度、目前階段）
 *   與目前秒數跟著重新 render，按鈕與速度欄不動。給了 `time` 時照舊用 `time`（和以前相同）。
 */
import { Pause, Play, Repeat, RotateCcw, SkipBack } from 'lucide-react';
import { type KeyboardEvent, type PointerEvent, useMemo, useRef } from 'react';
import type { FrameSpec } from '@/core/timeline/frames';
import type { TimelineSegment } from '@/core/timeline/timeline';
import { IconButton } from './Button';
import { cn } from './cn';
import { NumberInput } from './NumberInput';
import { Tooltip } from './Tooltip';
import { type PlaybackClock, usePlaybackTime } from './usePlayback';

/** 階段沒有指定顏色時依序使用 */
export const SEGMENT_COLORS = [
  'var(--accent)',
  'var(--success)',
  'var(--warning)',
  'var(--danger)',
  'var(--text-muted)',
] as const;

export interface TransportProps {
  /** 目前時間（秒）。給了就用這個（舊的寫法）；沒給時從 `clock` 讀 */
  time?: number;
  /** 播放的時鐘（`usePlayback` 回傳的 `clock`）：沒給 `time` 時自己訂閱，只有時間軸與秒數跟著時間重新 render */
  clock?: PlaybackClock;
  duration: number;
  playing: boolean;
  onTimeChange: (t: number) => void;
  onPlayingChange: (playing: boolean) => void;
  loop?: boolean;
  onLoopChange?: (loop: boolean) => void;
  /** 重播（預設：回到 0 並播放） */
  onRestart?: () => void;
  /** 顯示「回到開頭」按鈕（預設 true；個別工具不適合時關掉） */
  rewind?: boolean;
  /** 回到開頭（預設：暫停再回到 0，停在第一格）。不影響 onRestart */
  onRewind?: () => void;
  segments?: readonly TimelineSegment[];
  /** 時間軸上的標記（例如代表畫面），滑鼠停留時顯示 label */
  markers?: readonly { time: number; label: string }[];
  /** 顯示階段圖例（預設 true；階段很多時可以關掉，由工具自己顯示目前階段） */
  legend?: boolean;
  /** 鍵盤逐格移動用（預設 30） */
  fps?: number;
  /** 影格表：給了就以每格的開始時間逐格移動（←／→） */
  frames?: readonly FrameSpec[];
  /** 預覽速度（倍）；給 onRateChange 才顯示速度欄 */
  rate?: number;
  onRateChange?: (rate: number) => void;
  /** 速度範圍（預設 0.1～4） */
  rateRange?: readonly [number, number];
  /** 速度欄的間隔（預設 0.1） */
  rateStep?: number;
  /** 時間的寫法（預設秒數到小數兩位＋「秒」）；例如音樂用「分:秒」 */
  formatTime?: (t: number) => string;
  disabled?: boolean;
  className?: string;
}

const fmt = (t: number) => t.toFixed(2);

/** 「回到開頭」按鈕的名稱（快捷鍵說明也用這個詞，見 `playbackShortcuts`） */
export const REWIND_LABEL = '回到開頭';

/** 目前所在的階段（最後一段含結尾） */
const segmentIndexAt = (segments: readonly TimelineSegment[] | undefined, t: number) =>
  segments?.findIndex((s, i) => t >= s.start && (t < s.end || i === segments.length - 1)) ?? -1;

/** 給了 time 就用 time（舊的寫法），否則訂閱 clock */
function useShown<T>(
  time: number | undefined,
  clock: PlaybackClock | undefined,
  select: (t: number) => T,
): T {
  const live = usePlaybackTime(time === undefined ? clock : undefined, select);
  return time === undefined ? live : select(time);
}

const same = (t: number) => t;

export function Transport({
  time,
  clock,
  duration,
  playing,
  onTimeChange,
  onPlayingChange,
  loop,
  onLoopChange,
  onRestart,
  rewind = true,
  onRewind,
  segments,
  markers,
  legend = true,
  fps = 30,
  frames,
  rate = 1,
  onRateChange,
  rateRange = [0.1, 4],
  rateStep = 0.1,
  formatTime,
  disabled,
  className,
}: TransportProps) {
  const live = time === undefined ? clock : undefined;
  return (
    <fieldset
      aria-label="播放控制"
      className={cn(
        'm-0 flex min-w-0 flex-col gap-1.5 rounded-lg border border-border bg-surface px-2 py-2',
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-1.5">
        {rewind ? (
          <IconButton
            label={REWIND_LABEL}
            icon={<SkipBack />}
            size="sm"
            disabled={disabled}
            onClick={() => {
              if (onRewind) onRewind();
              else {
                onPlayingChange(false);
                onTimeChange(0);
              }
            }}
          />
        ) : null}
        {/* 名稱（給螢幕閱讀器、測試）維持「重播」；提示多說明它是從頭播放 */}
        <Tooltip content="重播（從頭播放）">
          <IconButton
            label="重播"
            icon={<RotateCcw />}
            size="sm"
            noTooltip
            disabled={disabled}
            onClick={() => {
              if (onRestart) onRestart();
              else {
                onTimeChange(0);
                onPlayingChange(true);
              }
            }}
          />
        </Tooltip>
        <IconButton
          label={playing ? '暫停' : '播放'}
          icon={playing ? <Pause /> : <Play />}
          size="sm"
          variant="primary"
          disabled={disabled}
          onClick={() => onPlayingChange(!playing)}
        />
        <TimelineTrack
          time={time}
          clock={live}
          duration={duration}
          playing={playing}
          onTimeChange={onTimeChange}
          onPlayingChange={onPlayingChange}
          segments={segments}
          markers={markers}
          fps={fps}
          frames={frames}
          formatTime={formatTime}
          disabled={disabled}
        />
        <TimeText time={time} clock={live} duration={duration} formatTime={formatTime} />
        {onLoopChange ? (
          <IconButton
            label="循環播放"
            icon={<Repeat />}
            size="sm"
            pressed={!!loop}
            disabled={disabled}
            onClick={() => onLoopChange(!loop)}
          />
        ) : null}
      </div>
      {onRateChange ? (
        <div className="flex items-center justify-end gap-1.5 text-xs text-muted">
          <span aria-hidden>預覽速度</span>
          <NumberInput
            aria-label="預覽速度"
            value={rate}
            onChange={onRateChange}
            min={rateRange[0]}
            max={rateRange[1]}
            step={rateStep}
            unit="倍"
            size="sm"
            disabled={disabled}
            className="w-24"
          />
        </div>
      ) : null}
      {legend && segments?.length ? (
        <Legend segments={segments} time={time} clock={live} rewind={rewind} />
      ) : null}
    </fieldset>
  );
}

interface TrackProps
  extends Pick<
    TransportProps,
    | 'time'
    | 'clock'
    | 'duration'
    | 'playing'
    | 'onTimeChange'
    | 'onPlayingChange'
    | 'segments'
    | 'markers'
    | 'frames'
    | 'formatTime'
    | 'disabled'
  > {
  fps: number;
}

/** 可拖曳的時間軸（跟著時間重新 render 的部分） */
function TimelineTrack({
  time: timeProp,
  clock,
  duration,
  playing,
  onTimeChange,
  onPlayingChange,
  segments,
  markers,
  fps,
  frames,
  formatTime,
  disabled,
}: TrackProps) {
  const track = useRef<HTMLDivElement>(null);
  const time = useShown(timeProp, clock, same);
  /** 事件當下的時間（訂閱時鐘時讀最新的值） */
  const now = () => (timeProp === undefined && clock ? clock.time : time);
  const resume = useRef(false);
  const d = Math.max(duration, 1e-6);
  const pct = (t: number) => `${(Math.min(d, Math.max(0, t)) / d) * 100}%`;
  const current = segments?.[segmentIndexAt(segments, time)];

  const seekTo = (clientX: number) => {
    const r = track.current!.getBoundingClientRect();
    onTimeChange(Math.min(1, Math.max(0, (clientX - r.left) / r.width)) * duration);
  };
  const onPointer = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (e.type === 'pointerdown') {
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.focus();
      resume.current = playing;
      if (playing) onPlayingChange(false);
      seekTo(e.clientX);
    } else if (e.type === 'pointermove' && e.currentTarget.hasPointerCapture(e.pointerId)) {
      seekTo(e.clientX);
    } else if (e.type === 'pointerup' || e.type === 'pointercancel') {
      if (resume.current) onPlayingChange(true);
      resume.current = false;
    }
  };
  /* 影格表：每格的開始時間（秒） */
  const starts = useMemo(
    () =>
      frames?.length
        ? frames.reduce<number[]>((acc, _f, i) => {
            acc.push(i ? acc[i - 1] + Math.max(0, frames[i - 1].ms) / 1000 : 0);
            return acc;
          }, [])
        : null,
    [frames],
  );
  const stepFrame = (dir: 1 | -1, count: number) => {
    if (!starts) return null;
    const at = now();
    let i = starts.length - 1;
    while (i > 0 && starts[i] > at + 1e-6) i--;
    const target = Math.max(0, Math.min(starts.length - 1, i + dir * count));
    return starts[target];
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const frame = 1 / fps;
    if (
      starts &&
      (e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight' ||
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown')
    ) {
      const dir = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 1;
      const t = stepFrame(dir, e.shiftKey ? 10 : 1);
      if (t !== null) onTimeChange(t);
      e.preventDefault();
      return;
    }
    const map: Record<string, number> = {
      ArrowLeft: -(e.shiftKey ? 10 : 1) * frame,
      ArrowDown: -(e.shiftKey ? 10 : 1) * frame,
      ArrowRight: (e.shiftKey ? 10 : 1) * frame,
      ArrowUp: (e.shiftKey ? 10 : 1) * frame,
      PageDown: -1,
      PageUp: 1,
    };
    if (e.key === 'Home') onTimeChange(0);
    else if (e.key === 'End') onTimeChange(duration);
    else if (e.key in map) onTimeChange(Math.min(duration, Math.max(0, now() + map[e.key])));
    else return;
    e.preventDefault();
  };

  return (
    <div
      ref={track}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label="時間軸"
      aria-disabled={disabled || undefined}
      aria-valuemin={0}
      aria-valuemax={Number(fmt(duration))}
      aria-valuenow={Number(fmt(time))}
      aria-valuetext={
        formatTime
          ? `${formatTime(time)}${current ? `（${current.label}）` : ''}，共 ${formatTime(duration)}`
          : `${fmt(time)} 秒${current ? `（${current.label}）` : ''}，共 ${fmt(duration)} 秒`
      }
      onPointerDown={onPointer}
      onPointerMove={onPointer}
      onPointerUp={onPointer}
      onPointerCancel={onPointer}
      onKeyDown={onKey}
      className="group relative mx-2 h-7 min-w-0 flex-1 cursor-pointer touch-none rounded-sm"
    >
      <div className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 overflow-hidden rounded-full bg-surface-3">
        {segments?.map((s, i) => (
          <span
            key={s.id}
            aria-hidden
            className="absolute inset-y-0 opacity-45"
            style={{
              left: pct(s.start),
              width: `calc(${pct(s.end)} - ${pct(s.start)})`,
              background: s.color ?? SEGMENT_COLORS[i % SEGMENT_COLORS.length],
            }}
          />
        ))}
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 bg-accent/60"
          style={{ width: pct(time) }}
        />
      </div>
      {markers?.map((m) => (
        <span
          key={`${m.label}-${m.time}`}
          title={m.label}
          data-marker={m.label}
          className="absolute top-1/2 h-4 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-fg/80"
          style={{ left: pct(m.time) }}
        />
      ))}
      <span
        aria-hidden
        className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-accent bg-surface shadow-1 group-focus-visible:ring-2 group-focus-visible:ring-focus"
        style={{ left: pct(time) }}
      />
    </div>
  );
}

/** 目前時間／總長 */
function TimeText({
  time: timeProp,
  clock,
  duration,
  formatTime,
}: Pick<TransportProps, 'time' | 'clock' | 'duration' | 'formatTime'>) {
  const text = useShown(timeProp, clock, (t) => (formatTime ? formatTime(t) : fmt(t)));
  return (
    <span
      className="shrink-0 font-mono text-xs tabular-nums text-muted"
      data-testid="transport-time"
    >
      {formatTime ? `${text}／${formatTime(duration)}` : `${text}／${fmt(duration)} 秒`}
    </span>
  );
}

/** 階段圖例（目前的階段加粗；只在換階段時重新 render） */
function Legend({
  segments,
  time,
  clock,
  rewind,
}: {
  segments: readonly TimelineSegment[];
  time: number | undefined;
  clock: PlaybackClock | undefined;
  rewind: boolean;
}) {
  const index = useShown(time, clock, (t) => segmentIndexAt(segments, t));
  const current = segments[index];
  return (
    <ul
      aria-label="階段"
      className={cn(
        'm-0 flex list-none flex-wrap gap-x-3 gap-y-1 p-0 text-xs text-muted',
        /* 對齊時間軸的左邊：每個按鈕 28 px＋間隔 6 px */
        rewind ? 'pl-25.5' : 'pl-17',
      )}
    >
      {segments.map((s, i) => (
        <li
          key={s.id}
          className={cn(
            'inline-flex items-center gap-1',
            current?.id === s.id && 'font-medium text-fg',
          )}
        >
          <span
            aria-hidden
            className="inline-block size-2 rounded-full"
            style={{ background: s.color ?? SEGMENT_COLORS[i % SEGMENT_COLORS.length] }}
          />
          {s.label}
          <span className="tabular-nums">
            {fmt(s.start)}–{fmt(s.end)}
          </span>
        </li>
      ))}
    </ul>
  );
}
