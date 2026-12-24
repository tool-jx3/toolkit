/** 播放：影片或會動的圖、參考線、圈起來的框，和下面一整條時間軸（鏡頭、變化、聲音、問題） */
import { type PointerEvent, type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import {
  type PlaybackClock,
  Stage,
  Transport,
  usePlayback,
  usePlaybackFrame,
  usePlaybackTime,
  useTheme,
} from '@/ui';
import { useVideoPlayback } from '@/ui/useVideoPlayback';
import type { Clip } from './clip';
import type { SoundData } from './findings';
import { frameAt, type Measures } from './measure';
import type { Note, Video } from './model';
import { openNotes } from './status';
import { clockText } from './strings';

export type Look = 'plain' | 'mirror' | 'gray';
export type Guide = 'none' | 'tv' | 'phone' | 'thirds';
export type Box = [number, number, number, number];

export interface PlayerHandle {
  clock: PlaybackClock;
  toggle: () => void;
  rewind: () => void;
  pause: () => void;
  /** 停在這個時間 */
  seek: (t: number) => void;
  setRate: (r: number) => void;
  rate: number;
  transport: Parameters<typeof Transport>[0];
  video: (el: HTMLVideoElement | null) => void;
}
/** 影片和會動的圖共用一組按鈕 */
export function usePlayer(clip: Clip | undefined): PlayerHandle {
  const [el, setEl] = useState<HTMLVideoElement | null>(null);
  const [rate, setRate] = useState(1);
  const duration = clip?.seconds ?? 0;
  const film = useVideoPlayback({ video: el, duration, rate });
  const anim = usePlayback({
    duration: Math.max(0.01, duration),
    autoPlay: false,
    loop: false,
    rate,
  });
  const p = clip?.url ? film : anim;
  const { onTimeChange, onPlayingChange } = p;
  /* 換影片時從頭 */
  // biome-ignore lint/correctness/useExhaustiveDependencies: 只在換影片時做
  useEffect(() => {
    onPlayingChange(false);
    onTimeChange(0);
  }, [clip]);
  const setAnimRate = anim.setRate;
  useEffect(() => setAnimRate(rate), [rate, setAnimRate]);
  const { onRestart } = p;
  return {
    clock: p.clock,
    rate,
    setRate,
    toggle: p.toggle,
    pause: () => onPlayingChange(false),
    rewind: () => {
      onPlayingChange(false);
      onTimeChange(0);
    },
    seek: (t) => {
      onPlayingChange(false);
      onTimeChange(Math.min(t + 0.001, Math.max(0, duration - 0.002)));
    },
    transport: {
      clock: p.clock,
      duration,
      playing: p.playing,
      onTimeChange,
      onPlayingChange,
      onRestart,
    },
    video: setEl,
  };
}

function Frames({ clip, clock }: { clip: Clip; clock: PlaybackClock }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const shown = useRef(-1);
  const draw = useCallback(
    (t: number) => {
      const ctx = canvas.current?.getContext('2d');
      if (!ctx || !clip.draw || !clip.starts) return;
      const i = frameAt(clip.starts, t);
      if (i === shown.current) return;
      shown.current = i;
      clip.draw(ctx, i);
    },
    [clip],
  );
  // biome-ignore lint/correctness/useExhaustiveDependencies: 換了來源要重畫
  useEffect(() => {
    shown.current = -1;
    draw(clock.time);
  }, [draw]);
  usePlaybackFrame(clock, draw);
  return (
    <canvas
      ref={canvas}
      width={clip.width}
      height={clip.height}
      className="block size-full"
      data-testid="check-canvas"
    />
  );
}

/** 參考線：框外可能看不到，或會被手機的介面蓋住 */
export const PHONE_SAFE: Box = [0.06, 0.15, 0.76, 0.5];
export const TV_SAFE: Box = [0.05, 0.05, 0.9, 0.9];
function Guides({ guide }: { guide: Guide }) {
  if (guide === 'none') return null;
  const thirds = guide === 'thirds';
  const [x, y, w, h] = guide === 'phone' ? PHONE_SAFE : TV_SAFE;
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden
      className="pointer-events-none absolute inset-0 size-full"
      data-testid="check-guides"
    >
      {thirds ? (
        <g stroke="#ffffff" strokeOpacity={0.8} strokeWidth={1.5}>
          {[33.33, 66.67].map((v) => (
            <g key={v}>
              <line x1={v} x2={v} y1={0} y2={100} vectorEffect="non-scaling-stroke" />
              <line x1={0} x2={100} y1={v} y2={v} vectorEffect="non-scaling-stroke" />
            </g>
          ))}
        </g>
      ) : (
        <>
          <path
            d={`M0 0H100V100H0ZM${x * 100} ${y * 100}V${(y + h) * 100}H${(x + w) * 100}V${y * 100}Z`}
            fill="#000000"
            fillOpacity={0.45}
            fillRule="evenodd"
          />
          <rect
            x={x * 100}
            y={y * 100}
            width={w * 100}
            height={h * 100}
            fill="none"
            stroke="#ffffff"
            strokeWidth={1.5}
            strokeDasharray="6 4"
            vectorEffect="non-scaling-stroke"
          />
        </>
      )}
    </svg>
  );
}
export function BoxMark({ box }: { box: Box }) {
  const p = (v: number) => `${v * 100}%`;
  return (
    <span
      aria-hidden
      data-testid="check-box"
      className="pointer-events-none absolute rounded-sm border-2 border-danger outline-2 outline-white"
      style={{ left: p(box[0]), top: p(box[1]), width: p(box[2]), height: p(box[3]) }}
    />
  );
}
/** 在畫面上拖出一個框 */
function BoxPad({ onBox }: { onBox: (b: Box) => void }) {
  const from = useRef<[number, number] | null>(null);
  const [now, setNow] = useState<Box | null>(null);
  const at = (e: PointerEvent): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    const c = (v: number) => Math.min(1, Math.max(0, v));
    return [c((e.clientX - r.left) / r.width), c((e.clientY - r.top) / r.height)];
  };
  const boxOf = (a: readonly [number, number], b: readonly [number, number]): Box => [
    Math.min(a[0], b[0]),
    Math.min(a[1], b[1]),
    Math.abs(a[0] - b[0]),
    Math.abs(a[1] - b[1]),
  ];
  return (
    <div
      className="absolute inset-0 cursor-crosshair touch-none"
      data-testid="check-pad"
      onPointerDown={(e) => {
        if (e.button) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        from.current = at(e);
      }}
      onPointerMove={(e) => {
        if (from.current) setNow(boxOf(from.current, at(e)));
      }}
      onPointerUp={(e) => {
        if (!from.current) return;
        const b = boxOf(from.current, at(e));
        from.current = null;
        setNow(null);
        if (b[2] > 0.01 && b[3] > 0.01) onBox(b);
      }}
      onPointerCancel={() => {
        from.current = null;
        setNow(null);
      }}
    >
      {now ? <BoxMark box={now} /> : null}
    </div>
  );
}
/** 停在記下來的那一格時才畫框 */
function NoteBox({ note, clock }: { note: Note; clock: PlaybackClock }) {
  const near = usePlaybackTime(clock, (t) => Math.abs(t - note.time) < 0.06);
  return near && note.box ? <BoxMark box={note.box} /> : null;
}

export function Player({
  clip,
  video,
  player,
  measures,
  sound,
  look,
  guide,
  note,
  drawing,
  onBox,
  children,
}: {
  clip: Clip;
  video: Video;
  player: PlayerHandle;
  measures: Measures | undefined;
  sound: SoundData | undefined;
  look: Look;
  guide: Guide;
  note: Note | null;
  /** 正在畫面上圈 */
  drawing: boolean;
  onBox: (b: Box) => void;
  children?: ReactNode;
}) {
  const clear = (video.info?.clear ?? 0) > 0.005;
  const style = {
    transform: look === 'mirror' ? 'scaleX(-1)' : undefined,
    filter: look === 'gray' ? 'grayscale(1)' : undefined,
  };
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Stage
        width={clip.width}
        height={clip.height}
        aria-label="影片"
        backgrounds={clear ? ['checker', 'dark', 'light', 'color'] : []}
        fitUpscale
        maxViewportHeight="min(41dvh, 560px)"
      >
        <div className="relative size-full">
          <div className="size-full" style={style} data-look={look}>
            {clip.url ? (
              // biome-ignore lint/a11y/useMediaCaption: 使用者自己的影片，沒有字幕檔可以提供
              <video
                key={clip.url}
                ref={player.video}
                src={clip.url}
                playsInline
                preload="auto"
                className="block size-full"
                data-testid="check-video"
              />
            ) : (
              <Frames clip={clip} clock={player.clock} />
            )}
          </div>
          <Guides guide={guide} />
          {note && !drawing && look !== 'mirror' ? (
            <NoteBox note={note} clock={player.clock} />
          ) : null}
          {drawing ? <BoxPad onBox={onBox} /> : null}
        </div>
      </Stage>
      <Strip
        video={video}
        player={player}
        measures={measures}
        sound={sound}
        seconds={clip.seconds}
      />
      <Transport
        {...player.transport}
        fps={video.info?.fps || 30}
        formatTime={clockText}
        rate={player.rate}
        onRateChange={player.setRate}
        rateRange={[0.1, 2]}
      />
      {children}
    </div>
  );
}

const H = 84;
/** 一整條：上面是鏡頭（深淺交錯），中間是每一格的變化，下面是聲音；三角形是該看的，旗子是要改的 */
function Strip({
  video,
  player,
  measures,
  sound,
  seconds,
}: {
  video: Video;
  player: PlayerHandle;
  measures: Measures | undefined;
  sound: SoundData | undefined;
  seconds: number;
}) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [theme] = useTheme();
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const o = new ResizeObserver(() => setWidth(el.clientWidth));
    o.observe(el);
    return () => o.disconnect();
  }, []);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 換深淺色要重畫
  useEffect(() => {
    const c = canvas.current;
    const g = c?.getContext('2d');
    if (!c || !g || !width) return;
    const k = window.devicePixelRatio || 1;
    c.width = Math.round(width * k);
    c.height = Math.round(H * k);
    g.scale(k, k);
    const css = getComputedStyle(c);
    const color = (name: string) => css.getPropertyValue(name).trim();
    const x = (t: number) => (t / Math.max(0.01, seconds)) * width;
    for (const [i, s] of video.shots.entries()) {
      g.fillStyle = color(i % 2 ? '--surface-3' : '--surface-active');
      g.fillRect(x(s.start), 0, Math.max(1, x(s.end) - x(s.start) - 1), 20);
      if (s.ok) {
        g.fillStyle = color('--success');
        g.fillRect(x(s.start), 17, Math.max(1, x(s.end) - x(s.start) - 1), 3);
      }
      if (x(s.end) - x(s.start) > 18) {
        g.fillStyle = color('--text-muted');
        g.font = '11px system-ui, sans-serif';
        g.textBaseline = 'middle';
        g.fillText(String(i + 1), x(s.start) + 4, 9.5);
      }
    }
    if (measures) {
      g.fillStyle = color('--accent');
      /* 每一點取那幾格裡最大的，縮小了還看得到尖峰 */
      const tall = new Float32Array(Math.ceil(width) + 1);
      for (let i = 1; i < measures.count; i++) {
        const at = Math.min(tall.length - 1, Math.round(x(measures.times[i]!)));
        tall[at] = Math.max(tall[at]!, Math.sqrt(measures.diff1[i]!));
      }
      for (const [i, v] of tall.entries()) if (v) g.fillRect(i, 52 - v * 26, 1, v * 26);
    }
    if (sound) {
      g.fillStyle = color('--text-muted');
      const step = x(0.1);
      for (const [i, v] of sound.peaks.entries())
        g.fillRect(i * step, 68 - v * 13, Math.max(1, step - 0.5), Math.max(0.5, v * 26));
    }
    for (const f of video.findings) {
      if (f.hidden) continue;
      const at = Math.max(4, Math.min(width - 4, x(f.start)));
      g.fillStyle = color(
        f.level === 'error' ? '--danger' : f.level === 'warning' ? '--warning' : '--text-muted',
      );
      g.beginPath();
      g.moveTo(at - 4, 21);
      g.lineTo(at + 4, 21);
      g.lineTo(at, 28);
      g.fill();
    }
    g.fillStyle = color('--danger');
    for (const n of openNotes(video)) {
      const at = Math.min(width - 8, x(n.time));
      g.fillRect(at, 0, 1.5, H);
      g.fillRect(at, 0, 8, 6);
    }
  }, [video, measures, sound, seconds, width, theme]);
  usePlaybackFrame(
    player.clock,
    useCallback(
      (t: number) => {
        if (head.current)
          head.current.style.transform = `translateX(${(t / Math.max(0.01, seconds)) * width}px)`;
      },
      [seconds, width],
    ),
  );
  const go = (e: PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    player.seek(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * seconds);
  };
  return (
    <div
      ref={root}
      role="img"
      aria-label={`整支影片：${video.shots.length} 個鏡頭`}
      data-testid="check-strip"
      className="relative cursor-pointer touch-pan-y overflow-hidden rounded-md bg-surface-2"
      style={{ height: H }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        go(e);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) go(e);
      }}
    >
      <canvas ref={canvas} className="absolute inset-0 size-full" />
      <div ref={head} className="absolute inset-y-0 left-0 w-0.5 bg-fg" />
    </div>
  );
}
