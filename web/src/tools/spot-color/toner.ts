/** 把一張圖放到畫面的位置、去背、分色；結果記起來，只改裝飾時不用重算 */
import {
  applyMask,
  colorKeyMask,
  decontaminate,
  estimateBackground,
  makeCanvas,
} from '@/core/image';
import { canUseWorker, type WorkerHandle, wrapWorker } from '@/core/worker';
import type { Box } from './model';
import { type Inks, toneInks } from './palettes';
import { type PatternId, patternTile, TILE } from './patterns';
import { type ToneInput, type ToneParams, tonePixels } from './tone';
import type { ToneApi } from './tone.worker';

export type Canvas = HTMLCanvasElement;
export const canvasOf = (w: number, h: number): Canvas =>
  makeCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h))) as Canvas;
export const ctxOf = (c: Canvas): CanvasRenderingContext2D => {
  const x = c.getContext('2d', { willReadFrequently: true });
  if (!x) throw new Error('這個瀏覽器沒辦法建立畫布。');
  return x;
};

let worker: WorkerHandle<ToneApi> | null = null;
async function run(input: ToneInput): Promise<Uint8ClampedArray> {
  if (!canUseWorker()) {
    tonePixels(input);
    return input.data;
  }
  worker ??= wrapWorker<ToneApi>(
    new Worker(new URL('./tone.worker.ts', import.meta.url), { type: 'module' }),
  );
  try {
    return await worker.api.tone(input);
  } catch (e) {
    worker = null;
    throw e;
  }
}

/** 看一眼圖：是不是還沒去背的單色背景、有東西的範圍在哪裡 */
export function inspect(
  img: CanvasImageSource,
  w: number,
  h: number,
): { plain: boolean; box: Box } {
  const k = Math.min(1, 300 / Math.max(w, h));
  const c = canvasOf(w * k, h * k);
  const x = ctxOf(c);
  x.drawImage(img, 0, 0, c.width, c.height);
  const { data } = x.getImageData(0, 0, c.width, c.height);
  let solid = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i]! > 250) solid++;
  const back = estimateBackground(data, c.width, c.height);
  const plain = solid * 4 > data.length * 0.98 && back.ratio > 0.6;
  let [x0, y0, x1, y1] = [c.width, c.height, 0, 0];
  for (let v = 0, i = 0; v < c.height; v++)
    for (let u = 0; u < c.width; u++, i += 4) {
      const [r, g, b] = [data[i]!, data[i + 1]!, data[i + 2]!];
      const far = Math.max(
        Math.abs(r - back.color[0]),
        Math.abs(g - back.color[1]),
        Math.abs(b - back.color[2]),
      );
      if (data[i + 3]! < 24 || (plain && far < 24)) continue;
      x0 = Math.min(x0, u);
      y0 = Math.min(y0, v);
      x1 = Math.max(x1, u + 1);
      y1 = Math.max(y1, v + 1);
    }
  const box = x1 > x0 && y1 > y0 ? [x0, y0, x1 - x0, y1 - y0] : [0, 0, c.width, c.height];
  return {
    plain,
    box: {
      x: box[0]! / c.width,
      y: box[1]! / c.height,
      w: box[2]! / c.width,
      h: box[3]! / c.height,
    },
  };
}
/** 去掉單色背景（從四邊連進來的） */
function cutOut(src: Canvas): Canvas {
  const x = ctxOf(src);
  const img = x.getImageData(0, 0, src.width, src.height);
  const { color } = estimateBackground(img.data, src.width, src.height);
  const mask = colorKeyMask(img.data, src.width, src.height, { color, tolerance: 6, softness: 6 });
  const out = canvasOf(src.width, src.height);
  const clean = decontaminate(img.data, mask, color);
  const done = applyMask(clean, mask);
  ctxOf(out).putImageData(
    new ImageData(done as Uint8ClampedArray<ArrayBuffer>, src.width, src.height),
    0,
    0,
  );
  return out;
}

export interface Source {
  /** 同一張圖要一樣（快取用） */
  key: string;
  image: CanvasImageSource;
  width: number;
  height: number;
}
export interface ToneJob {
  source: Source;
  cut: boolean;
  /** 結果的大小、每 1 設計 px 是幾 px */
  width: number;
  height: number;
  scale: number;
  /** 圖的中心（結果的設計 px）、寬、度、左右相反 */
  x: number;
  y: number;
  w: number;
  turn: number;
  flip: boolean;
  inks: Inks;
  params: ToneParams;
  pattern: PatternId;
  patternSize: number;
}
const cuts = new Map<string, Canvas>();
const done = new Map<string, Canvas>();
const going = new Map<string, Promise<Canvas>>();
const keep = <V>(m: Map<string, V>, k: string, v: V, max: number): V => {
  m.delete(k);
  m.set(k, v);
  while (m.size > max) m.delete(m.keys().next().value as string);
  return v;
};
export const jobKey = (j: ToneJob): string => JSON.stringify({ ...j, source: j.source.key });
export const peekTone = (j: ToneJob): Canvas | undefined => done.get(jobKey(j));

export async function toneImage(j: ToneJob, once = false): Promise<Canvas> {
  const key = jobKey(j);
  const hit = done.get(key);
  if (hit) return keep(done, key, hit, 24);
  const now = going.get(key);
  if (now) return now;
  const p = (async () => {
    let img: CanvasImageSource = j.source.image;
    if (j.cut) {
      let c = cuts.get(j.source.key);
      if (!c) {
        const raw = canvasOf(j.source.width, j.source.height);
        ctxOf(raw).drawImage(img, 0, 0);
        c = keep(cuts, j.source.key, cutOut(raw), 3);
      }
      img = c;
    }
    const canvas = canvasOf(j.width * j.scale, j.height * j.scale);
    const x = ctxOf(canvas);
    x.imageSmoothingQuality = 'high';
    x.setTransform(j.scale, 0, 0, j.scale, 0, 0);
    x.translate(j.x, j.y);
    x.rotate((j.turn * Math.PI) / 180);
    if (j.flip) x.scale(-1, 1);
    const h = (j.w * j.source.height) / j.source.width;
    x.drawImage(img, -j.w / 2, -h / 2, j.w, h);
    x.setTransform(1, 0, 0, 1, 0, 0);
    const px = x.getImageData(0, 0, canvas.width, canvas.height);
    const data = await run({
      data: px.data,
      width: canvas.width,
      height: canvas.height,
      unit: j.scale,
      inks: toneInks(j.inks),
      params: j.params,
      tile: j.params.pattern
        ? patternTile(j.pattern, (TILE * j.patternSize * j.scale) / 100)
        : null,
    });
    x.putImageData(
      new ImageData(data as Uint8ClampedArray<ArrayBuffer>, canvas.width, canvas.height),
      0,
      0,
    );
    return once ? canvas : keep(done, key, canvas, 24);
  })().finally(() => going.delete(key));
  going.set(key, p);
  return p;
}
