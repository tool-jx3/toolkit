/**
 * 會動的向量圖（2026-12-23，通靈板、新聞畫面、旗幟共用）：預覽加播放列、匯出 GIF／WebP／APNG 與一張 PNG。
 * 動畫是「給時間、回傳一張圖」的函式 `frame(t)`（`@/core/vector` 的 Picture），同樣的時間一定畫出同樣的圖。
 */
import { type ReactNode, useCallback, useMemo, useRef, useState } from 'react';
import type { CutinTry } from '@/ccfolia/cutins';
import { safeFileName } from '@/core/files';
import { type AnimationExportFormat, type AnimationSource, exportAnimation } from '@/core/timeline';
import { drawPicture, type Picture, pictureBlob } from '@/core/vector';
import { facesReady } from '@/core/vector/faces';
import { type ExportOutput, ExportPanel, type ExportSettings, useWebpSupport } from './ExportPanel';
import { Field } from './Field';
import { Select } from './Select';
import { Stage, type StageProps } from './Stage';
import { Transport } from './Transport';
import { useShownFaces } from './usePictureFaces';
import { type Playback, usePlayback, usePlaybackFrame } from './usePlayback';

export interface PictureClip {
  width: number;
  height: number;
  /** 秒 */
  duration: number;
  /** 首尾接得起來 */
  loop: boolean;
  frame: (t: number) => Picture;
  /** 換掉畫法（旗幟的飄動要改像素） */
  render?: (ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, t: number) => void;
  /** 每一格都很費力（後製）：預覽畫小一點，播放才順；匯出不變 */
  heavy?: boolean;
}

/** 平均取幾格（看用到哪些字型、先載好字） */
function* clipSamples(clip: PictureClip, n: number): Generator<Picture> {
  for (let i = 0; i < n; i++) yield clip.frame((clip.duration * (i + 0.5)) / n);
}

const MAX_PREVIEW = 1600;
const MAX_HEAVY_PREVIEW = 960;

export function PictureMotionStage({
  clip,
  label,
  testId,
  playback,
  transport = true,
  speed = false,
  children,
  ...stage
}: {
  clip: PictureClip;
  label: string;
  testId?: string;
  playback: Playback;
  /** 下面的播放列（停住編輯時關掉） */
  transport?: boolean;
  /** 播放列多一格「速度」：只影響預覽，匯出不變 */
  speed?: boolean;
  /** 疊在畫面上的操作層（座標是圖的原始尺寸） */
  children?: ReactNode;
} & Partial<Omit<StageProps, 'width' | 'height' | 'children'>>) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const max = clip.heavy ? MAX_HEAVY_PREVIEW : MAX_PREVIEW;
  const k = Math.min(1, max / Math.max(clip.width, clip.height));
  const faces = useShownFaces(() => clipSamples(clip, 6), clip);
  // biome-ignore lint/correctness/useExhaustiveDependencies: 換字型、字載好時要重畫
  const draw = useCallback(
    (t: number) => {
      const ctx = canvas.current?.getContext('2d');
      if (!ctx) return;
      if (clip.render) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        ctx.setTransform(k, 0, 0, k, 0, 0);
        clip.render(ctx, t);
      } else drawPicture(ctx, clip.frame(t), k);
    },
    [clip, k, faces],
  );
  usePlaybackFrame(playback.clock, draw, { layout: true });
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Stage {...stage} width={clip.width} height={clip.height} aria-label={label}>
        <canvas
          ref={canvas}
          width={Math.round(clip.width * k)}
          height={Math.round(clip.height * k)}
          data-testid={testId}
          className="block size-full"
        />
        {children}
      </Stage>
      {transport ? (
        <Transport
          {...playback}
          {...(speed
            ? { onRateChange: playback.setRate, rateRange: [0.25, 2], rateStep: 0.25 }
            : {})}
        />
      ) : null}
    </div>
  );
}

/** loopGap：預覽每輪播完先停在最後一格幾秒（只播一次的動畫用） */
export const useClipPlayback = (clip: PictureClip, loopGap = 0): Playback =>
  usePlayback({ duration: clip.duration, loopGap });

/** 圖元的動畫 → 匯出用的來源（drawPicture 會自己清空、設變換，所以先記下外面的縮放） */
export function clipSource(clip: PictureClip): AnimationSource {
  return {
    width: clip.width,
    height: clip.height,
    duration: clip.duration,
    loop: clip.loop,
    render(ctx, t) {
      if (clip.render) clip.render(ctx, t);
      else drawPicture(ctx, clip.frame(t), ctx.getTransform().a);
    },
  };
}

const FORMATS = [
  { id: 'gif', label: 'GIF', description: '哪裡都能貼；最多 256 色。', animated: true },
  { id: 'webp', label: 'WebP', description: '檔案小、顏色完整；CCFOLIA 可以用。', animated: true },
  { id: 'apng', label: 'APNG', description: '最清楚，檔案最大。', animated: true },
  { id: 'png', label: 'PNG', description: '現在停住的這一格，不會動。', animated: false },
  {
    id: 'zip',
    label: '連番 PNG',
    description: '每一格一張透明的 PNG，打包成 ZIP，給影片剪輯軟體用。',
    animated: true,
  },
] as const;
/** APNG 可以減色時，大小的關係反過來：減到 256 色的 APNG 通常比 WebP 小 */
const WITH_COLORS: Record<string, string> = {
  webp: '顏色完整；光暈、煙霧多的時候檔案會比 APNG 大。',
  apng: '透明的邊緣最乾淨；減到 256 色時檔案也不大。CCFOLIA 可以用。',
};

/** 放不進上限時依序放棄的東西：先減色（或收透明度），再減格數，最後才縮小 */
export function shrinkTries(
  s: Pick<ExportSettings, 'format' | 'fps' | 'scale' | 'colors'>,
  quality?: number,
): CutinTry[] {
  const base: CutinTry = {
    scale: s.scale,
    fps: s.fps,
    colors: s.colors ?? 0,
    quality: quality ?? 1,
  };
  const less: Partial<CutinTry>[] =
    s.format === 'apng'
      ? [256, 128, 64].filter((c) => !base.colors || c < base.colors).map((colors) => ({ colors }))
      : s.format === 'webp'
        ? [
            { alpha: 16, quality: Math.min(quality ?? 1, 0.8) },
            { alpha: 12, quality: 0.6 },
          ]
        : [];
  const list = [base, ...less.map((v) => ({ ...base, ...v }))];
  const last = list[list.length - 1] ?? base;
  const fps = [15, 12, 10].filter((v) => v < s.fps);
  list.push(...fps.map((v) => ({ ...last, fps: v })));
  const slow = fps[fps.length - 1] ?? s.fps;
  /* 縮小時格數留多一點，動作才順 */
  const smooth = fps[0] ?? s.fps;
  for (const k of [0.85, 0.7, 0.55, 0.42, 0.32, 0.24])
    list.push({ ...last, fps: k > 0.5 ? smooth : slow, scale: s.scale * k });
  return list;
}
const byteLabel = (v: number) => (v ? `${v / 1_000_000} MB` : '不限');

export function PictureMotionExport({
  clip,
  name,
  playback,
  fps = 15,
  format = 'gif',
  plays = 0,
  fixedPlays,
  colorOptions,
  webpQuality,
  fpsOptions = [10, 15, 20, 30],
  scaleOptions = [0.5, 0.75, 1, 1.5, 2],
  sequence = false,
  maxBytesOptions,
  parts,
}: {
  clip: PictureClip;
  name: string;
  playback: Playback;
  fps?: number;
  /** 一開始選哪一種（透明的動畫用 webp；瀏覽器不支援時改 apng） */
  format?: 'gif' | 'webp' | 'apng';
  /** 一開始選播幾次（0＝一直循環） */
  plays?: number;
  /** 播幾次由工具的設定決定（0＝一直循環）：不管上面的 plays */
  fixedPlays?: number;
  /** APNG 的色數選單（0＝全彩）；不給時一律全彩 */
  colorOptions?: readonly number[];
  /** WebP 的品質 0～1；不給時無損 */
  webpQuality?: number;
  /** 可以選的影格率；只有一種時就用那一種（一格一格的定格動畫不必多存重複的格子） */
  fpsOptions?: readonly number[];
  /** 可以選的倍率（像素畫只給整數倍，點才不會糊） */
  scaleOptions?: readonly number[];
  /** 多一種「連番 PNG」（ZIP），給影片剪輯軟體用 */
  sequence?: boolean;
  /** 「檔案上限」的選單（位元組，0＝不限）：超過時自動減色、減格數、縮小到放得進去 */
  maxBytesOptions?: readonly number[];
  /** 分開存：每一份各一個檔案，可以逐一下載或打包成 ZIP；不給時存 clip 一個檔案 */
  parts?: readonly { name: string; clip: PictureClip }[];
}) {
  const webp = useWebpSupport();
  const [chosen, setSettings] = useState({
    format: format === 'webp' && !webp ? 'apng' : (format as string),
    fps,
    plays,
    scale: 1,
    quantize: false,
    ...(colorOptions ? { colors: colorOptions[0] } : {}),
  } as ExportSettings);
  const settings = fpsOptions.includes(chosen.fps)
    ? chosen
    : { ...chosen, fps: fpsOptions[0] ?? fps };
  const [maxBytes, setMaxBytes] = useState(maxBytesOptions?.[0] ?? 0);
  const capped = maxBytes > 0 && ['gif', 'webp', 'apng'].includes(settings.format);
  const formats = useMemo(
    () =>
      FORMATS.filter((f) => sequence || f.id !== 'zip').map((f) => ({
        ...f,
        ...(colorOptions && WITH_COLORS[f.id] ? { description: WITH_COLORS[f.id] } : {}),
        supportsColors: f.id === 'apng' && !!colorOptions,
        disabled: f.id === 'webp' && !webp,
        disabledReason: f.id === 'webp' && !webp ? '這個瀏覽器不支援輸出 WebP。' : undefined,
      })),
    [webp, sequence, colorOptions],
  );
  return (
    <ExportPanel
      colorOptions={colorOptions}
      formats={formats}
      baseSize={{ width: clip.width, height: clip.height }}
      fpsOptions={fpsOptions}
      scaleOptions={scaleOptions}
      settings={settings}
      onSettingsChange={setSettings}
      resetKey={parts ?? clip}
      headerShortcut
      limit={capped ? { bytes: maxBytes, label: '檔案上限' } : null}
      extra={
        maxBytesOptions && (
          <Field label="檔案上限" hint="超過時自動減色、減少格數，再不行才縮小。">
            <Select
              value={String(maxBytes)}
              onValueChange={(v) => setMaxBytes(Number(v))}
              options={maxBytesOptions.map((v) => ({ value: String(v), label: byteLabel(v) }))}
            />
          </Field>
        )
      }
      onExport={async (s, { signal, onProgress }) => {
        const save = async (
          clip: PictureClip,
          base: string,
          onProgress: (ratio: number) => void,
        ): Promise<ExportOutput> => {
          await facesReady(() => clipSamples(clip, 24));
          if (s.format === 'png') {
            const t = playback.clock.time;
            if (clip.render) {
              const canvas = document.createElement('canvas');
              canvas.width = Math.round(clip.width * s.scale);
              canvas.height = Math.round(clip.height * s.scale);
              const ctx = canvas.getContext('2d');
              if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
              ctx.scale(s.scale, s.scale);
              clip.render(ctx, t);
              const blob = await new Promise<Blob>((ok, no) =>
                canvas.toBlob((b) => (b ? ok(b) : no(new Error('存不成 PNG。'))), 'image/png'),
              );
              return { blob, fileName: `${base}.png`, width: canvas.width, height: canvas.height };
            }
            return {
              ...(await pictureBlob(clip.frame(t), 'png', s.scale)),
              fileName: `${base}.png`,
            };
          }
          if (capped) {
            const { fitCutin } = await import('@/ccfolia/cutins');
            const f = await fitCutin(clipSource(clip), {
              title: base,
              format: s.format as 'gif' | 'webp' | 'apng',
              tries: shrinkTries(s, webpQuality),
              maxBytes,
              plays: fixedPlays ?? s.plays,
              signal,
              onProgress,
            });
            const less = [
              s.format === 'apng' && f.by.colors !== (s.colors ?? 0) && `${f.by.colors} 色`,
              f.by.fps !== s.fps && `每秒 ${f.by.fps} 格`,
              f.by.scale !== s.scale && `縮成 ${Math.round((f.by.scale / s.scale) * 100)}%`,
              !!f.by.alpha && '半透明簡化',
            ].filter(Boolean);
            return {
              blob: f.blob,
              fileName: `${base}.${f.ext}`,
              width: f.width,
              height: f.height,
              frames: Math.max(1, Math.round(clip.duration * f.by.fps)),
              duration: clip.duration,
              ...(less.length ? { details: [{ label: '自動調整', value: less.join('、') }] } : {}),
            };
          }
          const r = await exportAnimation(clipSource(clip), {
            format: s.format as AnimationExportFormat,
            fps: s.fps,
            plays: fixedPlays ?? s.plays,
            ...(colorOptions ? { colors: s.colors ?? 0 } : {}),
            ...(webpQuality === undefined ? {} : { webpQuality }),
            scale: s.scale,
            fileName: base,
            signal,
            onProgress,
          });
          return {
            blob: r.blob,
            fileName: r.fileName,
            width: r.width,
            height: r.height,
            frames: r.frames,
            duration: r.duration,
          };
        };
        const base = safeFileName(name);
        if (!parts) return save(clip, base, onProgress);
        const files: ExportOutput[] = [];
        for (const [i, part] of parts.entries())
          files.push(
            await save(part.clip, safeFileName(part.name), (v) =>
              onProgress((i + v) / parts.length, `第 ${i + 1}／${parts.length} 份`),
            ),
          );
        return { files, zipName: base };
      }}
    />
  );
}
