/**
 * 會動的圖（PictureClip）＋聲音 → 影片（2026-12-24 從說話立繪搬來共用）：MP4，或背景透明的 WebM。
 * 瀏覽器不能編碼時丟出可以直接顯示的中文訊息。
 */
import type { PcmAudio } from '@/core/audio';
import { throwIfAborted } from '@/core/encode/cancel';
import { fileNameWithExt } from '@/core/files';
import { encodeAlphaWebm, encodeMovie, findAlphaWebmPlan, findMoviePlan } from '@/core/video';
import type { ExportContext, ExportOutput } from './ExportPanel';
import { clipSource, type PictureClip } from './PictureMotion';

export async function exportClipMovie(
  clip: PictureClip,
  sound: { pcm: PcmAudio; start: number } | null,
  /** format：'mp4'（有底色）或 'webm'（透明）；fallback 是標題空白時的檔名 */
  set: {
    format: string;
    fps: number;
    name: string;
    fallback: string;
    scale?: number;
    /** 畫每一格之前先等它（背景是影片時，在這裡跳到那一刻） */
    before?: (t: number, signal?: AbortSignal) => Promise<void>;
  },
  { signal, onProgress }: ExportContext,
): Promise<ExportOutput> {
  const scale = set.scale ?? 1;
  /* 影片的長寬要是偶數 */
  const even = (v: number) => 2 * Math.round((v * scale) / 2);
  const shape = { width: even(clip.width), height: even(clip.height), fps: set.fps };
  const frameCount = Math.max(2, Math.round(clip.duration * set.fps));
  const canvas = document.createElement('canvas');
  canvas.width = shape.width;
  canvas.height = shape.height;
  const g = canvas.getContext('2d', { willReadFrequently: set.format === 'webm' });
  if (!g) throw new Error('這個瀏覽器沒辦法建立畫布。');
  const source = clipSource(clip);
  const common = {
    ...shape,
    frameCount,
    signal,
    keyFrameInterval: set.fps * 2,
    audio: sound ? { pcm: sound.pcm, start: sound.start, end: sound.start + clip.duration } : null,
    renderFrame: async (i: number) => {
      await set.before?.(i / set.fps, signal);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.setTransform(scale, 0, 0, scale, 0, 0);
      source.render(g, i / set.fps);
      return canvas;
    },
    onProgress: (done: number, total: number) => onProgress(done / total),
  };
  const done = (blob: Blob, ext: string): ExportOutput => ({
    blob,
    fileName: fileNameWithExt(set.name, ext, { fallback: set.fallback }),
    width: shape.width,
    height: shape.height,
    frames: frameCount,
    duration: frameCount / set.fps,
  });
  if (set.format === 'webm') {
    const plan = await findAlphaWebmPlan({ ...shape, audio: !!sound }).catch(() => null);
    if (!plan) throw new Error('這個瀏覽器不能存透明的 WebM，請改用 MP4，或換成 Chrome、Edge。');
    throwIfAborted(signal);
    return done(await encodeAlphaWebm({ ...common, plan }), 'webm');
  }
  const plan = await findMoviePlan({
    ...shape,
    bitrate: 8_000_000,
    audio: sound ? { sampleRate: sound.pcm.sampleRate } : null,
    videoCodecs: ['avc1', 'vp09'],
    profiles: ['high', 'main', 'baseline'],
  }).catch(() => null);
  if (!plan) throw new Error('這個瀏覽器不能存 MP4，請換成 Chrome 或 Edge。');
  throwIfAborted(signal);
  return done(await encodeMovie({ ...common, plan }), plan.extension);
}
