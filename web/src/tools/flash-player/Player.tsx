/**
 * 動畫本身：Ruffle 的 iframe 放在舞台裡，下面是播放列。
 * iframe 一換地方就會重新載入，所以看錄好的一段時只是藏起來、不拿掉。
 */
import {
  Camera,
  Maximize,
  Pause,
  Play,
  RotateCcw,
  Square,
  StepForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { formatBytes } from '@/core/files';
import { Button, IconButton, Notice, ProgressBar, Slider, Stage } from '@/ui';
import { cn } from '@/ui/cn';
import {
  getHost,
  nextFrame,
  noteMissing,
  reload,
  saveStill,
  setHost,
  stopRecording,
  togglePlay,
} from './actions';
import { PlayerHost } from './engine/host';
import { patchSettings, useSession, useSettings } from './store';
import { S } from './strings';

/** 放大顯示時畫得更細；太細只是浪費 */
const MAX_RATIO = 4;

function Screen({ width, height }: { width: number; height: number }) {
  const holder = useRef<HTMLDivElement>(null);
  const movie = useSession((s) => s.movie);

  useEffect(() => {
    const box = holder.current;
    if (!box || !movie) return;
    const frame = document.createElement('iframe');
    frame.title = S.stage;
    frame.allow = 'fullscreen; autoplay';
    frame.style.cssText = 'display:block;width:100%;height:100%;border:0;background:transparent';
    box.append(frame);
    const host = new PlayerHost(frame, {
      onPlayingChange: (playing) => useSession.setState({ playing }),
      onMissing: noteMissing,
      onSlow: () => useSession.setState({ slow: true }),
      onProblem: ({ problem }) => useSession.setState({ status: problem }),
    });
    setHost(host);
    host.setVolume(useSettings.getState().data.volume / 100);
    /* 畫面實際顯示多大（舞台的縮放、全螢幕、螢幕的像素密度），就畫多細 */
    let raf = requestAnimationFrame(function measure() {
      raf = requestAnimationFrame(measure);
      if (useSession.getState().recording) return;
      const shown = frame.getBoundingClientRect().width / (frame.offsetWidth || 1);
      if (shown > 0)
        host.setRatio(Math.min(MAX_RATIO, Math.max(0.25, shown * window.devicePixelRatio)));
    });
    void reload(true);
    return () => {
      cancelAnimationFrame(raf);
      setHost(null);
      host.destroy();
      frame.remove();
    };
  }, [movie]);

  return <div ref={holder} style={{ width, height }} data-testid="flash-screen" />;
}

function Cover() {
  const status = useSession((s) => s.status);
  const movie = useSession((s) => s.movie);
  if (status === 'ready') return null;
  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-surface-2/95 p-4">
      {status === 'loading' ? (
        <div className="flex w-56 flex-col gap-2 text-center text-sm">
          <span role="status">{S.loading}</span>
          <ProgressBar value={null} label={S.loading} />
          <span className="text-xs text-muted">{S.firstTime}</span>
        </div>
      ) : (
        <Notice
          tone="danger"
          action={
            <Button
              size="sm"
              onClick={() =>
                /* 換成新的物件：播放器整個重來 */
                useSession.setState({ movie: movie && { ...movie }, status: 'loading' })
              }
            >
              {S.reopen}
            </Button>
          }
        >
          {S.problems[status]}
        </Notice>
      )}
    </div>
  );
}

function Controls() {
  const playing = useSession((s) => s.playing);
  const status = useSession((s) => s.status);
  const recording = useSession((s) => s.recording);
  const volume = useSettings((s) => s.data.volume);
  const loud = useRef(60);
  const off = status !== 'ready' || !!recording;
  const setVolume = (v: number) => {
    if (v > 0) loud.current = v;
    patchSettings({ volume: v });
  };
  return (
    <div className="flex flex-wrap items-center gap-1 rounded-lg border border-border bg-surface px-2 py-1.5">
      <IconButton
        label={playing ? S.pause : S.play}
        icon={playing ? <Pause /> : <Play />}
        onClick={togglePlay}
        disabled={off}
        variant="secondary"
      />
      <IconButton
        label={S.restart}
        icon={<RotateCcw />}
        onClick={() => void reload(true)}
        disabled={off}
      />
      <IconButton label={S.next} icon={<StepForward />} onClick={nextFrame} disabled={off} />
      <IconButton
        label={volume ? S.mute : S.unmute}
        icon={volume ? <Volume2 /> : <VolumeX />}
        onClick={() => setVolume(volume ? 0 : loud.current)}
      />
      <Slider
        aria-label={S.volume}
        value={volume}
        onChange={setVolume}
        min={0}
        max={100}
        showInput={false}
        className="w-24"
      />
      <span className="flex-1" />
      <Button size="sm" icon={<Camera />} onClick={() => void saveStill()} disabled={off}>
        {S.still}
      </Button>
      <IconButton
        label={S.fullscreen}
        icon={<Maximize />}
        onClick={() =>
          void document
            .querySelector('[data-testid="flash-screen"] iframe')
            ?.requestFullscreen?.()
            .catch(() => {})
        }
        disabled={off}
      />
    </div>
  );
}

function LiveSeconds() {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const from = performance.now();
    const id = setInterval(() => setNow((performance.now() - from) / 1000), 100);
    return () => clearInterval(id);
  }, []);
  return <span className="tabular-nums">{S.info.seconds(now)}</span>;
}

function RecordingBar() {
  const recording = useSession((s) => s.recording);
  if (!recording) return null;
  const live = recording.mode === 'live';
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border bg-surface px-3 py-2 text-sm">
      <span aria-hidden className="size-2.5 shrink-0 animate-pulse rounded-full bg-danger" />
      <span role="status">{S.recording}</span>
      {live ? <LiveSeconds /> : null}
      <span className="flex-1">
        {live ? null : <ProgressBar value={recording.progress} label={S.recording} />}
      </span>
      <Button
        size="sm"
        variant={live ? 'primary' : 'secondary'}
        icon={live ? <Square /> : undefined}
        onClick={stopRecording}
      >
        {live ? S.liveStop : S.cancel}
      </Button>
    </div>
  );
}

export function Player({ hidden }: { hidden: boolean }) {
  const movie = useSession((s) => s.movie);
  const meta = useSession((s) => s.meta);
  const recording = useSession((s) => s.recording);
  const slow = useSession((s) => s.slow);
  const volume = useSettings((s) => s.data.volume);
  const transparent = useSettings((s) => s.data.transparent);
  useEffect(() => {
    getHost()?.setVolume(volume / 100);
  }, [volume]);
  if (!movie) return null;
  return (
    <div
      className={cn('flex min-w-0 flex-col gap-3', hidden && 'invisible h-0 overflow-hidden')}
      aria-hidden={hidden || undefined}
    >
      <div className="relative">
        <Stage
          width={Math.max(1, Math.round(meta?.width ?? 550))}
          height={Math.max(1, Math.round(meta?.height ?? 400))}
          surface="plain"
          backgrounds={transparent ? ['checker', 'dark', 'light'] : []}
          defaultBackground={{ kind: 'checker' }}
          fitUpscale
          aria-label={S.stage}
        >
          <Screen
            width={Math.max(1, Math.round(meta?.width ?? 550))}
            height={Math.max(1, Math.round(meta?.height ?? 400))}
          />
        </Stage>
        <Cover />
      </div>
      <RecordingBar />
      <Controls />
      {recording ? null : (
        <p className="m-0 truncate text-xs text-muted" title={movie.file.name}>
          {movie.file.name}（{formatBytes(movie.file.data.length)}）・{S.keysHint}
        </p>
      )}
      {slow ? <p className="m-0 text-xs text-muted">{S.slow}</p> : null}
    </div>
  );
}
