/** 匯出（規格 3.8）：幾種圖 × 幾個角度 × 幾個時刻的圖片、會動的圖、3D 檔與動作檔。 */
import type { Look, MapKind } from '@/core/doll/stage';
import { throwIfAborted } from '@/core/encode/cancel';
import { safeFileName } from '@/core/files';
import { canvasToBlob } from '@/core/image';
import { exportGlb } from '@/core/three';
import { type AnimationExportFormat, exportAnimation } from '@/core/timeline';
import type { ExportBatchOutput, ExportContext, ExportOutput, ExportSettings } from '@/ui';
import type { PictureClip } from '@/ui/PictureMotion';
import { kitNow, lookFor, shoot } from './actions';
import { FAST } from './catalog';
import { aspectOf, clipNow, frameSize, type GymDoc, mistakeNow, shotAt } from './model';
import type { AngleId } from './session';
import type { GymStage, Shot } from './stage';
import { ANGLE_LABEL, KIND_LABEL, S } from './strings';

export const MAX_SIDE = 4096;
/** 會動的圖長邊多大 */
const MOVING = 640;
export const MAX_CELLS = 96;

export interface Plan {
  kinds: readonly MapKind[];
  angles: readonly AngleId[];
  /** 第幾秒 */
  times: readonly number[];
  look: Look;
  /** 正確與錯誤都存 */
  both: boolean;
  sheet: boolean;
  names: boolean;
}
type Size = { width: number; height: number };
export const nameOf = (d: GymDoc) => {
  const m = mistakeNow(d);
  return safeFileName(d.title.trim() || [clipNow(d).name, m?.name].filter(Boolean).join('_'), {
    fallback: S.file,
    maxLength: 40,
  });
};
const page = (width: number, height: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error(S.noCanvas);
  return { canvas, ctx };
};
const kitFor = (d: GymDoc) => {
  const kit = kitNow(d);
  if (!kit) throw new Error(S.notReady);
  return kit;
};
/** 要存哪幾秒 */
export function timesOf(
  d: Pick<GymDoc, 'clip'>,
  moments: 'now' | 'ends' | 'even',
  count: number,
  now: number,
): number[] {
  const { seconds, peak } = clipNow(d);
  if (moments === 'now') return [now];
  if (moments === 'ends') return [0, peak];
  /* 首尾接得起來：最後一格就是第一格，不用重複 */
  return Array.from({ length: count }, (_, i) => (seconds * i) / count);
}

/** 排成一張時幾欄幾列：有兩種以上在變，最後一種排成一列 */
export function gridOf(counts: readonly number[]): [cols: number, rows: number] {
  const total = counts.reduce((a, b) => a * b, 1);
  const many = counts.filter((n) => n > 1);
  if (many.length > 1) {
    const cols = many.at(-1)!;
    return [cols, total / cols];
  }
  const cols = total <= 4 ? total : Math.ceil(Math.sqrt(total * 1.4));
  return [cols, Math.ceil(total / cols)];
}
/** 排成一張時每一格多大 */
export function sheetSize(size: Size, cols: number, rows: number, names: boolean) {
  const k = Math.min(
    1,
    MAX_SIDE / (size.width * cols),
    (MAX_SIDE - rows * 60) / (size.height * rows),
  );
  const cell = { width: Math.floor(size.width * k), height: Math.floor(size.height * k) };
  const head = names ? Math.round(Math.max(22, Math.min(60, cell.width * 0.09))) : 0;
  return { width: cell.width * cols, height: (cell.height + head) * rows, cell, head };
}

interface Cell {
  kind: MapKind;
  look: Look;
  shot: Shot;
  doc: GymDoc;
  words: string[];
}
function cellsOf(d: GymDoc, plan: Plan): Cell[] {
  const kit = kitFor(d);
  const looks = plan.angles.map((id) =>
    id === 'now' ? plan.look : lookFor(d, id, plan.look.fov)!,
  );
  const sides = plan.both && mistakeNow(d) ? [false, true] : [d.wrong];
  return plan.times.flatMap((time, t) =>
    looks.flatMap((look, a) =>
      plan.kinds.flatMap((kind) =>
        sides.map((wrong) => {
          const doc = { ...d, wrong };
          return {
            kind,
            look,
            doc,
            shot: shotAt(doc, kit, time),
            words: [
              ...(plan.times.length > 1 ? [`${t + 1}`] : []),
              ...(looks.length > 1 ? [ANGLE_LABEL[plan.angles[a]!]] : []),
              ...(plan.kinds.length > 1 ? [KIND_LABEL[kind]] : []),
              ...(sides.length > 1 ? [wrong ? '錯誤' : '正確'] : []),
            ],
          };
        }),
      ),
    ),
  );
}

export async function exportPictures(
  d: GymDoc,
  plan: Plan,
  set: ExportSettings,
  { signal, onProgress }: Pick<ExportContext, 'signal' | 'onProgress'>,
): Promise<ExportOutput | ExportBatchOutput> {
  throwIfAborted(signal);
  const base = frameSize(d);
  const size = {
    width: Math.round((base.width * set.scale) / 8) * 8,
    height: Math.round((base.height * set.scale) / 8) * 8,
  };
  if (Math.max(size.width, size.height) > MAX_SIDE)
    throw new Error(`單邊最多 ${MAX_SIDE} px，請把尺寸縮小。`);
  const cells = cellsOf(d, plan);
  if (cells.length > MAX_CELLS) throw new Error(`一次最多 ${MAX_CELLS} 張，請少選幾個。`);
  const name = nameOf(d);
  const type = `image/${set.format}`;
  const ext = set.format === 'jpeg' ? 'jpg' : set.format;
  let done = 0;
  const step = async () => {
    onProgress(++done / cells.length);
    await new Promise((r) => setTimeout(r));
    throwIfAborted(signal);
  };
  const paint = (ctx: CanvasRenderingContext2D, c: Cell, x: number, y: number, s: Size) => {
    /* JPEG 不能透明：沒有底色時墊白的 */
    if (set.format === 'jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x, y, s.width, s.height);
    }
    ctx.drawImage(shoot(c.doc, { ...c, ...s }), x, y);
  };
  if (plan.sheet && cells.length > 1) {
    const sides = cells.length / (plan.times.length * plan.angles.length * plan.kinds.length);
    const [cols, rows] = gridOf([plan.times.length, plan.angles.length, plan.kinds.length, sides]);
    const s = sheetSize(size, cols, rows, plan.names);
    const { canvas, ctx } = page(s.width, s.height);
    if (d.backdrop || set.format === 'jpeg') {
      ctx.fillStyle = d.backdrop ? d.background : '#ffffff';
      ctx.fillRect(0, 0, s.width, s.height);
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const [i, c] of cells.entries()) {
      const x = (i % cols) * s.cell.width;
      const y = Math.floor(i / cols) * (s.cell.height + s.head);
      paint(ctx, c, x, y + s.head, s.cell);
      if (s.head) {
        ctx.fillStyle = '#2b2622';
        ctx.fillRect(x, y, s.cell.width, s.head);
        ctx.fillStyle = '#ffffff';
        ctx.font = `600 ${Math.round(s.head * 0.5)}px "Noto Sans TC", sans-serif`;
        ctx.fillText(c.words.join('・'), x + s.cell.width / 2, y + s.head / 2);
      }
      await step();
    }
    return {
      blob: await canvasToBlob(canvas, type, 0.93),
      fileName: `${name}.${ext}`,
      width: s.width,
      height: s.height,
    };
  }
  const files: ExportOutput[] = [];
  for (const c of cells) {
    const { canvas, ctx } = page(size.width, size.height);
    paint(ctx, c, 0, 0, size);
    files.push({
      blob: await canvasToBlob(canvas, type, 0.93),
      fileName: `${[name, ...c.words].join('_')}.${ext}`,
      ...size,
    });
    await step();
  }
  return files.length === 1 ? files[0]! : { files, zipName: name };
}

/* ---------- 會動的圖 ---------- */

export type MovieKind = 'motion' | 'spin' | 'pair';
/** 並排是兩格寬 */
export function movieSize(d: Pick<GymDoc, 'aspect'>, what: MovieKind): Size {
  const a = aspectOf(d.aspect);
  const even = (v: number) => Math.round(v / 2) * 2;
  const one =
    a >= 1
      ? { width: MOVING, height: even(MOVING / a) }
      : { width: even(MOVING * a), height: MOVING };
  return what === 'pair' ? { width: one.width * 2, height: one.height } : one;
}
export interface MoviePlan {
  what: MovieKind;
  kind: MapKind;
  look: Look;
  /** 停在第幾秒（轉一圈用） */
  at: number;
  /** 轉一圈幾秒 */
  seconds: number;
}
export const movieSeconds = (d: GymDoc, o: Pick<MoviePlan, 'what' | 'seconds'>): number =>
  o.what === 'spin' ? o.seconds : clipNow(d).seconds / (d.speed / 100);

export async function exportMoving(
  stage: GymStage,
  d: GymDoc,
  o: MoviePlan,
  set: ExportSettings,
  ctx: ExportContext,
): Promise<ExportOutput> {
  const kit = kitFor(d);
  const size = movieSize(d, o.what);
  const movie = set.format === 'mp4';
  const duration = movieSeconds(d, o);
  const { seconds } = clipNow(d);
  const still = shotAt(d, kit, o.at);
  /* 繞一圈時用最遠的那個距離，大小才不會一直變 */
  const spins = Array.from({ length: o.what === 'spin' ? 12 : 0 }, (_, i) =>
    stage.frameLook([still], { ...o.look, yaw: o.look.yaw + i * 30 }, aspectOf(d.aspect)),
  );
  const mid = (k: 0 | 1 | 2) => spins.reduce((sum, l) => sum + l.at[k], 0) / spins.length;
  const orbit: Look = {
    ...o.look,
    far: Math.max(...spins.map((l) => l.far)) * 1.06,
    at: [mid(0), mid(1), mid(2)],
  };
  const sides = o.what === 'pair' ? [false, true].map((wrong) => ({ ...d, wrong })) : [d];
  const clip: PictureClip = {
    ...size,
    duration,
    loop: true,
    frame: () => ({ ...size, items: [] }),
    render: (g, t) => {
      const { width, height } = g.canvas;
      const wide = Math.round(width / sides.length);
      g.setTransform(1, 0, 0, 1, 0, 0);
      if (movie) {
        g.fillStyle = d.backdrop ? d.background : '#ffffff';
        g.fillRect(0, 0, width, height);
      }
      sides.forEach((doc, i) => {
        const spin = o.what === 'spin';
        const shot = shoot(doc, {
          kind: o.kind,
          look: spin ? { ...orbit, yaw: orbit.yaw + (t / duration) * 360 } : o.look,
          width: wide,
          height,
          shot: spin ? still : shotAt(doc, kit, (t / duration) * seconds),
        });
        g.drawImage(shot, i * wide, 0);
      });
    },
  };
  const more = { motion: '', spin: '_轉一圈', pair: '_正確與錯誤' }[o.what];
  const name = `${nameOf(d)}${more}`;
  if (movie) {
    const { exportClipMovie } = await import('@/ui/clipMovie');
    return exportClipMovie(
      clip,
      null,
      { format: 'mp4', fps: set.fps, name, fallback: S.file, scale: set.scale },
      ctx,
    );
  }
  const r = await exportAnimation(
    { ...size, duration, loop: true, render: clip.render! },
    {
      format: set.format as AnimationExportFormat,
      fps: set.fps,
      plays: set.plays,
      scale: set.scale,
      quantize: set.quantize,
      webpQuality: 0.88,
      fileName: name,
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
    duration: r.duration,
  };
}

/* ---------- 3D 檔 ---------- */

/** glb＝整段動作（有骨架）、still＝現在這一刻、bvh＝只有動作 */
export type ModelFormat = 'glb' | 'still' | 'bvh';
export async function exportModel(
  stage: GymStage,
  d: GymDoc,
  format: string,
  seconds: number,
): Promise<ExportOutput> {
  const shot = shotAt(d, kitFor(d), seconds);
  const name = nameOf(d);
  /* 太快的那一種錯誤：一輪只要一半的時間 */
  const fast = d.mistake === FAST && d.wrong ? 2 : 1;
  const long = clipNow(d).seconds / (d.speed / 100) / fast;
  if (format === 'bvh') {
    const { toBvh } = await import('./rigfile');
    return {
      blob: new Blob([toBvh(shot, long)], { type: 'text/plain' }),
      fileName: `${name}.bvh`,
    };
  }
  const glb = (bytes: Uint8Array) =>
    new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'model/gltf-binary' });
  if (format === 'still')
    return {
      blob: glb(await exportGlb(stage.model(shot))),
      fileName: `${name}_${seconds.toFixed(1)}秒.glb`,
    };
  const { movingModel } = await import('./rigfile');
  const { scene, clip } = movingModel(shot, long);
  return { blob: glb(await exportGlb(scene, { animations: [clip] })), fileName: `${name}.glb` };
}
