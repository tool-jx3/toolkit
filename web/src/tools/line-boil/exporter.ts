/**
 * 匯出（規格 3.6）：畫好的每一張交給本站共用的編碼器。
 *
 * - GIF、APNG、WebP、連番 PNG（ZIP）：`@/core/timeline` 的 exportAnimation（每一張停 1 ÷ 每秒張數 秒、循環；Worker 編碼）。
 *   背景不透明時先鋪背景色。
 * - 影片：照影片長度一直循環（張數 × 每秒張數）；`@/core/video` 先試 H.264 的 MP4，不行時 VP9／VP8 的 WebM。
 *   沒有透明：透明時鋪紙色。寬高是奇數時切掉最右、最下一排（H.264 要偶數）。
 * - 精靈圖：所有張由左到右排成一張 PNG（`@/core/encode` 的 encodePngAsync）。
 */

import { encodePngAsync } from '@/core/encode';
import { abortError, throwIfAborted } from '@/core/encode/cancel';
import { safeFileName } from '@/core/files';
import { type AnimationSource, exportAnimation } from '@/core/timeline';
import {
  type AlphaWebmPlan,
  encodeAlphaWebm,
  encodeMovie,
  findAlphaWebmPlan,
  findMoviePlan,
  type MoviePlan,
  VideoEncodeError,
} from '@/core/video';
import type { ExportOutput, ExportSettings } from '@/ui';
import type { BoiledFrame } from './boiler';
import { backdropRgb, frameAt, type Settings, videoBackdrop } from './model';
import type { ExportFormatId } from './store';
import { S } from './strings';

export interface ExportJob {
  settings: Settings;
  frames: readonly BoiledFrame[];
  format: ExportFormatId;
  plays: number;
  quantize: boolean;
  videoSeconds: number;
  signal: AbortSignal;
  onProgress: (ratio: number, label?: string) => void;
}

/** 檔名的主體：原圖的名字＋「線條抖動」 */
export function baseNameFor(s: Settings): string {
  const name = s.image?.name?.trim() || S.image.sampleName;
  return safeFileName(`${name}_${S.exp.baseName}`);
}

/** 動圖的來源：t 秒畫第幾張（循環） */
export function frameSource(s: Settings, frames: readonly BoiledFrame[]): AnimationSource {
  const { width, height } = frames[0];
  const p = s.params;
  return {
    width,
    height,
    duration: frames.length / p.fps,
    loop: true,
    render(ctx, t) {
      ctx.drawImage(frames[frameAt(t, { frames: frames.length, fps: p.fps })].canvas, 0, 0);
    },
  };
}

/** 影片能怎麼編（MP4 → WebM → 不能；同一個大小與每秒張數只查一次） */
export type VideoRoute =
  | { kind: 'mp4'; plan: MoviePlan }
  | { kind: 'webm'; plan: AlphaWebmPlan }
  | { kind: 'none' };

const routes = new Map<string, Promise<VideoRoute>>();

export function videoRoute(width: number, height: number, fps: number): Promise<VideoRoute> {
  const key = `${width}x${height}@${fps}`;
  let p = routes.get(key);
  if (!p) {
    p = (async (): Promise<VideoRoute> => {
      const mp4 = await findMoviePlan({
        width,
        height,
        fps,
        audio: null,
        videoCodecs: ['avc1'],
        profiles: ['high', 'main', 'baseline'],
      }).catch(() => null);
      if (mp4) return { kind: 'mp4', plan: mp4 };
      const webm = await findAlphaWebmPlan({ width, height, fps, opaque: true }).catch(() => null);
      return webm ? { kind: 'webm', plan: webm } : { kind: 'none' };
    })();
    routes.set(key, p);
  }
  return p;
}

/** 影片的大小：寬高取偶數（至少 2） */
export const evenSize = (w: number, h: number) => ({
  width: Math.max(2, w - (w % 2)),
  height: Math.max(2, h - (h % 2)),
});

async function exportVideo(job: ExportJob): Promise<ExportOutput> {
  const { settings: s, frames, signal } = job;
  const fps = s.params.fps;
  const { width, height } = evenSize(frames[0].width, frames[0].height);
  const route = await videoRoute(width, height, fps);
  throwIfAborted(signal);
  if (route.kind === 'none') throw new Error(S.exp.noVideo);
  const total = Math.max(2, Math.round(job.videoSeconds * fps));
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d', { willReadFrequently: route.kind === 'webm' });
  if (!ctx) throw new Error('無法建立畫布');
  const bg = videoBackdrop(s);
  const options = {
    width,
    height,
    fps,
    frameCount: total,
    renderFrame: (i: number) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(frames[i % frames.length].canvas, 0, 0);
      return c;
    },
    signal,
    keyFrameInterval: fps,
    audio: null,
    onProgress: (done: number, n: number) => job.onProgress(done / n),
  };
  let blob: Blob;
  try {
    blob =
      route.kind === 'mp4'
        ? await encodeMovie({ ...options, plan: route.plan })
        : await encodeAlphaWebm({ ...options, plan: route.plan });
  } catch (e) {
    if (e instanceof VideoEncodeError && (e.code === 'encoder' || e.code === 'unsupported'))
      throw new Error(S.exp.videoFailed);
    throw e;
  }
  const ext = route.kind;
  return {
    blob,
    fileName: `${baseNameFor(s)}_${S.exp.secondsUnit(job.videoSeconds).replace(' ', '')}.${ext}`,
    width,
    height,
    frames: total,
    duration: total / fps,
    details: [
      { label: S.exp.details.frames, value: S.exp.details.framesValue(frames.length, fps) },
      { label: S.exp.details.seconds, value: S.exp.secondsUnit(job.videoSeconds) },
    ],
  };
}

async function exportSheet(job: ExportJob): Promise<ExportOutput> {
  const { settings: s, frames, signal } = job;
  const { width: fw, height } = frames[0];
  const width = fw * frames.length;
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('無法建立畫布');
  const bg = backdropRgb(s);
  if (bg) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
  }
  for (let i = 0; i < frames.length; i++) ctx.drawImage(frames[i].canvas, i * fw, 0);
  job.onProgress(0.3);
  const rgba = ctx.getImageData(0, 0, width, height).data;
  const bytes = await encodePngAsync(rgba, width, height);
  if (signal.aborted) throw abortError();
  job.onProgress(1);
  return {
    blob: new Blob([bytes], { type: 'image/png' }),
    fileName: `${safeFileName(`${s.image?.name?.trim() || S.image.sampleName}_${S.exp.sheetName}`)}_${frames.length}.png`,
    width,
    height,
    details: [
      { label: S.exp.details.layout, value: S.exp.details.layoutValue(frames.length, fw) },
      {
        label: S.exp.details.frames,
        value: S.exp.details.framesValue(frames.length, s.params.fps),
      },
    ],
  };
}

export async function exportBoil(job: ExportJob): Promise<ExportOutput> {
  const { settings: s, frames, format } = job;
  if (!frames.length) throw new Error(S.exp.needImage);
  if (format === 'video') return exportVideo(job);
  if (format === 'sheet') return exportSheet(job);
  const fps = s.params.fps;
  const base = baseNameFor(s);
  const r = await exportAnimation(frameSource(s, frames), {
    format,
    fps,
    plays: job.plays,
    scale: 1,
    quantize: job.quantize,
    background: backdropRgb(s),
    fileName: format === 'zip' ? `${base}_${frames.length}` : base,
    sequenceBaseName: base,
    sequenceInfo: S.exp.zipInfo(frames.length, fps, frames[0].width, frames[0].height),
    signal: job.signal,
    onProgress: job.onProgress,
  });
  return {
    blob: r.blob,
    fileName: r.fileName,
    width: r.width,
    height: r.height,
    frames: r.frames,
    storedFrames: r.storedFrames,
    duration: r.frames / fps,
    details: [
      { label: S.exp.details.frames, value: S.exp.details.framesValue(frames.length, fps) },
    ],
  };
}

/** ExportPanel 的設定 → 匯出的格式 */
export const formatOf = (s: ExportSettings): ExportFormatId => s.format as ExportFormatId;
