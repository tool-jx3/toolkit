import type { AssetStore } from '@/core/assets';
import { makeCanvas } from '@/core/image';
import type { Picture } from '@/core/vector';
import { type WorkerHandle, wrapWorker } from '@/core/worker';
import type { PictureClip } from '@/ui/PictureMotion';
import { type Made, type MapId, type Photo, type Recipe, seamless } from './make';
import type { MakeWorkerApi } from './make.worker';
import type { ShapeId } from './model';
import { drawSolid } from './solid';

let worker: WorkerHandle<MakeWorkerApi> | null = null;
let busy = 0;
/** 在 Worker 裡做；換了設定就不等前一次 */
export async function makeAway(r: Recipe, size: number, photo: Photo | null): Promise<Made> {
  if (busy && worker) {
    worker.terminate();
    worker = null;
    busy = 0;
  }
  worker ??= wrapWorker<MakeWorkerApi>(
    new Worker(new URL('./make.worker.ts', import.meta.url), { type: 'module', name: 'texture' }),
  );
  const mine = worker;
  busy++;
  try {
    return await mine.api.make(r, size, photo);
  } catch (e) {
    if (worker === mine) worker = null;
    throw e;
  } finally {
    if (worker === mine) busy--;
  }
}
export function toCanvas(data: Uint8ClampedArray, size: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  c.getContext('2d')?.putImageData(
    new ImageData(data as Uint8ClampedArray<ArrayBuffer>, size, size),
    0,
    0,
  );
  return c;
}
/** 自己的圖 → 四邊接得起來的正方形 */
export async function readPhoto(
  assets: AssetStore,
  id: string,
  overlap: number,
  even: number,
): Promise<Photo | null> {
  const img = await assets.bitmap(id);
  if (!img) return null;
  const w = img.width;
  const h = img.height;
  const k = Math.min(1, 1600 / Math.min(w, h));
  const cw = Math.max(16, Math.round(w * k));
  const ch = Math.max(16, Math.round(h * k));
  const ctx = makeCanvas(cw, ch).getContext('2d') as CanvasRenderingContext2D;
  /* 透明的地方當白色 */
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, cw, ch);
  ctx.drawImage(img, 0, 0, cw, ch);
  return seamless(ctx.getImageData(0, 0, cw, ch).data, cw, ch, overlap / 100, even / 100);
}
export const onePicture = (art: HTMLCanvasElement): Picture => ({
  width: art.width,
  height: art.height,
  items: [{ type: 'image', source: art, x: 0, y: 0, w: art.width, h: art.height }],
});
/** 鋪開好幾張（大張的先縮小，免得圖太大） */
export function tiledPicture(art: HTMLCanvasElement, count: number): Picture {
  const s = Math.min(art.width, Math.floor(3072 / count));
  let source = art;
  if (s !== art.width) {
    source = document.createElement('canvas');
    source.width = s;
    source.height = s;
    source.getContext('2d')?.drawImage(art, 0, 0, s, s);
  }
  return {
    width: s * count,
    height: s * count,
    items: Array.from({ length: count * count }, (_, i) => ({
      type: 'image' as const,
      source,
      x: (i % count) * s,
      y: Math.floor(i / count) * s,
      w: s,
      h: s,
    })),
  };
}
/** 貼圖縮小（平均），遠處才不會閃 */
function shrink(m: Made, size: number): Made {
  if (m.size <= size) return m;
  const k = m.size / size;
  const out = { size } as Made;
  for (const id of ['base', 'normal', 'rough', 'ao', 'metal', 'glow'] as const) {
    const a = new Uint8ClampedArray(size * size * 4).fill(255);
    for (let y = 0, i = 0; y < size; y++)
      for (let x = 0; x < size; x++, i += 4)
        for (let c = 0; c < 3; c++) {
          let sum = 0;
          for (let j = 0; j < k; j++)
            for (let q = 0; q < k; q++) sum += m[id][((y * k + j) * m.size + x * k + q) * 4 + c]!;
          a[i + c] = sum / (k * k);
        }
    out[id] = a;
  }
  return out;
}
export const CLIP_SIZE = 480;
export function solidClip(made: Made, shape: ShapeId, seconds: number, flip: boolean): PictureClip {
  const m = shrink(made, 512);
  const image = new ImageData(CLIP_SIZE, CLIP_SIZE);
  const own = document.createElement('canvas');
  own.width = CLIP_SIZE;
  own.height = CLIP_SIZE;
  return {
    width: CLIP_SIZE,
    height: CLIP_SIZE,
    duration: seconds,
    loop: true,
    frame: () => ({ width: CLIP_SIZE, height: CLIP_SIZE, items: [] }),
    render: (ctx, t) => {
      drawSolid(image.data, CLIP_SIZE, m, shape, (t / seconds) % 1, flip);
      own.getContext('2d')?.putImageData(image, 0, 0);
      ctx.drawImage(own, 0, 0);
    },
  };
}
export const mapCanvas = (m: Made, id: MapId): HTMLCanvasElement => toCanvas(m[id], m.size);
