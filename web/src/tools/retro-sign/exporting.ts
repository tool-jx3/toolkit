/** 匯出：一張 PNG、白天黃昏晚上三張（ZIP）、閃爍的動圖（APNG、WebP、GIF）、複製圖片。 */
import { abortable, throwIfAborted } from '@/core/encode/cancel';
import { safeFileName, zipFiles } from '@/core/files';
import { canvasToBlob } from '@/core/image';
import { type AnimationSource, exportAnimation } from '@/core/timeline';
import type { ExportContext, ExportOutput, ExportSettings } from '@/ui';
import type { Canvas, Work } from './draw/kit';
import { flickers } from './lamps';
import { type Doc, TIMES } from './model';
import { Painter, paintSteps, planScene, type ScenePlan } from './scene';
import { FrameBook, flickerIds, lettersOf, motionLevels, run, stillLevels } from './session';
import { S } from './strings';

/** 寬 × 高 × 格數的上限 */
export const PIXEL_BUDGET = 220_000_000;

export const MOVING: readonly string[] = ['apng', 'webp', 'gif'];
export const isMoving = (format: string): boolean => MOVING.includes(format);

/** 檔名：店名（沒有時是工具名）_招牌的種類 */
export const fileBase = (d: Doc): string =>
  `${safeFileName(d.name.replace(/\s+/g, ' ').trim() || S.exp.base, { fallback: S.exp.base, maxLength: 40 })}_${S.kinds[d.kind]}`;

export const frameTotal = (d: Doc, fps: number): number =>
  Math.max(2, Math.round(d.motion.seconds * fps));

async function planOf(d: Doc, signal?: AbortSignal | null): Promise<ScenePlan> {
  const { name, small } = await abortable(lettersOf(d), signal);
  return planScene(d, name.letters, small.letters);
}

const pause = (): Promise<void> => new Promise((r) => setTimeout(r, 0));

/** 分段做；取消時丟出「已取消」 */
async function through<T>(work: Work<T>, signal?: AbortSignal | null): Promise<T> {
  const r = await run(work, () => !!signal?.aborted);
  throwIfAborted(signal);
  return r as T;
}

/** 存成 PNG：瀏覽器編碼到一半停不下來，取消時不等它，編好的丟掉 */
const png = (c: Canvas, signal?: AbortSignal | null): Promise<Blob> =>
  abortable(canvasToBlob(c, 'image/png'), signal);

function* picture(plan: ScenePlan, scale: number): Work<Canvas> {
  return yield* paintSteps(yield* new Painter().steps(plan, scale), stillLevels);
}

export async function stillPicture(
  d: Doc,
  scale: number,
  signal?: AbortSignal | null,
): Promise<Canvas> {
  return through(picture(await planOf(d, signal), scale), signal);
}

async function three(d: Doc, scale: number, ctx: ExportContext): Promise<ExportOutput> {
  const files: { name: string; data: Uint8Array }[] = [];
  let size = { width: 0, height: 0 };
  for (const [i, time] of TIMES.entries()) {
    ctx.onProgress(i / TIMES.length, S.exp.drawing(S.place.times[time]));
    await pause();
    throwIfAborted(ctx.signal);
    const c = await stillPicture({ ...d, time }, scale, ctx.signal);
    size = { width: c.width, height: c.height };
    const blob = await png(c, ctx.signal);
    files.push({
      name: `${fileBase(d)}_${i + 1}${S.place.times[time]}.png`,
      data: new Uint8Array(await blob.arrayBuffer()),
    });
  }
  ctx.onProgress(1);
  return {
    blob: new Blob([zipFiles(files, { level: 0 })], { type: 'application/zip' }),
    fileName: `${fileBase(d)}_${S.exp.timesZip}.zip`,
    ...size,
  };
}

/** 動圖：先在輸出的大小畫好每一種亮度，一格一格照節奏換 */
export function motionSource(
  d: Doc,
  plan: ScenePlan,
  scale: number,
  signal?: AbortSignal | null,
): AnimationSource {
  let book: FrameBook | null = null;
  const levels = motionLevels(d);
  const open = async (): Promise<FrameBook> => {
    book ??= new FrameBook(await through(new Painter().steps(plan, scale), signal), flickerIds(d));
    return book;
  };
  return {
    width: plan.width,
    height: plan.height,
    duration: d.motion.seconds,
    loop: true,
    stillTime: 0,
    prepare: async () => {
      await open();
    },
    render: async (c, t) => {
      const frame = await through((await open()).steps(levels(t)), signal);
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(frame, 0, 0);
    },
  };
}

export async function exportAs(
  d: Doc,
  set: ExportSettings,
  ctx: ExportContext,
): Promise<ExportOutput> {
  const details = [{ label: S.exp.time, value: S.place.times[d.time] }];
  if (set.format === 'times') return three(d, set.scale, ctx);
  if (!isMoving(set.format)) {
    ctx.onProgress(0.1, S.exp.drawing(''));
    await pause();
    const c = await stillPicture(d, set.scale, ctx.signal);
    return {
      blob: await png(c, ctx.signal),
      fileName: `${fileBase(d)}_${S.place.times[d.time]}.png`,
      width: c.width,
      height: c.height,
      details,
    };
  }
  if (!flickers(d)) throw new Error(S.exp.noMotion);
  const r = await exportAnimation(
    motionSource(d, await planOf(d, ctx.signal), set.scale, ctx.signal),
    {
      format: set.format as 'apng' | 'webp' | 'gif',
      fps: set.fps,
      plays: set.plays,
      scale: set.scale,
      quantize: set.quantize,
      fileName: `${fileBase(d)}_${S.place.times[d.time]}`,
      signal: ctx.signal,
      onProgress: ctx.onProgress,
    },
  );
  return {
    blob: r.blob,
    fileName: r.fileName,
    width: r.width,
    height: r.height,
    frames: r.frames,
    storedFrames: r.storedFrames,
    duration: r.duration,
    details,
  };
}
