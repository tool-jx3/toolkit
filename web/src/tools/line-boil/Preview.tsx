/**
 * 預覽欄：抖動的動畫（播放、一張一張看、洋蔥皮、按住看原圖）、固定筆刷的塗抹、匯出。
 *
 * 預覽的畫布每一格自己畫（usePlaybackFrame）：背景色 → 洋蔥皮（前一張紅、後一張藍，30 %）→ 這一張。
 * 張還沒畫好時先畫前一組的同一張；固定筆刷開著時疊上藍色的固定範圍。
 */
import { Eye, ImagePlus, Layers } from 'lucide-react';
import {
  type PointerEvent as ReactPointerEvent,
  type Ref,
  type RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { clientToLocal } from '@/core/layout';
import {
  animationFormats,
  Button,
  buttonClass,
  type ExportFormatOption,
  ExportPanel,
  type ExportPanelHandle,
  Field,
  ImageDrop,
  type Playback,
  Select,
  Stage,
  Transport,
  usePlayback,
  usePlaybackFrame,
  usePlaybackTime,
  useToast,
  useWebpSupport,
  WindowDrop,
} from '@/ui';
import { addImage, commitStroke, loadSampleImage } from './actions';
import { type BoiledFrame, contentKeyOf } from './boiler';
import { exportBoil, videoRoute } from './exporter';
import { backdropRgb, type FixStroke, frameAt } from './model';
import { boiler, setFocusFrame, targetOf, useBoilerStatus, useWork, workNow } from './runtime';
import {
  type ExportFormatId,
  prefsNow,
  setPrefs,
  settingsNow,
  usePrefs,
  useSettings,
  VIDEO_SECONDS,
} from './store';
import { S } from './strings';
import { startStroke, toSource, type WorkGeometry } from './work';

/** 洋蔥皮的顏色與濃度 */
const ONION = { prev: '#e0452b', next: '#2f6fd6', alpha: 0.3 } as const;
/** 固定範圍的顏色（藍，45 %） */
const MASK_TINT = [40, 96, 200, 0.45] as const;

/** 外部（快捷鍵）用的播放控制 */
export const playbackControls: { current: Playback | null } = { current: null };

/** 洋蔥皮用的單色版本（每張只做一次） */
const tinted = new WeakMap<BoiledFrame, Map<string, HTMLCanvasElement>>();
function tintOf(f: BoiledFrame, color: string): HTMLCanvasElement {
  let m = tinted.get(f);
  if (!m) {
    m = new Map();
    tinted.set(f, m);
  }
  let c = m.get(color);
  if (!c) {
    c = document.createElement('canvas');
    c.width = f.width;
    c.height = f.height;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.drawImage(f.canvas, 0, 0);
      ctx.globalCompositeOperation = 'source-in';
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, f.width, f.height);
    }
    m.set(color, c);
  }
  return c;
}

/** 遮罩畫成藍色（整張或一塊） */
function paintMask(
  canvas: HTMLCanvasElement,
  mask: Uint8Array | null,
  rect?: { x: number; y: number; width: number; height: number },
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width;
  const r = rect ?? { x: 0, y: 0, width: W, height: canvas.height };
  if (!mask) {
    ctx.clearRect(r.x, r.y, r.width, r.height);
    return;
  }
  const out = new Uint8ClampedArray(r.width * r.height * 4);
  const [cr, cg, cb, ca] = MASK_TINT;
  for (let y = 0; y < r.height; y++) {
    for (let x = 0; x < r.width; x++) {
      const m = mask[(r.y + y) * W + r.x + x];
      if (!m) continue;
      const o = (y * r.width + x) * 4;
      out[o] = cr;
      out[o + 1] = cg;
      out[o + 2] = cb;
      out[o + 3] = Math.round(m * ca);
    }
  }
  ctx.putImageData(new ImageData(out, r.width, r.height), r.x, r.y);
}

/* ---------- 固定筆刷 ---------- */

function BrushLayer({
  geo,
  overlay,
}: {
  geo: WorkGeometry;
  overlay: RefObject<HTMLCanvasElement | null>;
}) {
  const size = usePrefs((st) => st.data.brushSize);
  const erase = usePrefs((st) => st.data.brushErase);
  const ref = useRef<HTMLDivElement>(null);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const stroke = useRef<{
    id: number;
    painter: ReturnType<typeof startStroke>;
    mask: Uint8Array;
    data: FixStroke;
    last: [number, number];
  } | null>(null);

  const local = (e: ReactPointerEvent) =>
    clientToLocal(e.clientX, e.clientY, ref.current!.getBoundingClientRect(), {
      width: geo.width,
      height: geo.height,
    });
  const addPoint = (x: number, y: number) => {
    const s = stroke.current;
    if (!s) return;
    const [sx, sy] = toSource(geo, x, y);
    s.data.points.push(sx, sy);
    const r = s.painter.add(x, y);
    s.last = [x, y];
    if (r && overlay.current) paintMask(overlay.current, s.mask, r);
  };

  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || stroke.current) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const p = prefsNow();
    const base = workNow().mask;
    const mask = base ? new Uint8Array(base) : new Uint8Array(geo.width * geo.height);
    const data: FixStroke = {
      erase: p.brushErase,
      size: Math.round((p.brushSize / geo.scale) * 10) / 10,
      soft: p.brushSoft,
      points: [],
    };
    stroke.current = {
      id: e.pointerId,
      painter: startStroke(mask, geo, data),
      mask,
      data,
      last: [Number.NaN, Number.NaN],
    };
    const q = local(e);
    addPoint(q.x, q.y);
  };
  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    const q = local(e);
    setCursor(q);
    const s = stroke.current;
    if (!s || s.id !== e.pointerId) return;
    /* 太近的點不加（筆畫的點數不要太多） */
    if (Math.hypot(q.x - s.last[0], q.y - s.last[1]) < Math.max(1, size / 12)) return;
    addPoint(q.x, q.y);
  };
  const up = (e: ReactPointerEvent<HTMLDivElement>) => {
    const s = stroke.current;
    if (!s || s.id !== e.pointerId) return;
    stroke.current = null;
    commitStroke(s.data, s.mask);
  };

  return (
    <div
      ref={ref}
      className="absolute inset-0"
      data-testid="brush-layer"
      style={{ cursor: 'none', touchAction: 'none' }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onPointerLeave={() => setCursor(null)}
    >
      {cursor ? (
        <div
          aria-hidden
          className="pointer-events-none absolute rounded-full border-solid"
          style={{
            left: cursor.x - size / 2,
            top: cursor.y - size / 2,
            width: size,
            height: size,
            borderWidth: 'calc(1.5px / var(--stage-scale, 1))',
            borderColor: erase ? 'var(--danger)' : 'var(--accent)',
            boxShadow: '0 0 0 calc(1px / var(--stage-scale, 1)) rgb(0 0 0 / 0.5)',
          }}
        />
      ) : null}
    </div>
  );
}

/* ---------- 一張一張看、洋蔥皮、原圖 ---------- */

function FrameButtons({
  playback,
  frames,
  fps,
}: {
  playback: Playback;
  frames: number;
  fps: number;
}) {
  const current = usePlaybackTime(playback.clock, (t) => frameAt(t, { frames, fps }));
  return (
    <fieldset className="m-0 flex flex-wrap gap-1 border-0 p-0" aria-label={S.preview.frameButtons}>
      {Array.from({ length: frames }, (_, i) => (
        <button
          // biome-ignore lint/suspicious/noArrayIndexKey: 張的編號就是位置
          key={i}
          type="button"
          aria-pressed={current === i}
          aria-label={S.preview.frameButton(i + 1)}
          className={buttonClass(
            current === i ? 'primary' : 'secondary',
            'sm',
            'min-w-9 tabular-nums',
            current === i,
          )}
          onClick={() => {
            playback.pause();
            playback.onTimeChange(i / fps);
          }}
        >
          {i + 1}
        </button>
      ))}
    </fieldset>
  );
}

function HoldOriginal({ onHold }: { onHold: (on: boolean) => void }) {
  const [on, setOn] = useState(false);
  const set = (v: boolean) => {
    setOn(v);
    onHold(v);
  };
  return (
    <button
      type="button"
      className={buttonClass(on ? 'primary' : 'secondary', 'sm', undefined, on)}
      aria-pressed={on}
      data-testid="hold-original"
      onPointerDown={(e) => {
        if (e.button === 0) set(true);
      }}
      onPointerUp={() => set(false)}
      onPointerLeave={() => on && set(false)}
      onPointerCancel={() => set(false)}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          set(true);
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') set(false);
      }}
      onBlur={() => on && set(false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      <Eye aria-hidden className="size-4" />
      {S.preview.original}
    </button>
  );
}

/* ---------- 預覽 ---------- */

function BoilStage({ geo, playback }: { geo: WorkGeometry; playback: Playback }) {
  const params = useSettings((st) => st.data.params);
  const backdrop = useSettings((st) => st.data.backdrop);
  const backdropColor = useSettings((st) => st.data.backdropColor);
  const onion = usePrefs((st) => st.data.onion);
  const brushOn = usePrefs((st) => st.data.brushOn);
  const sourceCanvas = useWork((st) => st.canvas);
  const mask = useWork((st) => st.mask);
  const maskVersion = useWork((st) => st.maskVersion);
  const status = useBoilerStatus();
  const [comparing, setComparing] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const overlay = useRef<HTMLCanvasElement>(null);
  const bg = backdropRgb({ backdrop, backdropColor });
  const { playing } = playback;

  const draw = useCallback(
    (t: number) => {
      void status;
      const c = canvas.current;
      const ctx = c?.getContext('2d');
      if (!c || !ctx) return;
      const n = params.frames;
      const i = frameAt(t, params);
      ctx.clearRect(0, 0, c.width, c.height);
      if (bg) {
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, c.width, c.height);
      }
      c.dataset.frame = comparing ? 'original' : String(i);
      if (comparing && sourceCanvas) {
        ctx.drawImage(sourceCanvas, 0, 0);
        return;
      }
      if (onion && n >= 2) {
        const prev = boiler.frame((i - 1 + n) % n);
        const next = boiler.frame((i + 1) % n);
        ctx.save();
        ctx.globalAlpha = ONION.alpha;
        if (prev) ctx.drawImage(tintOf(prev.frame, ONION.prev), 0, 0);
        if (next) ctx.drawImage(tintOf(next.frame, ONION.next), 0, 0);
        ctx.restore();
      }
      const cur = boiler.frame(i);
      if (cur) ctx.drawImage(cur.frame.canvas, 0, 0);
      c.dataset.stale = cur?.stale ? 'true' : 'false';
      if (!playing) setFocusFrame(i);
    },
    [params, bg, comparing, onion, sourceCanvas, status, playing],
  );
  usePlaybackFrame(playback.clock, draw, { layout: true });

  /* 固定範圍（整張重畫；筆畫中由 BrushLayer 只畫改到的那一塊） */
  useEffect(() => {
    void maskVersion;
    if (overlay.current && brushOn) paintMask(overlay.current, mask);
  }, [mask, maskVersion, brushOn]);

  return (
    <>
      <Stage width={geo.width} height={geo.height} aria-label={S.preview.label}>
        <div className="relative size-full">
          <canvas
            ref={canvas}
            width={geo.width}
            height={geo.height}
            className="block size-full"
            data-testid="boil-canvas"
          />
          {brushOn ? (
            <>
              <canvas
                ref={overlay}
                width={geo.width}
                height={geo.height}
                className="pointer-events-none absolute inset-0 block size-full"
                data-testid="mask-overlay"
              />
              <BrushLayer geo={geo} overlay={overlay} />
            </>
          ) : null}
        </div>
      </Stage>
      <Transport {...playback} fps={params.fps} />
      <div className="flex flex-wrap items-center gap-2">
        <FrameButtons playback={playback} frames={params.frames} fps={params.fps} />
        <button
          type="button"
          className={buttonClass(onion ? 'primary' : 'secondary', 'sm', undefined, onion)}
          aria-pressed={onion}
          title={S.preview.onionHint}
          onClick={() => setPrefs({ onion: !onion })}
        >
          <Layers aria-hidden className="size-4" />
          {S.preview.onion}
        </button>
        <HoldOriginal onHold={setComparing} />
      </div>
      <p
        className="m-0 flex flex-wrap gap-x-2 text-xs text-muted tabular-nums"
        data-testid="boil-status"
      >
        <span>{S.preview.info(geo.width, geo.height, status.lastMs)}</span>
        {status.pending > 0 ? <span role="status">{S.preview.rendering}</span> : null}
        {status.error ? (
          <span role="alert" className="text-danger">
            {S.preview.failed(status.error)}
          </span>
        ) : null}
      </p>
    </>
  );
}

function EmptyPreview() {
  const toast = useToast();
  const status = useWork((st) => st.status);
  if (status === 'loading')
    return (
      <p
        className="m-0 rounded-md border border-border bg-surface-2 p-6 text-center text-sm text-muted"
        role="status"
      >
        {S.image.loading}
      </p>
    );
  return (
    <div className="flex flex-col gap-2">
      <p className="m-0 text-sm text-muted">
        {status === 'missing' ? S.image.missing : S.image.empty}
      </p>
      <ImageDrop
        accept="image/*"
        paste="off"
        label={S.image.drop}
        hint={S.image.dropHint}
        onFiles={async (files) => {
          const f = files[0];
          if (!f) return;
          const r = await addImage(f, f.name);
          toast({ title: r.message, tone: r.ok ? 'success' : 'danger' });
        }}
        onReject={() => toast({ title: S.image.rejected, tone: 'danger' })}
      />
      <div>
        <Button
          icon={<ImagePlus />}
          onClick={async () => {
            const r = await loadSampleImage();
            toast({ title: r.message, tone: r.ok ? 'success' : 'danger' });
          }}
        >
          {S.image.sample}
        </Button>
      </div>
    </div>
  );
}

/* ---------- 匯出 ---------- */

function useVideoSupport(geo: WorkGeometry | null, fps: number): boolean | null {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    if (!geo) return;
    let alive = true;
    const w = Math.max(2, geo.width - (geo.width % 2));
    const h = Math.max(2, geo.height - (geo.height % 2));
    videoRoute(w, h, fps).then(
      (r) => alive && setOk(r.kind !== 'none'),
      () => alive && setOk(false),
    );
    return () => {
      alive = false;
    };
  }, [geo, fps]);
  return ok;
}

function ExportArea({
  geo,
  exportRef,
}: {
  geo: WorkGeometry | null;
  exportRef?: Ref<ExportPanelHandle>;
}) {
  const s = useSettings((st) => st.data);
  const prefs = usePrefs((st) => st.data);
  const webpSupported = useWebpSupport();
  const videoOk = useVideoSupport(geo, s.params.fps);
  const formats = useMemo<ExportFormatOption[]>(() => {
    const anim = animationFormats(['gif', 'apng', 'webp', 'zip'], { webpSupported }).map((f) => {
      const t = S.exp.formats[f.id as 'gif' | 'apng' | 'webp' | 'zip'];
      return { ...f, label: t.label, description: t.description, supportsColors: false };
    });
    const zip = anim.pop() as ExportFormatOption;
    return [
      ...anim,
      {
        id: 'video',
        label: S.exp.formats.video.label,
        description: S.exp.formats.video.description,
        animated: true,
        disabled: videoOk === false,
        disabledReason: videoOk === false ? S.exp.noVideo : undefined,
      },
      zip,
      {
        id: 'sheet',
        label: S.exp.formats.sheet.label,
        description: S.exp.formats.sheet.description,
      },
    ];
  }, [webpSupported, videoOk]);
  const n = s.params.frames;
  const fps = s.params.fps;
  const target = targetOf(s);
  const resetKey = `${target ? contentKeyOf(target) : ''}|${n}|${fps}|${s.backdrop}|${s.backdropColor}|${prefs.videoSeconds}`;
  const videoFrames = Math.max(2, Math.round(prefs.videoSeconds * fps));
  const estimate = geo
    ? prefs.format === 'video'
      ? {
          width: geo.width - (geo.width % 2),
          height: geo.height - (geo.height % 2),
          frames: videoFrames,
          duration: videoFrames / fps,
        }
      : prefs.format === 'sheet'
        ? { width: geo.width * n, height: geo.height, frames: 1, duration: 0 }
        : { width: geo.width, height: geo.height, frames: n, duration: n / fps }
    : null;
  return (
    <ExportPanel
      ref={exportRef}
      title={S.exp.title}
      formats={formats}
      settings={{
        format: prefs.format,
        fps,
        plays: prefs.plays,
        scale: 1,
        quantize: prefs.quantize,
      }}
      onSettingsChange={(next) =>
        setPrefs({
          format: next.format as ExportFormatId,
          plays: next.plays,
          quantize: next.quantize,
        })
      }
      fixedFps={fps}
      fixedFpsHint={S.exp.fixedFps}
      estimate={estimate}
      resetKey={resetKey}
      extra={
        prefs.format === 'video' ? (
          <Field label={S.exp.seconds} hint={S.exp.secondsHint}>
            <Select
              value={String(prefs.videoSeconds)}
              onValueChange={(v) => setPrefs({ videoSeconds: Number(v) })}
              options={VIDEO_SECONDS.map((sec) => ({
                value: String(sec),
                label: S.exp.secondsUnit(sec),
              }))}
            />
          </Field>
        ) : null
      }
      onExport={async (set, { signal, onProgress }) => {
        if (workNow().status !== 'ready') throw new Error(S.exp.needImage);
        const frames = await boiler.complete(signal);
        const p = prefsNow();
        return exportBoil({
          settings: settingsNow(),
          frames,
          format: set.format as ExportFormatId,
          plays: set.plays,
          quantize: set.quantize,
          videoSeconds: p.videoSeconds,
          signal,
          onProgress,
        });
      }}
    />
  );
}

export function PreviewColumn({ exportRef }: { exportRef?: Ref<ExportPanelHandle> }) {
  const geo = useWork((st) => st.geometry);
  const ready = useWork((st) => st.status === 'ready');
  const frames = useSettings((st) => st.data.params.frames);
  const fps = useSettings((st) => st.data.params.fps);
  const playback = usePlayback({ duration: frames / fps, loop: true });
  playbackControls.current = playback;
  const toast = useToast();
  return (
    <div className="flex flex-col gap-3">
      <WindowDrop
        accept="image/*"
        label={S.image.drop}
        hint={S.image.dropHint}
        onDrop={async (files) => {
          const f = files[0];
          if (!f) return;
          const r = await addImage(f, f.name);
          toast({ title: r.message, tone: r.ok ? (r.notSaved ? 'warning' : 'success') : 'danger' });
        }}
        onReject={() => toast({ title: S.image.rejected, tone: 'danger' })}
      />
      {ready && geo ? <BoilStage geo={geo} playback={playback} /> : <EmptyPreview />}
      <ExportArea geo={ready ? geo : null} exportRef={exportRef} />
    </div>
  );
}
