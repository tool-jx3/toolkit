/** 匯出（規格 3.8）：幾種圖 × 幾個角度 × 幾個時刻的圖片、會動的圖、3D 檔。 */
import type { Look, MapKind } from '@/core/doll/stage';
import { throwIfAborted } from '@/core/encode/cancel';
import { safeFileName } from '@/core/files';
import { canvasToBlob } from '@/core/image';
import { exportGlb } from '@/core/three';
import { type AnimationExportFormat, exportAnimation } from '@/core/timeline';
import type { ExportBatchOutput, ExportContext, ExportOutput, ExportSettings } from '@/ui';
import type { PictureClip } from '@/ui/PictureMotion';
import { shoot, turnOf } from './actions';
import type { AngleId } from './angles';
import { aspectOf, clipNow, frameSize, type HandDoc, shotAt } from './model';
import type { HandStage, Shot } from './stage';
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
  sheet: boolean;
  names: boolean;
}
type Size = { width: number; height: number };
const nameOf = (d: HandDoc) =>
  safeFileName(d.title.trim() || clipNow(d).name, { fallback: S.file, maxLength: 40 });
const page = (width: number, height: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error(S.noCanvas);
  return { canvas, ctx };
};
/** 要存哪幾秒 */
export function timesOf(
  d: HandDoc,
  moments: 'now' | 'beats' | 'even',
  count: number,
  now: number,
): number[] {
  const c = clipNow(d);
  if (moments === 'now') return [now];
  if (moments === 'beats') return [...c.beats];
  /* 首尾接得起來的，最後一格就是第一格，不用重複 */
  const n = c.loop ? count : count - 1;
  return Array.from({ length: count }, (_, i) => (c.seconds * i) / n);
}

/** 排成一張時幾欄幾列：有兩種以上在變，最後一種排成一列 */
export function gridOf(times: number, angles: number, kinds: number): [cols: number, rows: number] {
  const total = times * angles * kinds;
  const many = [times, angles, kinds].filter((n) => n > 1);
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
  words: string[];
}
function cellsOf(stage: HandStage, d: HandDoc, plan: Plan): Cell[] {
  const shots = plan.times.map((t) => shotAt(d, t));
  const looks = plan.angles.map((id) =>
    id === 'now'
      ? plan.look
      : stage.frameLook(
          shots,
          { ...turnOf(d, id, plan.times[0]!), fov: plan.look.fov },
          aspectOf(d.aspect),
        ),
  );
  return shots.flatMap((shot, t) =>
    looks.flatMap((look, a) =>
      plan.kinds.map((kind) => ({
        kind,
        look,
        shot,
        words: [
          ...(shots.length > 1 ? [`${t + 1}`] : []),
          ...(looks.length > 1 ? [ANGLE_LABEL[plan.angles[a]!]] : []),
          ...(plan.kinds.length > 1 ? [KIND_LABEL[kind]] : []),
        ],
      })),
    ),
  );
}

export async function exportPictures(
  stage: HandStage,
  d: HandDoc,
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
  const cells = cellsOf(stage, d, plan);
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
    ctx.drawImage(shoot(d, { ...c, ...s }), x, y);
  };
  if (plan.sheet && cells.length > 1) {
    const [cols, rows] = gridOf(plan.times.length, plan.angles.length, plan.kinds.length);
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

export function movieSize(d: Pick<HandDoc, 'aspect'>): Size {
  const a = aspectOf(d.aspect);
  const even = (v: number) => Math.round(v / 2) * 2;
  return a >= 1
    ? { width: MOVING, height: even(MOVING / a) }
    : { width: even(MOVING * a), height: MOVING };
}
export interface MoviePlan {
  /** 整段動作，或停住、鏡頭繞一圈 */
  what: 'motion' | 'spin';
  kind: MapKind;
  look: Look;
  /** 停在第幾秒（轉一圈用） */
  at: number;
  /** 轉一圈幾秒 */
  seconds: number;
}
export const movieSeconds = (d: HandDoc, o: Pick<MoviePlan, 'what' | 'seconds'>): number =>
  o.what === 'spin' ? o.seconds : clipNow(d).seconds / (d.speed / 100);

export async function exportMoving(
  stage: HandStage,
  d: HandDoc,
  o: MoviePlan,
  set: ExportSettings,
  ctx: ExportContext,
): Promise<ExportOutput> {
  const size = movieSize(d);
  const movie = set.format === 'mp4';
  const duration = movieSeconds(d, o);
  const still = shotAt(d, o.at);
  /* 繞一圈時用最遠的那個距離，大小才不會一直變 */
  const spins = Array.from({ length: 12 }, (_, i) =>
    stage.frameLook([still], { ...o.look, yaw: o.look.yaw + i * 30 }, aspectOf(d.aspect)),
  );
  const mid = (k: 0 | 1 | 2) => spins.reduce((sum, l) => sum + l.at[k], 0) / spins.length;
  const orbit: Look = {
    ...o.look,
    far: Math.max(...spins.map((l) => l.far)) * 1.06,
    at: [mid(0), mid(1), mid(2)],
  };
  const clip: PictureClip = {
    ...size,
    duration,
    loop: o.what === 'spin' || clipNow(d).loop,
    frame: () => ({ ...size, items: [] }),
    render: (g, t) => {
      const { width, height } = g.canvas;
      const spin = o.what === 'spin';
      const shot = shoot(d, {
        kind: o.kind,
        look: spin ? { ...orbit, yaw: orbit.yaw + (t / duration) * 360 } : o.look,
        width,
        height,
        shot: spin ? still : shotAt(d, (t / duration) * clipNow(d).seconds),
      });
      g.setTransform(1, 0, 0, 1, 0, 0);
      if (movie) {
        g.fillStyle = d.backdrop ? d.background : '#ffffff';
        g.fillRect(0, 0, width, height);
      }
      g.drawImage(shot, 0, 0);
    },
  };
  const name = `${nameOf(d)}${o.what === 'spin' ? '_轉一圈' : ''}`;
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
    { ...size, duration, loop: clip.loop, render: clip.render! },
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

export async function exportModel(
  stage: HandStage,
  d: HandDoc,
  seconds: number,
): Promise<ExportOutput> {
  const bytes = await exportGlb(stage.model(shotAt(d, seconds)));
  return {
    blob: new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'model/gltf-binary' }),
    fileName: `${nameOf(d)}.glb`,
  };
}
