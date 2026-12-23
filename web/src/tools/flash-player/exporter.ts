/** 把剪好的一段存成檔案。動圖與圖片用 core/timeline，影片用 core/video，聲音是 WAV。 */
import { wavBlob } from '@/core/audio';
import { throwIfAborted } from '@/core/encode/cancel';
import { type AnimationExportFormat, exportAnimation } from '@/core/timeline';
import { encodeAlphaWebm, encodeMovie, findAlphaWebmPlan, findMoviePlan } from '@/core/video';
import type { ExportContext, ExportOutput, ExportSettings } from '@/ui';
import { type ClipReader, type Cut, clipSource, cropOf, cutAudio } from './clip';
import { S } from './strings';

export const PICTURE_FORMATS = [
  'apng',
  'webp',
  'gif',
  'png',
  'zip',
] as const satisfies readonly AnimationExportFormat[];
export type OutputFormat = (typeof PICTURE_FORMATS)[number] | 'mp4' | 'webm' | 'wav';
export const isPicture = (f: string): f is (typeof PICTURE_FORMATS)[number] =>
  (PICTURE_FORMATS as readonly string[]).includes(f);

/** 影片的寬高要是偶數：單數時少一排 */
export const evenSize = (width: number, height: number) => ({
  width: Math.max(2, width - (width % 2)),
  height: Math.max(2, height - (height % 2)),
});

export interface ExportJob {
  reader: ClipReader;
  cut: Cut;
  settings: ExportSettings;
  /** PNG 存第幾秒的畫面 */
  stillTime: number;
  /** 影片的底色 */
  backdrop: string;
}

export async function exportClip(
  { reader, cut, settings, stillTime, backdrop }: ExportJob,
  { signal, onProgress }: ExportContext,
): Promise<ExportOutput> {
  const { clip } = reader;
  const { format, fps } = settings;
  const seconds = (cut.to - cut.from) / clip.fps;
  if (isPicture(format)) {
    const r = await exportAnimation(clipSource(reader, cut, stillTime), {
      format,
      fps,
      plays: settings.plays,
      quantize: settings.quantize,
      fileName: clip.name,
      signal,
      onProgress,
    });
    return {
      blob: r.blob,
      fileName: r.fileName,
      width: r.width,
      height: r.height,
      ...(format === 'png' ? {} : { frames: r.frames, duration: r.duration }),
    };
  }
  const pcm = cutAudio(clip, cut);
  if (format === 'wav') {
    if (!pcm) throw new Error(S.noSound);
    return { blob: wavBlob(pcm), fileName: `${clip.name}.wav`, duration: seconds };
  }

  const box = cropOf(clip, cut);
  const { width, height } = evenSize(box.width, box.height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d', { willReadFrequently: format === 'webm' });
  if (!g) throw new Error(S.tooBigVideo);
  const options = {
    width,
    height,
    fps,
    frameCount: Math.max(1, Math.round(seconds * fps)),
    keyFrameInterval: fps * 2,
    signal,
    audio: pcm && { pcm },
    renderFrame: async (i: number) => {
      const at = Math.min(cut.to - 1, cut.from + Math.floor((i / fps) * clip.fps + 1e-3));
      const picture = await reader.frame(at);
      g.clearRect(0, 0, width, height);
      if (format === 'mp4') {
        g.fillStyle = backdrop;
        g.fillRect(0, 0, width, height);
      }
      g.drawImage(picture, -box.x, -box.y);
      return canvas;
    },
    onProgress: (done: number, total: number) => onProgress(done / total),
  };
  let blob: Blob;
  if (format === 'mp4') {
    const plan = await findMoviePlan({
      width,
      height,
      fps,
      audio: pcm && { sampleRate: pcm.sampleRate },
      videoCodecs: ['avc1', 'vp09'],
      profiles: ['high', 'main', 'baseline'],
    });
    throwIfAborted(signal);
    if (!plan) throw new Error(S.noVideo);
    blob = await encodeMovie({ ...options, plan });
  } else {
    const plan = await findAlphaWebmPlan({ width, height, fps, audio: !!pcm });
    throwIfAborted(signal);
    if (!plan) throw new Error(S.noVideo);
    blob = await encodeAlphaWebm({ ...options, plan });
  }
  return {
    blob,
    fileName: `${clip.name}.${format}`,
    width,
    height,
    frames: options.frameCount,
    duration: seconds,
  };
}
