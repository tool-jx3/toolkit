/** 匯出：圖片（可以透明）、會動的圖、影片、GLB。 */
import { throwIfAborted } from '@/core/encode/cancel';
import { safeFileName } from '@/core/files';
import { canvasToBlob } from '@/core/image';
import { type Ctx2D, exportAnimation } from '@/core/timeline';
import type { ExportContext, ExportOutput, ExportSettings } from '@/ui';
import { exportClipMovie } from '@/ui/clipMovie';
import type { AlphaMode, RollEngine } from './engine';
import { aspectOf, assets, type RollDoc } from './model';
import { paintPaper } from './papers';
import { loopStart, shotAt, totalOf } from './scene';
import { lease, release, type Studio } from './session';
import { S } from './strings';
import { paintInk } from './text';

export const MAX_SIDE = 4096;
/** 整個畫面、連影子和光斑、只有寶石 */
export type Ground = 'full' | 'light' | 'gem';
/** 整段、只有登場（到浮起來擺正為止，剛好接得上下一段）、只有慢慢轉的那一圈 */
export type Part = 'all' | 'enter' | 'loop';

export const isMovie = (format: string): boolean => format === 'mp4' || format === 'webm';
export const isMoving = (format: string): boolean =>
  isMovie(format) || format === 'gif' || format === 'webp' || format === 'apng';
/** 哪些格式留得住透明 */
export const keepsAlpha = (format: string): boolean =>
  format !== 'jpeg' && format !== 'mp4' && format !== 'glb';

export function viewSize(
  d: Pick<RollDoc, 'aspect'>,
  format: string,
): { width: number; height: number } {
  const a = aspectOf(d.aspect);
  const long = isMovie(format) ? 1280 : isMoving(format) ? 640 : 1920;
  const even = (v: number) => 2 * Math.round(v / 2);
  return a >= 1 ? { width: long, height: even(long / a) } : { width: even(long * a), height: long };
}
export const baseName = (d: Pick<RollDoc, 'title'>): string =>
  safeFileName(d.title.trim() || S.name, { fallback: S.name, maxLength: 40 });
export function spanOf(d: RollDoc, part: Part): { from: number; seconds: number } {
  if (part === 'enter') return { from: 0, seconds: loopStart(d) };
  if (part === 'loop') return { from: loopStart(d), seconds: d.after };
  return { from: 0, seconds: totalOf(d) };
}
const ALPHA: Record<Ground, AlphaMode> = { full: 0, gem: 1, light: 2 };

/** 只有紙（可以連字）的圖 */
export async function paperBlob(d: RollDoc, long = 2400): Promise<Blob> {
  const a = aspectOf(d.aspect);
  const [w, h] = a >= 1 ? [long, Math.round(long / a)] : [Math.round(long * a), long];
  return canvasToBlob(await paperCanvas(d, w, h), 'image/png');
}
export async function paperCanvas(d: RollDoc, w: number, h: number): Promise<HTMLCanvasElement> {
  const photo =
    d.paper.kind === 'own' && d.paper.image
      ? await assets.bitmap(d.paper.image.id).catch(() => null)
      : null;
  const sheet = paintPaper(w, h, { ...d.paper, strength: d.paper.strength / 100 }, photo ?? null);
  const ink = paintInk(w, h, d.text, d.paper.color);
  if (ink) sheet.getContext('2d')?.drawImage(ink, 0, 0);
  return sheet;
}

/** 用引擎畫一格，貼滿目前的畫布 */
function stamp(
  ctx: Ctx2D,
  engine: RollEngine,
  d: RollDoc,
  t: number,
  passes: number,
  alpha: AlphaMode,
) {
  const { width, height } = ctx.canvas;
  engine.draw(shotAt(d, t), width, height, { passes, alpha, fine: true });
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(engine.canvas, 0, 0);
  ctx.restore();
}

export async function exportRoll(
  studio: Studio,
  d: RollDoc,
  set: ExportSettings,
  { ground, part, paper }: { ground: Ground; part: Part; paper: boolean },
  { signal, onProgress }: ExportContext,
): Promise<ExportOutput> {
  const name = baseName(d);
  if (set.format === 'glb') {
    const a = aspectOf(d.aspect);
    const sheet = paper
      ? await paperCanvas(
          d,
          a >= 1 ? 1536 : Math.round(1536 * a),
          a >= 1 ? Math.round(1536 / a) : 1536,
        )
      : null;
    throwIfAborted(signal);
    const { rollGlb } = await import('./glb');
    const bytes = await rollGlb(d, sheet);
    return {
      blob: new Blob([bytes as BlobPart], { type: 'model/gltf-binary' }),
      fileName: `${name}.glb`,
    };
  }
  const base = viewSize(d, set.format);
  const width = Math.round(base.width * set.scale);
  const height = Math.round(base.height * set.scale);
  if (Math.max(width, height) > MAX_SIDE)
    throw new Error(`單邊最多 ${MAX_SIDE} px，請把尺寸縮小。`);
  const { engine } = studio;
  const alpha = keepsAlpha(set.format) ? ALPHA[ground] : 0;
  const now = studio.time();
  lease.busy = true;
  try {
    /* 紙和字畫大一點，存出來才清楚 */
    const big = Math.min(1.5, MAX_SIDE / Math.max(width, height));
    await studio.dress(Math.round(width * big), Math.round(height * big), alpha !== 0);
    throwIfAborted(signal);
    if (!isMoving(set.format)) {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
      /* 分幾次畫，才停得下來、看得到進度 */
      const all = engine.soft ? 12 : 40;
      const shot = shotAt(d, now);
      for (let i = 0; i < all; i += 4) {
        engine.draw(shot, width, height, { passes: 4, from: i, alpha, fine: true });
        onProgress((i + 4) / all);
        await new Promise((r) => setTimeout(r));
        throwIfAborted(signal);
      }
      ctx.drawImage(engine.canvas, 0, 0);
      const blob = await canvasToBlob(canvas, `image/${set.format}`, 0.94);
      return {
        blob,
        fileName: `${name}.${set.format === 'jpeg' ? 'jpg' : set.format}`,
        width,
        height,
      };
    }
    const { from, seconds } = spanOf(d, part);
    const passes = engine.soft ? 2 : 6;
    const clip = {
      ...base,
      duration: seconds,
      loop: part === 'loop',
      render: (ctx: Ctx2D, t: number) => stamp(ctx, engine, d, from + t, passes, alpha),
    };
    const file = part === 'all' ? name : `${name}-${part === 'enter' ? '登場' : '循環'}`;
    if (isMovie(set.format))
      return await exportClipMovie(
        { ...clip, frame: () => ({ width: base.width, height: base.height, items: [] }) },
        null,
        { format: set.format, fps: set.fps, name: file, fallback: S.name, scale: set.scale },
        { signal, onProgress },
      );
    const r = await exportAnimation(clip, {
      format: set.format as 'gif' | 'webp' | 'apng',
      fps: set.fps,
      plays: set.plays,
      scale: set.scale,
      quantize: set.quantize,
      webpQuality: 0.9,
      background: alpha ? null : '#000000',
      fileName: file,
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
  } finally {
    await studio.dress(...studio.sheet());
    release();
  }
}
