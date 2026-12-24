import { makeCanvas } from '@/core/image';
import type { Picture } from '@/core/vector';
import { type WorkerHandle, wrapWorker } from '@/core/worker';
import type { PictureClip } from '@/ui/PictureMotion';
import { drawFrame, FPS } from './frame';
import type { Cell, Ground } from './grid';
import type { IsoWorkerApi } from './iso.worker';
import type { IsoDoc } from './model';
import { type Rendered, render, type SceneInput } from './render';
import { type Season, THING, type ThingId } from './things';

const open = () =>
  wrapWorker<IsoWorkerApi>(
    new Worker(new URL('./iso.worker.ts', import.meta.url), { type: 'module', name: 'iso-pixel' }),
  );
let worker: WorkerHandle<IsoWorkerApi> | null = null;
/** 在 Worker 裡算整個場景 */
export async function renderAway(s: SceneInput): Promise<Rendered> {
  worker ??= open();
  const mine = worker;
  try {
    return await mine.api.render(s);
  } catch (e) {
    if (worker === mine) worker = null;
    throw e;
  }
}
/** 現成場景的縮圖用另一個 Worker，不擋住正在畫的場景；一張一張算完就關掉 */
export async function renderEach(
  list: readonly SceneInput[],
  each: (index: number, r: Rendered) => void,
  live: () => boolean,
): Promise<void> {
  const w = open();
  try {
    for (const [i, s] of list.entries()) {
      if (!live()) return;
      each(i, await w.api.render(s));
    }
  } finally {
    w.terminate();
  }
}
export const inputOf = (d: SceneInput): SceneInput => ({
  w: d.w,
  h: d.h,
  cells: d.cells,
  items: d.items,
  season: d.season,
  time: d.time,
  outline: d.outline,
  grid: d.grid,
  base: d.base,
});
type Look = Pick<IsoDoc, 'weather' | 'amount' | 'time' | 'back' | 'clear' | 'seconds'>;
export function frameCanvas(r: Rendered, d: Look, frame: number): HTMLCanvasElement {
  const px = drawFrame(r, frame, {
    frames: d.seconds * FPS,
    seconds: d.seconds,
    weather: d.weather,
    amount: d.amount,
    time: d.time,
    back: d.clear ? null : d.back,
  });
  const c = document.createElement('canvas');
  c.width = r.width;
  c.height = r.height;
  c.getContext('2d')?.putImageData(
    new ImageData(px as Uint8ClampedArray<ArrayBuffer>, r.width, r.height),
    0,
    0,
  );
  return c;
}
/** 一個像素放大成 k × k，不糊掉 */
export function enlarge(c: HTMLCanvasElement, k: number): Picture {
  const width = c.width * k;
  const height = c.height * k;
  let big: CanvasImageSource = c;
  if (k > 1) {
    const out = makeCanvas(width, height);
    const ctx = out.getContext('2d') as CanvasRenderingContext2D;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(c, 0, 0, width, height);
    big = out as HTMLCanvasElement;
  }
  return {
    width,
    height,
    items: [{ type: 'image', source: big as HTMLCanvasElement, x: 0, y: 0, w: width, h: height }],
  };
}
export function sceneClip(r: Rendered, d: Look, scale: number): PictureClip {
  const frames = d.seconds * FPS;
  const kept = new Map<number, HTMLCanvasElement>();
  const at = (t: number) => {
    const i = Math.floor(t * FPS + 0.001) % frames;
    let c = kept.get(i);
    if (!c) {
      c = frameCanvas(r, d, i);
      kept.set(i, c);
    }
    return c;
  };
  return {
    width: r.width * scale,
    height: r.height * scale,
    duration: d.seconds,
    loop: true,
    frame: (t) => enlarge(at(t), scale),
    render: (ctx, t) => {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(at(t), 0, 0, r.width * scale, r.height * scale);
    },
  };
}
/** 四周空的地方切掉 */
function trim(c: HTMLCanvasElement, pad = 1): HTMLCanvasElement {
  const ctx = c.getContext('2d')!;
  const { data, width, height } = ctx.getImageData(0, 0, c.width, c.height);
  let [x0, y0, x1, y1] = [width, height, -1, -1];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if (data[(y * width + x) * 4 + 3]) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
  if (x1 < 0) return c;
  const out = document.createElement('canvas');
  out.width = x1 - x0 + 1 + pad * 2;
  out.height = y1 - y0 + 1 + pad * 2;
  out.getContext('2d')?.drawImage(c, pad - x0, pad - y0);
  return out;
}
const small = new Map<string, HTMLCanvasElement>();
const PLAIN = { time: 'day', outline: true, grid: false } as const;
const STILL: Look = {
  weather: 'none',
  amount: 0,
  time: 'day',
  back: '#ffffff',
  clear: true,
  seconds: 2,
};
/** 單獨一個東西（透明背景），畫過就記著 */
export function thingCanvas(k: ThingId, c: number, r: number, season: Season): HTMLCanvasElement {
  const key = `${k} ${c} ${r} ${season}`;
  let out = small.get(key);
  if (!out) {
    const t = THING[k];
    const [w, h] = r % 2 ? [t.h, t.w] : [t.w, t.h];
    const cells: Cell[] = Array.from({ length: w * h }, () => ({ g: 'none', z: 0 }));
    out = trim(
      frameCanvas(
        render({ ...PLAIN, w, h, cells, items: [{ k, x: 0, y: 0, r, c }], season, base: 0 }),
        STILL,
        0,
      ),
    );
    if (small.size > 600) small.clear();
    small.set(key, out);
  }
  return out;
}
/** 一種地面的小方塊 */
export function groundCanvas(g: Ground, season: Season): HTMLCanvasElement {
  const key = `ground ${g} ${season}`;
  let out = small.get(key);
  if (!out) {
    const cells: Cell[] = Array.from({ length: 4 }, () => ({ g, z: 0 }));
    out = trim(
      frameCanvas(render({ ...PLAIN, w: 2, h: 2, cells, items: [], season, base: 1 }), STILL, 0),
    );
    small.set(key, out);
  }
  return out;
}
/** 縮圖：放在中間，放得下就照整數倍放大 */
export function drawThumb(ctx: CanvasRenderingContext2D, c: HTMLCanvasElement, cover = false) {
  const { width: w, height: h } = ctx.canvas;
  const raw = cover
    ? Math.max(w / c.width, h / c.height)
    : Math.min((w - 4) / c.width, (h - 4) / c.height);
  const k = !cover && raw >= 1 ? Math.min(3, Math.floor(raw)) : raw;
  ctx.imageSmoothingEnabled = k < 1;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    c,
    Math.round((w - c.width * k) / 2),
    Math.round((h - c.height * k) / 2),
    c.width * k,
    c.height * k,
  );
}
