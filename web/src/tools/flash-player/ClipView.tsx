/** 錄好的一段：預覽、裁切框、播放列與匯出 */
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  animationFormats,
  ColorField,
  ExportPanel,
  type ExportSettings,
  Field,
  Stage,
  Transport,
  usePlayback,
  useWebpSupport,
} from '@/ui';
import { CropFrame } from '@/ui/CropFrame';
import { getReader, notify, setOwnCrop } from './actions';
import { type Clip, type Cut, cropOf, fpsChoices } from './clip';
import { exportClip, isPicture, type OutputFormat, PICTURE_FORMATS } from './exporter';
import { useSession } from './store';
import { S } from './strings';

export function backdropOf(s: {
  backdrop: string | null;
  meta: { backgroundColor: string | null } | null;
}): string {
  const own = s.meta?.backgroundColor;
  return s.backdrop ?? (own && /^#[0-9a-f]{6}$/i.test(own) ? own : '#ffffff');
}

function View({ clip, cut }: { clip: Clip; cut: Cut }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const count = cut.to - cut.from;
  const duration = count / clip.fps;
  const playback = usePlayback({ duration });
  const { clock, toggle } = playback;
  const exporting = useSession((s) => s.exporting);
  const webpSupported = useWebpSupport();

  /* 播放時一格一格畫；解開比較慢時只畫最新的那一格 */
  useEffect(() => {
    let alive = true;
    let drawn = -1;
    let busy = false;
    const draw = async () => {
      const g = canvas.current?.getContext('2d');
      const reader = getReader();
      if (!g || !reader || busy) return;
      busy = true;
      try {
        for (;;) {
          const i = cut.from + Math.min(count - 1, Math.floor(clock.time * clip.fps + 1e-3));
          if (!alive || i === drawn) break;
          const picture = await reader.frame(i);
          if (!alive) break;
          g.clearRect(0, 0, clip.width, clip.height);
          g.drawImage(picture, 0, 0);
          drawn = i;
        }
      } finally {
        busy = false;
      }
    };
    void draw();
    const stop = clock.subscribe(() => void draw());
    return () => {
      alive = false;
      stop();
    };
  }, [clip, clock, cut.from, count]);

  /* 有聲音時跟著播放 */
  usePreviewSound(clip, cut, playback);

  useEffect(() => {
    clipKeys.toggle = toggle;
    clipKeys.rewind = () => {
      playback.pause();
      playback.onTimeChange(0);
    };
    return () => {
      clipKeys.toggle = null;
      clipKeys.rewind = null;
    };
  });

  const box = cropOf(clip, cut);
  const own = cut.crop === 'own';
  const choices = useMemo(() => fpsChoices(clip.fps), [clip.fps]);
  const [settings, setSettings] = useState<ExportSettings>({
    format: 'apng',
    fps: clip.fps,
    plays: 0,
    scale: 1,
    quantize: false,
  });
  const format = settings.format as OutputFormat;
  /* GIF 最多 50：換格式時夾到選得到的最大值 */
  const usable = format === 'gif' ? choices.filter((n) => n <= 50) : choices;
  const fps = usable.includes(settings.fps) ? settings.fps : (usable.at(-1) ?? clip.fps);
  const backdrop = useSession(backdropOf);
  const flat = format === 'mp4';
  const formats = useMemo(
    () => [
      ...animationFormats(PICTURE_FORMATS, { webpSupported }),
      { id: 'mp4', ...S.formats.mp4, animated: true },
      { id: 'webm', ...S.formats.webm, animated: true },
      {
        id: 'wav',
        ...S.formats.wav,
        sized: false,
        disabled: !clip.audio,
        disabledReason: clip.audio ? undefined : S.noSound,
      },
    ],
    [webpSupported, clip.audio],
  );

  return (
    <>
      <Stage
        /* 裁切中看整張（框外變暗），其他時候只看留下的部分 */
        width={own ? clip.width : box.width}
        height={own ? clip.height : box.height}
        surface="plain"
        backgrounds={['checker', 'dark', 'light']}
        defaultBackground={{ kind: 'checker' }}
        fitUpscale
        aria-label={S.clipStage}
      >
        <canvas
          ref={canvas}
          width={clip.width}
          height={clip.height}
          className="absolute max-w-none"
          style={own ? { left: 0, top: 0 } : { left: -box.x, top: -box.y }}
          data-testid="clip-canvas"
        />
        {own ? (
          <CropFrame
            width={clip.width}
            height={clip.height}
            rect={box}
            axis="both"
            label={S.sizeNow(box.width, box.height)}
            aria-label={S.cropFrame}
            disabled={exporting}
            onMove={(r, phase) => {
              if (phase === 'move') setOwnCrop(r);
            }}
          />
        ) : null}
      </Stage>
      <Transport {...playback} fps={clip.fps} disabled={exporting} />
      <ExportPanel
        title={S.exportTitle}
        headerShortcut
        formats={formats}
        settings={{ ...settings, fps }}
        onSettingsChange={setSettings}
        fpsOptions={choices}
        scaleOptions={[1]}
        estimate={
          isPicture(format) && format !== 'png'
            ? {
                width: box.width,
                height: box.height,
                frames: Math.max(1, Math.round(duration * fps)),
                duration,
              }
            : null
        }
        resetKey={cut}
        extra={
          flat ? (
            <Field label={S.backdrop} hint={S.backdropHint}>
              <ColorField
                value={backdrop}
                onChange={(c) => useSession.setState({ backdrop: c })}
                disabled={exporting}
              />
            </Field>
          ) : null
        }
        onExport={async (set, ctx) => {
          const reader = getReader();
          if (!reader) throw new Error(S.exportFailed);
          playback.pause();
          useSession.setState({ exporting: true });
          try {
            return await exportClip(
              { reader, cut, settings: { ...set, fps }, stillTime: clock.time, backdrop },
              ctx,
            );
          } catch (e) {
            if (!ctx.signal.aborted)
              notify({
                title: S.exportFailed,
                description: e instanceof Error ? e.message : undefined,
                tone: 'danger',
              });
            throw e;
          } finally {
            useSession.setState({ exporting: false });
          }
        }}
      />
    </>
  );
}

/** 快捷鍵用：現在這一段的播放、回到開頭 */
export const clipKeys: { toggle: (() => void) | null; rewind: (() => void) | null } = {
  toggle: null,
  rewind: null,
};

function usePreviewSound(clip: Clip, cut: Cut, playback: ReturnType<typeof usePlayback>) {
  const { playing, clock } = playback;
  const { from, to } = cut;
  useEffect(() => {
    if (!playing || !clip.audio) return;
    const ctx = new AudioContext();
    const { sampleRate, channels } = clip.audio;
    const buffer = ctx.createBuffer(channels.length, channels[0]?.length ?? 1, sampleRate);
    channels.forEach((c, i) => {
      buffer.copyToChannel(c as Float32Array<ArrayBuffer>, i);
    });
    let node: AudioBufferSourceNode | null = null;
    let offset = 0;
    const start = (time: number) => {
      /* 剛開始播的那一瞬間，時間可能比 0 還小一點點 */
      const t = Math.max(0, time);
      node?.stop();
      node = ctx.createBufferSource();
      node.buffer = buffer;
      node.connect(ctx.destination);
      const left = (to - from) / clip.fps - t;
      if (left > 0) node.start(0, from / clip.fps + t, left);
      offset = t - ctx.currentTime;
    };
    start(clock.time);
    /* 循環、拖時間軸之後對回來 */
    const stop = clock.subscribe((t) => {
      if (Math.abs(t - (ctx.currentTime + offset)) > 0.15) start(t);
    });
    return () => {
      stop();
      void ctx.close();
    };
  }, [playing, clip, clock, from, to]);
}

export function ClipView() {
  const clip = useSession((s) => s.clip);
  const cut = useSession((s) => s.cut);
  return clip && cut ? <View key={clip.id} clip={clip} cut={cut} /> : null;
}
