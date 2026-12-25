/** 匯出：這個角度的圖片與動畫、圖卡與展示架裡的照片、3D 檔。畫面都由 ParfaitStage 畫。 */

import { throwIfAborted } from '@/core/encode/cancel';
import { safeFileName } from '@/core/files';
import { canvasToBlob } from '@/core/image';
import { exportAnimation } from '@/core/timeline';
import { encodeMovie, findMoviePlan } from '@/core/video';
import type { ExportContext, ExportOutput, ExportSettings } from '@/ui';
import type { MakeSpin } from '@/ui/SpinPageButton';
import { CARD, signCanvas } from './cards';
import { aspectOf, type Cupful, type ParfaitDoc } from './model';
import { lease } from './session';
import type { Portrait } from './shelf';
import { type Callouts, HOME, type ParfaitStage } from './stage';
import { S } from './strings';

const STILL = 1600;
const MOVING = 640;
export const MAX_SIDE = 4096;

export const isMoving = (format: string): boolean =>
  format === 'gif' || format === 'webp' || format === 'apng' || format === 'mp4';
export function viewSize(
  d: Pick<ParfaitDoc, 'aspect'>,
  format: string,
): { width: number; height: number } {
  const a = aspectOf(d.aspect);
  const long = isMoving(format) ? MOVING : STILL;
  return a >= 1
    ? { width: long, height: Math.round(long / a) }
    : { width: Math.round(long * a), height: long };
}
export const baseName = (d: ParfaitDoc): string =>
  safeFileName(d.recipe.name.trim() || S.file, { fallback: S.file, maxLength: 40 });

function page(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
  return { canvas, ctx };
}
/** 第 p 輪（0～1）比現在的角度多轉幾度；頭尾接得起來 */
export const turnAt = (d: Pick<ParfaitDoc, 'move'>, p: number): number =>
  d.move === 'turn' ? p * 360 : d.move === 'sway' ? Math.sin(p * Math.PI * 2) * 20 : 0;
/** 調製過程：前面八成在做，後面停著給人看 */
export const buildAt = (d: Pick<ParfaitDoc, 'move'>, p: number): number | null =>
  d.move === 'build' ? (p >= 0.82 ? null : 0.02 + (p / 0.82) * 0.98) : null;

export const signOf = (d: ParfaitDoc): HTMLCanvasElement | null =>
  d.sign ? signCanvas(d.recipe, d.cardColor, d.hand) : null;

/** 借用畫面拍照，拍完由 giveBack 把預覽還原 */
let giveBack: (() => void) | null = null;
export const setGiveBack = (f: (() => void) | null): void => {
  giveBack = f;
};
function borrow<T>(run: () => T): T {
  lease.busy = true;
  const done = () => {
    lease.busy = false;
    giveBack?.();
  };
  try {
    const out = run();
    if (out instanceof Promise) return out.finally(done) as T;
    done();
    return out;
  } catch (e) {
    done();
    throw e;
  }
}
/** 沒有背景的照片：影子到左右兩邊慢慢淡掉，不會被切齊 */
function fadeSides(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const g = ctx.createLinearGradient(0, 0, w, 0);
  for (const [at, a] of [
    [0, 0],
    [0.14, 1],
    [0.86, 1],
    [1, 0],
  ] as const)
    g.addColorStop(at, `rgba(0,0,0,${a})`);
  ctx.save();
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}
/** 圖卡裡的照片，與每個材料在照片上的位置 */
export function shootCard(
  s: ParfaitStage,
  d: ParfaitDoc,
  fonts: number,
): { photo: HTMLCanvasElement; marks: Callouts } {
  const { box, scene } = CARD[d.card];
  const k = 1.5;
  const { canvas, ctx } = page(Math.round(box[2] * k), Math.round(box[3] * k));
  return borrow(() => {
    s.update(
      d.recipe,
      scene
        ? { ...d, sign: false }
        : { ...d, back: 'clear', table: 'none', spoon: false, sign: false },
      null,
      fonts,
    );
    s.setBuild(null);
    s.setSpin(0);
    s.shoot(ctx, canvas.width, canvas.height);
    if (!scene) fadeSides(ctx, canvas.width, canvas.height);
    return { photo: canvas, marks: s.callouts() };
  });
}
const portraits = new Map<string, Portrait>();
const cupKey = ({ id: _id, ...c }: Cupful, d: ParfaitDoc, fonts: number) =>
  JSON.stringify([c, d.lamp, d.lampTurn, d.power, c.tops.some((t) => t.text) && fonts]);
export const portraitOf = (c: Cupful, d: ParfaitDoc, fonts: number): Portrait | null =>
  portraits.get(cupKey(c, d, fonts)) ?? null;
/** 展示架上還沒拍的，拍下一杯；都拍好了回傳 false */
export function shootNext(s: ParfaitStage, d: ParfaitDoc, fonts: number): boolean {
  const next = d.shelf.find((c) => !portraits.has(cupKey(c, d, fonts)));
  if (!next) return false;
  const { canvas, ctx } = page(720, 960);
  borrow(() => {
    s.update(
      next,
      {
        ...d,
        back: 'clear',
        table: 'none',
        under: 'none',
        spoon: false,
        sign: false,
        shadow: false,
      },
      null,
      fonts,
    );
    s.setBuild(null);
    s.setSpin(0);
    s.setLook({ ...HOME, pitch: 5 });
    s.shoot(ctx, canvas.width, canvas.height);
    const f = s.footing();
    portraits.set(cupKey(next, d, fonts), {
      image: canvas,
      footX: f.x * 720,
      footY: f.y * 960,
      cm: f.cm * 960,
    });
  });
  if (portraits.size > 60) portraits.delete(portraits.keys().next().value as string);
  return true;
}

export async function exportView(
  s: ParfaitStage,
  d: ParfaitDoc,
  fonts: number,
  set: ExportSettings,
  { signal, onProgress }: ExportContext,
): Promise<ExportOutput> {
  const base = viewSize(d, set.format);
  const width = Math.round(base.width * set.scale);
  const height = Math.round(base.height * set.scale);
  if (Math.max(width, height) > MAX_SIDE)
    throw new Error(`單邊最多 ${MAX_SIDE} px，請把尺寸縮小。`);
  /* 不透明的格式一定要有底色 */
  const solid = set.format === 'jpeg' || set.format === 'mp4';
  const doc: ParfaitDoc =
    solid && d.back === 'clear' ? { ...d, back: 'colors', back1: '#ffffff', back2: '#ffffff' } : d;
  return borrow(async () => {
    s.setBuild(null);
    s.setSpin(0);
    s.update(doc.recipe, doc, signOf(doc), fonts);
    const draw = (
      ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
      w: number,
      h: number,
      p: number,
    ) => {
      s.setBuild(isMoving(set.format) ? buildAt(doc, p) : null);
      s.setPhase(p);
      s.setSpin(isMoving(set.format) ? turnAt(doc, p) : 0);
      s.shoot(ctx, w, h);
    };
    if (!isMoving(set.format)) {
      const { canvas, ctx } = page(width, height);
      draw(ctx, width, height, 0.12);
      const blob = await canvasToBlob(canvas, `image/${set.format}`, 0.93);
      const ext = set.format === 'jpeg' ? 'jpg' : set.format;
      return { blob, fileName: `${baseName(d)}.${ext}`, width, height };
    }
    if (set.format === 'mp4') {
      const size = { width: Math.floor(width / 2) * 2, height: Math.floor(height / 2) * 2 };
      const shape = { ...size, fps: set.fps };
      const plan = await findMoviePlan({
        ...shape,
        audio: null,
        videoCodecs: ['avc1'],
        profiles: ['high', 'main', 'baseline'],
      }).catch(() => null);
      if (!plan) throw new Error('這個瀏覽器不能存 MP4，請改用 GIF、WebP 或 APNG。');
      throwIfAborted(signal);
      const frameCount = Math.max(2, Math.round(d.seconds * set.fps));
      const { canvas, ctx } = page(size.width, size.height);
      const blob = await encodeMovie({
        ...shape,
        plan,
        frameCount,
        signal,
        audio: null,
        keyFrameInterval: set.fps,
        renderFrame: (i: number) => {
          draw(ctx, size.width, size.height, i / frameCount);
          return canvas;
        },
        onProgress: (done: number, total: number) => onProgress(done / total),
      });
      return {
        blob,
        fileName: `${baseName(d)}.mp4`,
        ...size,
        frames: frameCount,
        duration: frameCount / set.fps,
      };
    }
    const r = await exportAnimation(
      {
        ...base,
        duration: d.seconds,
        loop: true,
        render: (ctx, t) => {
          ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
          draw(ctx, ctx.canvas.width, ctx.canvas.height, t / d.seconds);
        },
      },
      {
        format: set.format as 'gif' | 'webp' | 'apng',
        fps: set.fps,
        plays: set.plays,
        scale: set.scale,
        quantize: set.quantize,
        webpQuality: 0.88,
        background: null,
        fileName: baseName(d),
        signal,
        onProgress,
      },
    );
    return {
      blob: r.blob,
      fileName: r.fileName,
      width: r.width,
      height: r.height,
      frames: r.frames,
      duration: r.duration,
    };
  });
}

/** 可以轉的網頁：照完成的樣子繞一圈 */
export const spinAround = (s: ParfaitStage, d: ParfaitDoc, fonts: number, make: MakeSpin) =>
  borrow(() => {
    s.setBuild(null);
    s.setSpin(0);
    s.update(d.recipe, d, signOf(d), fonts);
    s.setPhase(0.12);
    return make({
      size: viewSize(d, 'webp'),
      draw: (ctx, w, h, turn) => {
        s.setSpin(-turn);
        s.shoot(ctx, w, h);
      },
    });
  });

export async function exportModel(s: ParfaitStage, d: ParfaitDoc): Promise<ExportOutput> {
  /* 讓「匯出中」先畫出來，再開始算 */
  await new Promise((r) => setTimeout(r, 30));
  const bytes = await s.glb();
  return {
    blob: new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'model/gltf-binary' }),
    fileName: `${baseName(d)}.glb`,
    details: [{ label: '大小', value: '和真的杯子一樣大' }],
  };
}
