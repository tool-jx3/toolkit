/** 匯出（規格 3.7）：幾種圖 × 幾個角度的圖片、會動的圖、3D 檔。 */
import { type AngleId, angleOf } from '@/core/doll/angles';
import type { Crop, Look } from '@/core/doll/stage';
import { throwIfAborted } from '@/core/encode/cancel';
import { safeFileName } from '@/core/files';
import { canvasToBlob } from '@/core/image';
import { exportGlb } from '@/core/three';
import { exportAnimation } from '@/core/timeline';
import { encodeMovie, findMoviePlan } from '@/core/video';
import type { ExportBatchOutput, ExportContext, ExportOutput, ExportSettings } from '@/ui';
import { aspectOf, type ClothDoc, frameSize } from './model';
import { record, settled } from './runner';
import type { ClothKind, ClothStage } from './stage';
import { ANGLE_LABEL, S, VIEW_LABEL } from './strings';

export const MAX_SIDE = 4096;
/** 會動的圖長邊多大 */
export const MOVING = 640;

export interface Plan {
  kinds: readonly ClothKind[];
  angles: readonly AngleId[];
  flip: boolean;
  crop: Crop;
  look: Look;
  sheet: boolean;
  names: boolean;
}
const nameOf = (d: ClothDoc) =>
  safeFileName(d.title.trim() || S.file, { fallback: S.file, maxLength: 40 });
const page = (width: number, height: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error(S.noCanvas);
  return { canvas, ctx };
};
export const shootOf = (
  stage: ClothStage,
  d: ClothDoc,
  kind: ClothKind,
  look: Look,
  size: { width: number; height: number },
): HTMLCanvasElement =>
  stage.shoot({ kind, doc: d, figures: [], look, ...size, live: d } as Parameters<
    ClothStage['shoot']
  >[0]);

/** 排成一張時每一格多大 */
export function sheetSize(
  size: { width: number; height: number },
  cols: number,
  rows: number,
  names: boolean,
) {
  const k = Math.min(
    1,
    MAX_SIDE / (size.width * cols),
    (MAX_SIDE - rows * 60) / (size.height * rows),
  );
  const cell = { width: Math.floor(size.width * k), height: Math.floor(size.height * k) };
  const head = names ? Math.round(Math.max(22, Math.min(60, cell.width * 0.07))) : 0;
  return { width: cell.width * cols, height: (cell.height + head) * rows, cell, head };
}

export async function exportPictures(
  stage: ClothStage,
  d: ClothDoc,
  plan: Plan,
  set: ExportSettings,
  { signal, onProgress }: Pick<ExportContext, 'signal' | 'onProgress'>,
): Promise<ExportOutput | ExportBatchOutput> {
  /* 正在垂下來的時候等它靜下來；有風、有動作時就是現在這一刻 */
  if (d.motion === 'none' && !d.wind.power) await settled();
  throwIfAborted(signal);
  const base = frameSize(d);
  const size = {
    width: Math.round((base.width * set.scale) / 8) * 8,
    height: Math.round((base.height * set.scale) / 8) * 8,
  };
  if (Math.max(size.width, size.height) > MAX_SIDE)
    throw new Error(`單邊最多 ${MAX_SIDE} px，請把尺寸縮小。`);
  const shots = plan.angles.map((angle) => {
    const a = angleOf(angle, plan.flip);
    return {
      angle,
      look: a
        ? stage.fitLive(d, { ...a, fov: plan.look.fov }, aspectOf(d.aspect), plan.crop)
        : plan.look,
    };
  });
  const name = nameOf(d);
  const type = `image/${set.format}`;
  const ext = set.format === 'jpeg' ? 'jpg' : set.format;
  const total = shots.length * plan.kinds.length;
  let done = 0;
  const step = async () => {
    onProgress(++done / total);
    await new Promise((r) => setTimeout(r));
    throwIfAborted(signal);
  };
  const paint = (
    ctx: CanvasRenderingContext2D,
    kind: ClothKind,
    look: Look,
    x: number,
    y: number,
    s: { width: number; height: number },
  ) => {
    /* JPEG 不能透明：沒有底色時墊白的 */
    if (set.format === 'jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x, y, s.width, s.height);
    }
    ctx.drawImage(shootOf(stage, d, kind, look, s), x, y);
  };
  if (plan.sheet && total > 1) {
    const [cols, rows] =
      plan.kinds.length > 1 && shots.length > 1
        ? [plan.kinds.length, shots.length]
        : [Math.min(total, 4), Math.ceil(total / 4)];
    const s = sheetSize(size, cols, rows, plan.names);
    const { canvas, ctx } = page(s.width, s.height);
    if (d.backdrop || set.format === 'jpeg') {
      ctx.fillStyle = d.background;
      ctx.fillRect(0, 0, s.width, s.height);
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let i = 0;
    for (const { angle, look } of shots)
      for (const kind of plan.kinds) {
        const x = (i % cols) * s.cell.width;
        const y = Math.floor(i / cols) * (s.cell.height + s.head);
        paint(ctx, kind, look, x, y + s.head, s.cell);
        if (s.head) {
          ctx.fillStyle = '#2b2622';
          ctx.fillRect(x, y, s.cell.width, s.head);
          ctx.fillStyle = '#ffffff';
          ctx.font = `600 ${Math.round(s.head * 0.5)}px "Noto Sans TC", sans-serif`;
          const words = [
            ...(plan.kinds.length > 1 || shots.length === 1 ? [VIEW_LABEL[kind]] : []),
            ...(shots.length > 1 ? [ANGLE_LABEL[angle]] : []),
          ];
          ctx.fillText(words.join('・'), x + s.cell.width / 2, y + s.head / 2);
        }
        i++;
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
  for (const { angle, look } of shots)
    for (const kind of plan.kinds) {
      const { canvas, ctx } = page(size.width, size.height);
      paint(ctx, kind, look, 0, 0, size);
      const tail = [
        ...(plan.kinds.length > 1 ? [VIEW_LABEL[kind]] : []),
        ...(shots.length > 1 ? [ANGLE_LABEL[angle]] : []),
      ];
      files.push({
        blob: await canvasToBlob(canvas, type, 0.93),
        fileName: `${[name, ...tail].join('_')}.${ext}`,
        ...size,
      });
      await step();
    }
  return files.length === 1 ? files[0]! : { files, zipName: name };
}

export function movieSize(d: Pick<ClothDoc, 'aspect'>): { width: number; height: number } {
  const a = aspectOf(d.aspect);
  const even = (v: number) => Math.round(v / 2) * 2;
  return a >= 1
    ? { width: MOVING, height: even(MOVING / a) }
    : { width: even(MOVING * a), height: MOVING };
}
/** 從現在開始錄幾秒 */
export async function exportMoving(
  stage: ClothStage,
  d: ClothDoc,
  o: { kind: ClothKind; look: Look; seconds: number },
  set: ExportSettings,
  { signal, onProgress }: ExportContext,
): Promise<ExportOutput> {
  const count = Math.max(2, Math.round(o.seconds * set.fps));
  const list = await record(
    count,
    set.fps,
    () => throwIfAborted(signal),
    (k) => onProgress(k * 0.5),
  );
  const base = movieSize(d);
  const at = (i: number, width: number, height: number) => {
    stage.show(list[Math.max(0, Math.min(count - 1, i))]!);
    return shootOf(stage, d, o.kind, o.look, { width, height });
  };
  const half = (k: number) => onProgress(0.5 + k * 0.5);
  const name = nameOf(d);
  if (set.format === 'mp4') {
    const size = {
      width: Math.floor((base.width * set.scale) / 2) * 2,
      height: Math.floor((base.height * set.scale) / 2) * 2,
    };
    const shape = { ...size, fps: set.fps };
    const plan = await findMoviePlan({
      ...shape,
      audio: null,
      videoCodecs: ['avc1'],
      profiles: ['high', 'main', 'baseline'],
    }).catch(() => null);
    if (!plan) throw new Error('這個瀏覽器不能存 MP4，請改用 GIF、WebP 或 APNG。');
    throwIfAborted(signal);
    const { canvas, ctx } = page(size.width, size.height);
    const blob = await encodeMovie({
      ...shape,
      plan,
      frameCount: count,
      signal,
      audio: null,
      keyFrameInterval: set.fps,
      renderFrame: (i: number) => {
        ctx.fillStyle = d.backdrop ? d.background : '#ffffff';
        ctx.fillRect(0, 0, size.width, size.height);
        ctx.drawImage(at(i, size.width, size.height), 0, 0);
        return canvas;
      },
      onProgress: (a: number, b: number) => half(a / b),
    });
    return { blob, fileName: `${name}.mp4`, ...size, frames: count, duration: count / set.fps };
  }
  const r = await exportAnimation(
    {
      ...base,
      duration: count / set.fps,
      loop: true,
      render: (ctx, t) => {
        const { width, height } = ctx.canvas;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(at(Math.round(t * set.fps), width, height), 0, 0);
      },
    },
    {
      format: set.format as 'gif' | 'webp' | 'apng',
      fps: set.fps,
      plays: set.plays,
      scale: set.scale,
      quantize: set.quantize,
      webpQuality: 0.86,
      background: null,
      fileName: name,
      signal,
      onProgress: half,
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

export async function exportModel(stage: ClothStage, d: ClothDoc): Promise<ExportOutput> {
  if (d.motion === 'none' && !d.wind.power) await settled();
  const g = stage.model(d);
  const bytes = await exportGlb(g);
  return {
    blob: new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'model/gltf-binary' }),
    fileName: `${nameOf(d)}.glb`,
  };
}
