/** 匯出（規格 1.6）：OBS 與瀏覽器用的 HTML、有聲音的影片 */
import type { PcmAudio } from '@/core/audio';
import { throwIfAborted } from '@/core/encode/cancel';
import { fileNameWithExt } from '@/core/files';
import { canvasToBlob, makeCanvas } from '@/core/image';
import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import { encodeAlphaWebm, encodeMovie, findAlphaWebmPlan, findMoviePlan } from '@/core/video';
import type { ExportContext, ExportOutput } from '@/ui';
import type { PictureClip } from '@/ui/PictureMotion';
import { hasHalf, type Pic } from './art';
import { pickMeter, readMeters, shaBase64, talkRules } from './core';
import { lookOf, motionOf, STAGE_SIZE, type TalkDoc } from './model';
import { mountTalk, paintTalk, type TalkConfig, talkCss } from './player';
import { S } from './strings';

/** 播放時不用比畫布大：縮到剛好，檔案才不會太大 */
function shrink(pic: Pic, w: number, h: number): Pic {
  const k = Math.min(1, w / pic.width, h / pic.height);
  if (k === 1 && pic instanceof HTMLCanvasElement) return pic;
  const c = makeCanvas(Math.round(pic.width * k), Math.round(pic.height * k)) as HTMLCanvasElement;
  const g = c.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(pic, 0, 0, c.width, c.height);
  return c;
}
const dataUrl = (blob: Blob): Promise<string> =>
  new Promise((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = () => no(new Error('圖片存不進網頁。'));
    r.readAsDataURL(blob);
  });
async function webpOrPng(c: HTMLCanvasElement): Promise<Blob> {
  const webp = await canvasToBlob(c, 'image/webp', 0.92).catch(() => null);
  return webp?.type === 'image/webp' ? webp : canvasToBlob(c, 'image/png');
}
/** 播放程式的設定；urls 換掉圖的網址 */
export function playConfig(
  d: TalkDoc,
  all: readonly (Pic | null)[][],
  urls: readonly string[][],
  { password = '', sound = '' } = {},
): TalkConfig {
  const [width, height] = STAGE_SIZE[d.stage];
  return {
    id: d.faces[0]!.id,
    title: d.title.trim(),
    width,
    height,
    motion: motionOf(d, hasHalf(all)),
    look: lookOf(d),
    faces: d.faces.map((f, i) => ({ name: f.name.trim(), pics: urls[i] ?? [] })),
    loudFace: d.faces.findIndex((f) => f.id === d.loudFace),
    obs: { ...d.obs, input: d.obs.input.trim(), password },
    sound,
  };
}
/** 每張圖的網址：編輯器用物件網址、匯出用 data URL；同一張只存一次 */
export async function picUrls(
  d: TalkDoc,
  all: readonly (Pic | null)[][],
  url: (b: Blob) => string | Promise<string> = dataUrl,
): Promise<string[][]> {
  const [w, h] = STAGE_SIZE[d.stage];
  const seen = new Map<Pic, Promise<string>>();
  const one = (p: Pic | null): Promise<string> => {
    if (!p) return Promise.resolve('');
    let hit = seen.get(p);
    if (!hit) {
      hit = (async () => url(await webpOrPng(shrink(p, w, h) as HTMLCanvasElement)))();
      seen.set(p, hit);
    }
    return hit;
  };
  return Promise.all(all.map((pics) => Promise.all(pics.map(one))));
}
export const htmlFileName = (d: TalkDoc): string => interactiveFileName(S.name, d.title);
export async function buildHtml(
  d: TalkDoc,
  all: readonly (Pic | null)[][],
  password: string,
): Promise<InteractiveHtml> {
  return mountedHtml({
    name: S.name,
    prefix: 'ts',
    title: d.title,
    /* OBS 裡要透明；一般瀏覽器的底色由播放程式決定 */
    page: 'html,body{margin:0;background:transparent}body{box-sizing:border-box;min-height:100vh;padding:12px}',
    css: talkCss,
    mount: mountTalk,
    config: playConfig(d, all, await picUrls(d, all), { password }),
    libs: {
      rules: talkRules,
      paint: paintTalk,
      sha: shaBase64,
      meters: readMeters,
      pick: pickMeter,
    },
  });
}

/** 有聲音的影片：MP4（有底色）或透明的 WebM */
export async function exportMovie(
  clip: PictureClip,
  sound: { pcm: PcmAudio; start: number } | null,
  set: { format: string; fps: number; name: string },
  { signal, onProgress }: ExportContext,
): Promise<ExportOutput> {
  const shape = { width: clip.width, height: clip.height, fps: set.fps };
  const frameCount = Math.max(2, Math.round(clip.duration * set.fps));
  const canvas = document.createElement('canvas');
  canvas.width = clip.width;
  canvas.height = clip.height;
  const g = canvas.getContext('2d', { willReadFrequently: set.format === 'webm' });
  if (!g) throw new Error('這個瀏覽器沒辦法建立畫布。');
  const common = {
    ...shape,
    frameCount,
    signal,
    keyFrameInterval: set.fps * 2,
    audio: sound ? { pcm: sound.pcm, start: sound.start, end: sound.start + clip.duration } : null,
    renderFrame: (i: number) => {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, canvas.width, canvas.height);
      clip.render!(g, i / set.fps);
      return canvas;
    },
    onProgress: (done: number, total: number) => onProgress(done / total),
  };
  const done = (blob: Blob, ext: string): ExportOutput => ({
    blob,
    fileName: fileNameWithExt(set.name, ext, { fallback: S.name }),
    width: clip.width,
    height: clip.height,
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
