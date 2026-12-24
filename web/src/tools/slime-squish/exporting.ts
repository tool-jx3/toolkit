/** 匯出：現在的樣子、動作或錄影的動畫、整組動作的 ZIP */
import { throwIfAborted } from '@/core/encode/cancel';
import { safeFileName, type ZipEntry, zipFiles } from '@/core/files';
import { canvasToBlob } from '@/core/image';
import { exportAnimation } from '@/core/timeline';
import { encodeMovie, findMoviePlan } from '@/core/video';
import type { ExportContext, ExportOutput, ExportSettings } from '@/ui';
import type { ZipProgress, ZipResult } from '@/ui/useZipJob';
import type { PaintTarget } from './engine';
import type { Mood } from './face';
import type { Shot } from './look';
import { aspectOf, type SlimeDoc } from './model';
import type { MoveKind } from './play';
import { lease, type Rig, viewNow } from './session';
import { MOVE_LABEL, S } from './strings';

const STILL = 1200;
const MOVING = 480;
export const MAX_SIDE = 4096;
export const isMoving = (format: string): boolean => format !== 'png' && format !== 'jpeg';
export function viewSize(
  d: Pick<SlimeDoc, 'aspect'>,
  format: string,
): { width: number; height: number } {
  const a = aspectOf(d.aspect);
  const long = isMoving(format) ? MOVING : STILL;
  return a >= 1
    ? { width: long, height: Math.round(long / a) }
    : { width: Math.round(long * a), height: long };
}
export const baseName = (d: Pick<SlimeDoc, 'title'>): string =>
  safeFileName(d.title.trim() || S.name, { fallback: S.name, maxLength: 40 });

function page(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
  return { canvas, ctx };
}
/** 讓畫面先喘一口氣（進度條才會動） */
const breathe = () => new Promise<void>((done) => setTimeout(done, 0));

/** 算好整段動畫的每一格 */
export function shotsOf(
  rig: Rig,
  d: SlimeDoc,
  fps: number,
  move: MoveKind = d.move,
  take = d.from === 'take' ? d.take : null,
): Shot[] {
  return rig.toy.bake({ move, take, fps, laps: d.laps, cam: viewNow().cam });
}
export const secondsOf = (rig: Rig, d: SlimeDoc): number =>
  d.from === 'take' && d.take
    ? d.take.ticks / 60
    : rig.kit.moves[d.move].seconds * (rig.kit.moves[d.move].loop ? d.laps : 1);

interface Encode {
  format: 'gif' | 'webp' | 'apng';
  fps: number;
  plays: number;
  scale: number;
  quantize: boolean;
}
function encodeShots(
  rig: Rig,
  shots: Shot[],
  size: { width: number; height: number },
  set: Encode,
  fileName: string,
  { signal, onProgress }: ExportContext,
) {
  const seconds = shots.length / set.fps;
  return exportAnimation(
    {
      ...size,
      duration: seconds,
      loop: true,
      render: (ctx, t) =>
        rig.engine.shoot(
          ctx as PaintTarget,
          ctx.canvas.width,
          ctx.canvas.height,
          shots[Math.min(shots.length - 1, Math.round(t * set.fps))],
        ),
    },
    {
      ...set,
      webpQuality: 0.88,
      /* GIF 只有「有」和「沒有」：透光的身體要留著 */
      gifAlphaThreshold: 56,
      fileName,
      signal,
      onProgress,
    },
  );
}

export async function exportView(
  rig: Rig,
  d: SlimeDoc,
  set: ExportSettings,
  ctx: ExportContext,
): Promise<ExportOutput> {
  const base = viewSize(d, set.format);
  const width = Math.round(base.width * set.scale);
  const height = Math.round(base.height * set.scale);
  if (Math.max(width, height) > MAX_SIDE)
    throw new Error(`單邊最多 ${MAX_SIDE} px，請把尺寸縮小。`);
  lease.busy = true;
  const own = d.look;
  /** JPEG、MP4 沒有透明：鋪上背景的顏色 */
  const solid = own.backdrop === 'none' && (set.format === 'jpeg' || set.format === 'mp4');
  try {
    if (solid) rig.engine.setLook({ ...own, backdrop: 'color' }, rig.toy.body, rig.toy.mesh);
    if (!isMoving(set.format)) {
      const p = page(width, height);
      rig.engine.shoot(p.ctx, width, height, rig.toy.shot(viewNow().cam, viewNow().view));
      const blob = await canvasToBlob(p.canvas, `image/${set.format}`, 0.93);
      const ext = set.format === 'jpeg' ? 'jpg' : set.format;
      return { blob, fileName: `${baseName(d)}.${ext}`, width, height };
    }
    await breathe();
    const shots = shotsOf(rig, d, set.fps);
    if (d.fit) rig.kit.fit(rig.toy, rig.engine, shots, aspectOf(d.aspect));
    const what = d.from === 'take' && d.take ? '錄影' : MOVE_LABEL[d.move];
    const name = `${baseName(d)}_${what}`;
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
      throwIfAborted(ctx.signal);
      const p = page(size.width, size.height);
      const blob = await encodeMovie({
        ...shape,
        plan,
        frameCount: shots.length,
        signal: ctx.signal,
        audio: null,
        keyFrameInterval: set.fps,
        renderFrame: (i: number) => {
          rig.engine.shoot(p.ctx, size.width, size.height, shots[i]);
          return p.canvas;
        },
        onProgress: (done: number, total: number) => ctx.onProgress(done / total),
      });
      return {
        blob,
        fileName: `${name}.mp4`,
        ...size,
        frames: shots.length,
        duration: shots.length / set.fps,
      };
    }
    const r = await encodeShots(rig, shots, base, set as Encode, name, ctx);
    return {
      blob: r.blob,
      fileName: r.fileName,
      width: r.width,
      height: r.height,
      frames: r.frames,
      duration: r.duration,
    };
  } finally {
    if (solid) rig.engine.setLook(own, rig.toy.body, rig.toy.mesh);
    lease.busy = false;
    rig.redraw();
  }
}

/* ---------- 整組 ---------- */

/** 打怪時會用到的四個動作；待機用現在選的（不會循環的換成呼吸） */
export const setMoves = (rig: Rig, d: SlimeDoc): { move: MoveKind; label: string }[] => [
  { move: rig.kit.moves[d.move].loop && d.move !== 'still' ? d.move : 'breathe', label: '待機' },
  { move: 'attack', label: '攻擊' },
  { move: 'hurt', label: '被打' },
  { move: 'melt', label: '倒下' },
];
export const SET_MOODS: readonly { mood: Mood; label: string }[] = [
  { mood: 'normal', label: '平常' },
  { mood: 'happy', label: '開心' },
  { mood: 'angry', label: '生氣' },
  { mood: 'surprise', label: '嚇到' },
  { mood: 'ouch', label: '好痛' },
  { mood: 'dizzy', label: '頭暈' },
];
export interface SetOptions {
  format: 'webp' | 'apng' | 'gif';
  side: number;
  fps: number;
  moods: boolean;
}
export async function exportSet(
  rig: Rig,
  d: SlimeDoc,
  o: SetOptions,
  { signal, onProgress }: ZipProgress,
): Promise<ZipResult> {
  lease.busy = true;
  try {
    const list = setMoves(rig, d);
    const a = aspectOf(d.aspect);
    const size = {
      width: Math.round(a >= 1 ? o.side : o.side * a),
      height: Math.round(a >= 1 ? o.side / a : o.side),
    };
    onProgress(0, '算動作');
    await breathe();
    const clips = list.map((m) => shotsOf(rig, { ...d, laps: 1 }, o.fps, m.move, null));
    /* 全部用同一個鏡頭：換圖時身體不會忽大忽小 */
    const all = clips.flat();
    if (d.fit) rig.kit.fit(rig.toy, rig.engine, all, a);
    let k = 0;
    clips.forEach((c, i) => {
      clips[i] = all.slice(k, k + c.length);
      k += c.length;
    });
    const entries: ZipEntry[] = [];
    const parts = list.length + (o.moods ? 1 : 0);
    let heavy = 0;
    for (const [i, m] of list.entries()) {
      throwIfAborted(signal);
      const once = !rig.kit.moves[m.move].loop;
      const r = await encodeShots(
        rig,
        clips[i],
        size,
        { format: o.format, fps: o.fps, plays: once ? 1 : 0, scale: 1, quantize: false },
        m.label,
        { signal, onProgress: (p) => onProgress((i + p) / parts, `做「${m.label}」`) },
      );
      if (r.blob.size > 1_000_000) heavy++;
      entries.push({ name: r.fileName, data: new Uint8Array(await r.blob.arrayBuffer()) });
    }
    if (o.moods && rig.toy.body.face.size > 0) {
      const still = clips[0][0];
      const p = page(size.width, size.height);
      for (const { mood, label } of SET_MOODS) {
        throwIfAborted(signal);
        rig.engine.shoot(p.ctx, size.width, size.height, { ...still, mood });
        const blob = await canvasToBlob(p.canvas, 'image/png');
        entries.push({
          name: `表情/${label}.png`,
          data: new Uint8Array(await blob.arrayBuffer()),
        });
      }
    }
    return {
      bytes: zipFiles(entries),
      name: `${baseName(d)}_整組動作`,
      note: heavy
        ? `有 ${heavy} 個檔案超過 1 MB，CCFOLIA 可能放不進去；把大小或格數調小。`
        : undefined,
    };
  } finally {
    lease.busy = false;
    rig.redraw();
  }
}
