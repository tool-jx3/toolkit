/** 匯出：這個畫面的圖片與動畫。畫面由引擎拍，名字用 labelKit 畫。 */
import { throwIfAborted } from '@/core/encode/cancel';
import { safeFileName } from '@/core/files';
import { fontFamilyCss } from '@/core/fonts';
import { canvasToBlob } from '@/core/image';
import { exportAnimation } from '@/core/timeline';
import { encodeMovie, findMoviePlan } from '@/core/video';
import type { ExportContext, ExportOutput, ExportSettings } from '@/ui';
import { aspectOf, type SystemDoc, systemOf } from './model';
import { pilotKit } from './pilot';
import { lease, type Ship } from './session';
import type { Aim, Shot, SkySystem } from './sky';
import { S } from './strings';

const STILL = 1920;
const MOVING = 640;
export const MAX_SIDE = 4096;

export const isMoving = (format: string): boolean =>
  format === 'gif' || format === 'webp' || format === 'apng' || format === 'mp4';
export function viewSize(
  d: Pick<SystemDoc, 'aspect'>,
  format: string,
): { width: number; height: number } {
  const a = aspectOf(d.aspect);
  const long = isMoving(format) ? MOVING : STILL;
  return a >= 1
    ? { width: long, height: Math.round(long / a) }
    : { width: Math.round(long * a), height: long };
}
export const baseName = (d: Pick<SystemDoc, 'title'>): string =>
  safeFileName(d.title.trim() || S.name, { fallback: S.name, maxLength: 40 });

function page(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
  return { canvas, ctx };
}

const drop = (c: Shot['cam']): Aim => ({ at: c.at, yaw: c.yaw, pitch: c.pitch, dist: c.dist });
/** 逛的順序：恆星，再由裡到外的行星；太多顆時挑大的 */
export function tourStops(sys: SkySystem): string[] {
  const tops = sys.bodies.filter(
    (b) => b.type === 'star' || (b.type === 'world' && !isMoon(sys, b.parent)),
  );
  const keep = new Set(
    [...tops]
      .sort((a, b) => b.re - a.re)
      .slice(0, 7)
      .map((b) => b.id),
  );
  return ['all', ...tops.filter((b) => keep.has(b.id)).map((b) => b.id)];
}
const isMoon = (sys: SkySystem, parent: string) =>
  sys.bodies.some((b) => b.id === parent && b.type === 'world');

/** 動畫第 p（0～1）格的畫面；base 是現在的畫面 */
export function shotAt(
  d: Pick<SystemDoc, 'move' | 'seconds' | 'days'>,
  sys: SkySystem,
  base: Shot,
  p: number,
  aspect: number,
): Shot {
  const body = sys.bodies.find((b) => b.id === base.cam.at);
  const drift = base.clock * 0.004 + base.turn * 0.35;
  const cam = { ...base.cam, from: null, k: 1 };
  /* 一圈接得起來的：雲和表面停在這一刻 */
  const turned = (): Shot => ({
    ...base,
    drift,
    cam: cam.ground
      ? { ...cam, ground: { ...cam.ground, az: cam.ground.az + p * 360 } }
      : { ...cam, yaw: cam.yaw + p * 360 },
  });
  if (d.move === 'around') return turned();
  if (d.move === 'spin')
    return body?.spin && !cam.ground
      ? { ...base, cam, drift, turn: base.turn + p * Math.abs(body.spin) }
      : turned();
  const t = p * d.seconds;
  const lap = Math.abs(body?.spin || 1);
  if (d.move === 'time') {
    const most = lap * d.seconds * (cam.ground ? 0.06 : 0.15);
    const spun = Math.min(d.days, most);
    return {
      ...base,
      cam,
      day: base.day + p * (cam.ground ? spun : d.days),
      turn: base.turn + p * spun,
      clock: base.clock + t,
    };
  }
  const flow = {
    ...base,
    day: base.day + p * 0.4,
    turn: base.turn + p * 0.4,
    clock: base.clock + t,
  };
  const kit = pilotKit();
  if (d.move === 'visit') {
    const to =
      body ??
      sys.bodies.find((b) => b.type === 'world' && b.spots?.length) ??
      sys.bodies.find((b) => b.type === 'world') ??
      sys.bodies[0];
    const end = body ? drop(cam) : kit.aim(sys, to.id, aspect);
    const start = kit.aim(sys, 'all', aspect);
    return {
      ...flow,
      cam: { ...end, from: start, k: Math.min(1, Math.max(0, (p - 0.06) / 0.76)) },
    };
  }
  const stops = tourStops(sys);
  const x = Math.min(stops.length - 1e-6, p * stops.length);
  const i = Math.floor(x);
  const here = kit.aim(sys, stops[i], aspect);
  const next = stops[i + 1];
  const k = Math.max(0, (x - i - 0.34) / 0.66);
  return next
    ? { ...flow, cam: { ...kit.aim(sys, next, aspect), from: here, k } }
    : { ...flow, cam: here };
}

/** 現在的畫面，畫到指定大小 */
export function paintShot(
  { engine, labels }: Pick<Ship, 'engine' | 'labels'>,
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  d: SystemDoc,
  shot: Shot,
): void {
  const { width, height } = ctx.canvas;
  engine.shoot(ctx, width, height, shot);
  if (d.names)
    labels.draw(ctx, width, height, engine.marks(shot), {
      weight: d.font.weight,
      family: fontFamilyCss(d.font.family),
      size: d.nameSize,
      focus: shot.cam.at,
    });
}

export async function exportView(
  ship: Ship,
  d: SystemDoc,
  set: ExportSettings,
  { signal, onProgress }: ExportContext,
): Promise<ExportOutput> {
  const base = viewSize(d, set.format);
  const width = Math.round(base.width * set.scale);
  const height = Math.round(base.height * set.scale);
  if (Math.max(width, height) > MAX_SIDE)
    throw new Error(`單邊最多 ${MAX_SIDE} px，請把尺寸縮小。`);
  const sys = systemOf(d);
  const aspect = aspectOf(d.aspect);
  const now = ship.pilot.shot(d);
  const still: Shot = { ...now, cam: { ...now.cam, from: null, k: 1 } };
  lease.busy = true;
  try {
    if (!isMoving(set.format)) {
      const { canvas, ctx } = page(width, height);
      paintShot(ship, ctx, d, still);
      const blob = await canvasToBlob(canvas, `image/${set.format}`, 0.93);
      const ext = set.format === 'jpeg' ? 'jpg' : set.format;
      return { blob, fileName: `${baseName(d)}.${ext}`, width, height };
    }
    const at = (p: number) => shotAt(d, sys, still, p, aspect);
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
          paintShot(ship, ctx, d, at(i / frameCount));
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
        render: (ctx, t) => paintShot(ship, ctx, d, at(t / d.seconds)),
      },
      {
        format: set.format as 'gif' | 'webp' | 'apng',
        fps: set.fps,
        plays: set.plays,
        scale: set.scale,
        quantize: set.quantize,
        webpQuality: 0.88,
        background: '#000000',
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
  } finally {
    lease.busy = false;
    ship.redraw();
  }
}
