/**
 * 匯出（規格 3.6～3.8）：PNG（預覽「錄影帶」目前的那一格；寬 640／1280〔預設〕／1920）；
 * GIF、APNG、WebP（每格 90 ms；預設 24 格，2026-11-05 起依長度、場景、開場、收尾決定，字幕逐字打出）。
 * 先等字型載好再畫；動畫逐格畫好交給共用的編碼器（Web Worker）。GIF 鋪黑底（四角黑色，同原作）、64 色（可以選 128、256）、不抖色。
 */

import { createEncoder, type EncoderSpec } from '@/core/encode';
import { abortError as aborted } from '@/core/encode/cancel';
import { canvasToBlob, makeCanvas } from '@/core/image';
import { WorkerFailedError } from '@/core/worker';
import type { ExportOutput } from '@/ui';
import type { Shot } from './camera';
import { digitalFrameAt } from './digital';
import { type DigitalCamera, openDigitalCamera } from './digitalClient';
import { waitFonts } from './fonts';
import { crtActive, fieldScanOn, ntscParams } from './look';
import { LOOP_DRAFT_DEPTH, layerTime, loopDepth, loopSteps } from './loop';
import {
  type AnimFrameInfo,
  type AnimPlan,
  animFrameInfo,
  animPlan,
  animSize,
  animText,
  DEFAULT_PNG_SIZE,
  type ExportFormat,
  exportFileName,
  fieldScanRows,
  frameText,
  GIF_COLORS,
  GIF_DELAY_CS,
  GIF_STEP,
  gifFrameTime,
  heightFor,
  masterWidthFor,
  pngSize,
  type Size,
  stampLines,
  type VhsState,
} from './model';
import {
  type AnyCanvas,
  type ComposeLook,
  type Ctx,
  type FrameParams,
  type Master,
  ntscFrameAt,
  placePhoto,
  VhsRenderer,
} from './render';
import { S } from './strings';
import { nextTask } from './tasks';

export interface ExportJob {
  format: ExportFormat;
  /** 動畫大小：0 小、1 中、2 大 */
  animSize: number;
  /** 播放次數（0＝無限循環） */
  plays: number;
  /** APNG 減色 */
  quantize: boolean;
  /** PNG：預覽「錄影帶」的時間（這一格的 t） */
  tapeTime: number;
  /** PNG 的大小（PNG_WIDTHS 的第幾個；不給＝1280） */
  pngSize?: number;
  /** GIF 的色數（不給＝64） */
  gifColors?: number;
}

/** WebP 的品質（有損） */
export const WEBP_QUALITY = 0.9;

const ctx2d = (c: AnyCanvas): Ctx => {
  const ctx = c.getContext('2d') as Ctx | null;
  if (!ctx) throw new Error('無法建立畫布');
  return ctx;
};

/** 取消時立刻結束等待（編碼器的 Worker 被結束後，還在等的呼叫不會自己結束） */
function abortable<T>(p: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) return Promise.reject(aborted());
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(aborted());
    signal.addEventListener('abort', onAbort, { once: true });
    p.then(
      (v) => {
        signal.removeEventListener('abort', onAbort);
        resolve(v);
      },
      (e) => {
        signal.removeEventListener('abort', onAbort);
        reject(e);
      },
    );
  });
}

/** 輸出的大小 */
export function outputSize(
  s: Pick<VhsState, 'aspect'>,
  job: Pick<ExportJob, 'format' | 'animSize' | 'pngSize'>,
): Size {
  return job.format === 'png'
    ? pngSize(s.aspect, job.pngSize ?? DEFAULT_PNG_SIZE)
    : animSize(s.aspect, job.animSize);
}

/** 照片層的調色與反轉 */
export const composeLook = (s: VhsState): ComposeLook => ({
  tone: s.picture.tone,
  brightness: s.picture.brightness,
  saturation: s.picture.saturation,
  flip: s.flip,
});

/**
 * 照片層（沒有照片時 null）；res＝合成寬度。t＝時間（數位攝影開著時，每一格的照片層不同；關著時和時間無關）。
 */
export function masterFor(
  r: VhsRenderer,
  s: VhsState,
  photo: CanvasImageSource | null,
  res: number,
  t = 0,
): Master | null {
  if (!photo || !s.photo) return null;
  const shot = s.digital.on
    ? r.digitalShot(photo, s.photo, s.view, s.aspect, s.flip, s.digital, t)
    : null;
  return r.compose(photo, s.photo, s.view, s.aspect, res, composeLook(s), shot);
}

/** 一格要用的照片：原檔與合成寬度；master(t) 回傳那個時間的照片層（預覽另外有快取） */
export interface FrameSource {
  photo: CanvasImageSource | null;
  res: number;
  master: (t: number) => Master | null;
  /** 預覽播放中（NTSC 訊號以一半的解析度算；暫停的預覽、匯出不用） */
  draft?: boolean;
}

export const frameSource = (
  r: VhsRenderer,
  s: VhsState,
  photo: CanvasImageSource | null,
  res: number,
): FrameSource => ({ photo, res, master: (t) => masterFor(r, s, photo, res, t) });

/** 一格的畫法裡不隨時間變的設定（字幕的樣子、效果、弧面、暗角、圓角、日期戳記、映像管…） */
function lookParams(s: VhsState) {
  return {
    font: s.osdFont,
    captionStyle: s.captionStyle,
    osdMotion: s.osdMotion,
    stamp: s.stamp.on
      ? {
          lines: stampLines(s.stamp.value, s.stamp.format),
          color: s.stamp.color,
          side: s.stamp.side,
        }
      : null,
    effects: s.effects,
    curve: s.picture.curve / 1000,
    vignette: s.picture.vignette / 100,
    corners: s.picture.corners,
    crt: crtActive(s.crt) ? s.crt : null,
    /* 2026-11-12：單場的掃描線一行一條（行數＝擷取的高 ÷ 2）；沒開時不給（畫法照舊） */
    ...(fieldScanOn(s.digital) ? { scanRows: fieldScanRows(s) } : {}),
  } satisfies Partial<FrameParams>;
}

/** NTSC 訊號（開著時）的設定與影格號碼 */
const ntscOf = (s: VhsState, t: number, draft = false): FrameParams['ntsc'] =>
  s.ntsc.on ? { params: ntscParams(s.ntsc), frame: ntscFrameAt(t), draft } : null;

/**
 * 一格：Screen Loop 開著（而且有照片）時畫隧道，否則照常畫。text(t) 是某個時間的文字與開場、收尾；
 * Screen Loop 的每一層用自己的時間（裡面的層比較早），NTSC 訊號只套在最外面一層；預覽播放中（draft）最多畫 3 層。
 * 分段畫（generator）：匯出時在每一段之間讓出主執行緒，預覽、測試入口一次畫完（drain）。
 */
function* frameSteps(
  r: VhsRenderer,
  out: AnyCanvas,
  s: VhsState,
  src: FrameSource,
  t: number,
  text: (t: number) => Partial<FrameParams>,
): Generator<void, void, void> {
  const base = (tt: number, master: Master | null, outer: boolean): FrameParams => ({
    t: tt,
    wear: s.wear / 100,
    master,
    caption: [],
    captionFull: [],
    osd: null,
    timecode: null,
    ...text(tt),
    ...lookParams(s),
    ...(outer && s.ntsc.on ? { ntsc: ntscOf(s, tt, !!src.draft) } : {}),
  });
  if (!(s.loop.on && src.photo && s.photo)) {
    const master = src.master(t);
    /* 數位攝影開著時照片層每一格重做：和這一格分開（匯出時中間讓出主執行緒；2026-12-09） */
    if (s.digital.on && master) yield;
    yield* r.frameSteps(out, base(t, master, true));
    return;
  }
  const res = src.res;
  const sceneH = heightFor(res, s.aspect);
  const scene = r.canvas('loop-scene', res, sceneH);
  const g = ctx2d(scene);
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
  g.fillStyle = '#000';
  g.fillRect(0, 0, res, sceneH);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  if (s.digital.on) {
    const shot = r.digitalShot(src.photo, s.photo, s.view, s.aspect, s.flip, s.digital, t);
    g.drawImage(shot, 0, 0, res, sceneH);
  } else placePhoto(g, src.photo, s.photo, s.view, s.aspect, res, s.flip);
  const loop = src.draft ? { ...s.loop, depth: Math.min(s.loop.depth, LOOP_DRAFT_DEPTH) } : s.loop;
  yield;
  yield* loopSteps(r, out, loop, t, animPlan(s).total * GIF_STEP, {
    scene,
    aspect: s.aspect,
    res,
    look: composeLook(s),
    params: (tt, master, outer) => base(tt, master, outer),
    inner: (tt) => src.master(tt) as Master,
  });
}

/** 一次畫完 */
function drain(steps: Generator<void, unknown, void>): void {
  while (!steps.next().done);
}

/** 分段畫、每一段之間讓出主執行緒（匯出用；取消時在段與段之間停下來） */
async function drainAsync(
  steps: Generator<void, unknown, void>,
  signal: AbortSignal,
): Promise<void> {
  for (;;) {
    if (signal.aborted) throw aborted();
    if (steps.next().done) return;
    await nextTask();
  }
}

/** 某個時間的文字（錄影帶）、動畫的第 f 格的文字與開場、收尾 */
const tapeText = (s: VhsState) => (tt: number) => frameText(s, tt);
const animTextOf = (s: VhsState, info: AnimFrameInfo) => (tt: number) => ({
  ...animText(s, info, tt),
  intro: info.intro,
  off: info.off,
});

/** 同 renderInto，分段畫（generator；預覽暫停時的 Screen Loop 在段與段之間讓出主執行緒） */
export function renderSteps(
  r: VhsRenderer,
  out: AnyCanvas,
  s: VhsState,
  src: FrameSource,
  t: number,
  gifFrame?: number,
): Generator<void, void, void> {
  if (gifFrame === undefined) return frameSteps(r, out, s, src, t, tapeText(s));
  const plan = animPlan(s);
  return frameSteps(
    r,
    out,
    s,
    src,
    gifFrameTime(gifFrame),
    animTextOf(s, animFrameInfo(s, plan, gifFrame)),
  );
}

/** 畫一格到 out（測試入口與匯出共用）；gifFrame 給了就是動畫的第幾格（場景、字幕逐字打出、開場、收尾） */
export function renderInto(
  r: VhsRenderer,
  out: AnyCanvas,
  s: VhsState,
  src: FrameSource,
  t: number,
  gifFrame?: number,
): void {
  if (gifFrame !== undefined) {
    renderAnimFrame(r, out, s, src, animPlan(s), gifFrame);
    return;
  }
  drain(frameSteps(r, out, s, src, t, tapeText(s)));
}

/** 動畫的第 f 格（t＝f × 0.09） */
export function renderAnimFrame(
  r: VhsRenderer,
  out: AnyCanvas,
  s: VhsState,
  src: FrameSource,
  plan: AnimPlan,
  f: number,
  info: AnimFrameInfo = animFrameInfo(s, plan, f),
): void {
  drain(frameSteps(r, out, s, src, gifFrameTime(f), animTextOf(s, info)));
}

/**
 * 數位攝影在時間 t 的一格（2026-12-09）會用到它拍的哪幾個時間：照片層（master＝true，經過照片層的快取），
 * Screen Loop 開著時另外有場景（t，直接用）與最裡面一層的照片層（早 層數 × 0.09 秒）。和 frameSteps、loopSteps 實際呼叫 digitalShot 的時間相同
 * （單元測試核對）；Worker 先把這幾格算好，畫的時候就不必在主執行緒算。數位攝影關著或沒有照片時是空的。
 */
export function digitalTimes(
  s: VhsState,
  t: number,
  draft = false,
): { t: number; master: boolean }[] {
  if (!s.digital.on || !s.photo) return [];
  if (!s.loop.on) return [{ t, master: true }];
  const depth = loopDepth(draft ? { depth: Math.min(s.loop.depth, LOOP_DRAFT_DEPTH) } : s.loop);
  return [
    { t, master: false },
    { t: layerTime(t, 0, depth, animPlan(s).total * GIF_STEP), master: true },
  ];
}

/** 這幾個時間要的數位攝影的格（第幾格，不重複） */
export const digitalFrames = (s: VhsState, times: readonly number[]): number[] => [
  ...new Set(
    times.flatMap((t) => digitalTimes(s, t).map((x) => digitalFrameAt(x.t, s.digital.fps))),
  ),
];

/**
 * 匯出時請 Worker 算好這幾個時間要的數位攝影的格，交給 r（之後畫的時候直接用）。Worker 出錯時改在主執行緒算（r 不給查法，結果相同），
 * 回傳 false 之後就不再用 Worker。
 */
async function prepareShots(
  cam: DigitalCamera,
  r: VhsRenderer,
  s: VhsState,
  photo: CanvasImageSource,
  times: readonly number[],
  signal: AbortSignal,
  onWait?: () => void,
): Promise<boolean> {
  if (!s.photo) return true;
  const ref = r.cameraRef(photo, s.photo, s.view, s.aspect, s.flip, s.digital);
  let shots: Map<number, Shot>;
  const off = onWait ? cam.subscribe(onWait) : null;
  try {
    shots = await cam.fetch(ref, digitalFrames(s, times), signal);
  } catch (e) {
    if (!(e instanceof WorkerFailedError)) throw e;
    r.setShots(null);
    return false;
  } finally {
    off?.();
  }
  r.setShots((key, n) => (key === ref.key ? shots.get(n) : undefined));
  return true;
}

/** 這幾個時間要的格都在 lookup（預覽的快取）裡時，回傳給 r 的查法（拿出來的格之後被快取丟掉也不影響）；缺一格就 null */
function cachedShots(
  r: VhsRenderer,
  s: VhsState,
  photo: CanvasImageSource,
  times: readonly number[],
  lookup: (key: string, n: number) => Shot | undefined,
): ((key: string, n: number) => Shot | undefined) | null {
  if (!s.digital.on || !s.photo) return null;
  const { key } = r.cameraRef(photo, s.photo, s.view, s.aspect, s.flip, s.digital);
  const got = new Map<number, Shot>();
  for (const n of digitalFrames(s, times)) {
    const shot = lookup(key, n);
    if (!shot) return null;
    got.set(n, shot);
  }
  return (k, n) => (k === key ? got.get(n) : undefined);
}

/** 動畫匯出時一次請 Worker 算幾格動畫要的數位攝影（算下一批的同時，主執行緒畫這一批） */
const SHOT_BATCH = 6;

/** GIF：鋪黑底（四角的透明變成黑色，同原作） */
function fillBlack(c: AnyCanvas): void {
  const ctx = ctx2d(c);
  ctx.save();
  ctx.globalCompositeOperation = 'destination-over';
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.restore();
}

function encoderSpec(
  format: Exclude<ExportFormat, 'png'>,
  size: Size,
  job: ExportJob,
): EncoderSpec {
  const base = { width: size.width, height: size.height, fps: 100, plays: job.plays };
  if (format === 'gif')
    return {
      format: 'gif',
      options: {
        ...base,
        variableDelay: true,
        maxColors: job.gifColors ?? GIF_COLORS,
        dither: 'none',
      },
    };
  if (format === 'apng') return { format: 'apng', options: { ...base, quantize: job.quantize } };
  return { format: 'webp', options: { ...base, quality: WEBP_QUALITY } };
}

export async function runExport(
  s: VhsState,
  photo: CanvasImageSource | null,
  job: ExportJob,
  {
    signal,
    onProgress,
    shots,
  }: {
    signal: AbortSignal;
    onProgress: (ratio: number, label?: string) => void;
    /** 預覽已經算好的數位攝影的格（PNG 要的都有時直接用，不另外開 Worker） */
    shots?: (key: string, n: number) => Shot | undefined;
  },
): Promise<ExportOutput> {
  await waitFonts(s);
  if (signal.aborted) throw aborted();
  const r = new VhsRenderer();
  const size = outputSize(s, job);
  const fileName = exportFileName(s.photo?.name, job.format);
  const out = makeCanvas(size.width, size.height);
  /* 2026-12-09：數位攝影在 Worker 裡算（Worker 不能用時 null：在主執行緒算，結果相同）；PNG 要的格預覽都已經算好時直接用 */
  const ready =
    job.format === 'png' && shots && photo && s.photo
      ? cachedShots(r, s, photo, [job.tapeTime], shots)
      : null;
  if (ready) r.setShots(ready);
  let cam: DigitalCamera | null =
    s.digital.on && photo && s.photo && !ready ? openDigitalCamera() : null;
  if (cam?.broken) {
    cam.close();
    cam = null;
  }
  if (job.format === 'png') {
    try {
      if (cam && photo)
        await prepareShots(cam, r, s, photo, [job.tapeTime], signal, () => {
          const p = cam?.progress;
          if (p && p.total > 1)
            onProgress((p.done / p.total) * 0.9, S.digitalBusy(p.done, p.total));
        });
    } finally {
      cam?.close();
    }
    /* 照片層以 PNG 的寬合成 */
    await drainAsync(
      frameSteps(r, out, s, frameSource(r, s, photo, size.width), job.tapeTime, tapeText(s)),
      signal,
    );
    const blob = await canvasToBlob(out, 'image/png');
    return {
      blob,
      fileName,
      width: size.width,
      height: size.height,
      details: [{ label: S.frameDetail, value: S.frameAt(S.seconds(job.tapeTime)) }],
    };
  }
  /* 照片層：數位攝影關著時整段共用一張（和時間無關） */
  const res = masterWidthFor(size.width);
  const still = s.digital.on ? null : masterFor(r, s, photo, res);
  const src: FrameSource = s.digital.on
    ? frameSource(r, s, photo, res)
    : { photo, res, master: () => still };
  const ctx = ctx2d(out);
  const plan = animPlan(s);
  const enc = createEncoder(encoderSpec(job.format, size, job));
  const stop = () => enc.abort();
  signal.addEventListener('abort', stop);
  /* 數位攝影：一批一批請 Worker 算（算下一批的同時畫這一批） */
  const batchTimes = (from: number) =>
    Array.from({ length: Math.max(0, Math.min(SHOT_BATCH, plan.total - from)) }, (_, k) =>
      gifFrameTime(from + k),
    );
  const fetchBatch = (from: number): Promise<Map<number, Shot>> | null => {
    if (!cam || !photo || !s.photo || from >= plan.total) return null;
    const ref = r.cameraRef(photo, s.photo, s.view, s.aspect, s.flip, s.digital);
    const p = cam.fetch(ref, digitalFrames(s, batchTimes(from)), signal);
    /* 還沒等到就結束（取消、出錯）時不算沒處理的 Promise */
    p.catch(() => undefined);
    return p;
  };
  let nextBatch: Promise<Map<number, Shot>> | null = null;
  try {
    nextBatch = fetchBatch(0);
    for (let f = 0; f < plan.total; f++) {
      if (signal.aborted) throw aborted();
      if (cam && f % SHOT_BATCH === 0 && nextBatch && photo && s.photo) {
        const ref = r.cameraRef(photo, s.photo, s.view, s.aspect, s.flip, s.digital);
        try {
          const shots = await nextBatch;
          r.setShots((key, n) => (key === ref.key ? shots.get(n) : undefined));
          nextBatch = fetchBatch(f + SHOT_BATCH);
        } catch (e) {
          if (!(e instanceof WorkerFailedError)) throw e;
          /* Worker 出錯：之後在主執行緒算（結果相同） */
          r.setShots(null);
          cam.close();
          cam = null;
        }
      }
      const t = gifFrameTime(f);
      await drainAsync(
        frameSteps(r, out, s, src, t, animTextOf(s, animFrameInfo(s, plan, f))),
        signal,
      );
      if (job.format === 'gif') fillBlack(out);
      const px = ctx.getImageData(0, 0, size.width, size.height).data;
      await abortable(enc.addFrame(px, GIF_DELAY_CS), signal);
      onProgress(((f + 1) / plan.total) * 0.9, S.rendering(f + 1, plan.total));
    }
    if (signal.aborted) throw aborted();
    onProgress(0.92, S.encoding);
    const file = await abortable(enc.finish(), signal);
    if (signal.aborted) throw aborted();
    return {
      blob: new Blob([file.bytes as Uint8Array<ArrayBuffer>], { type: file.mime }),
      fileName,
      width: size.width,
      height: size.height,
      frames: file.frames,
      storedFrames: file.storedFrames,
      duration: plan.total * GIF_STEP,
      details: file.colors
        ? [
            {
              label: S.colorsDetail,
              value: file.colors.lossless
                ? S.lossless(file.colors.count)
                : S.colorCount(file.colors.count),
            },
          ]
        : undefined,
    };
  } catch (e) {
    enc.abort();
    throw e;
  } finally {
    signal.removeEventListener('abort', stop);
    cam?.close();
  }
}
