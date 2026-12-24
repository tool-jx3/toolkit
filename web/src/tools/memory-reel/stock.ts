/** 照片、內建範例圖、顆粒：先準備好，畫每一格時直接貼 */
import type { Picture } from '@/core/vector';
import { drawPicture } from '@/core/vector';
import { heroineSample } from '@/core/vector/heroineSamples';
import type { Bitmap } from '@/core/vector/kit';
import { type SceneOptions, scenery } from '@/core/vector/scenery';
import { applyTone, type Stock } from './art';
import type { ReelDoc, Tone } from './model';

const SAMPLES: readonly (Pick<SceneOptions, 'scene' | 'time'> & { who?: number })[] = [
  { scene: 'village', time: 'day' },
  { scene: 'sea', time: 'dusk', who: 0 },
  { scene: 'forest', time: 'night' },
  { scene: 'city', time: 'night', who: 1 },
  { scene: 'snow', time: 'dawn' },
  { scene: 'ruins', time: 'dusk', who: 2 },
  { scene: 'mountain', time: 'dawn' },
  { scene: 'desert', time: 'day' },
];
const canvasOf = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};
const samples = new Map<number, HTMLCanvasElement>();
/** 內建的範例圖（沒有放照片的那幾張） */
export function sampleOf(i: number): HTMLCanvasElement {
  const n = i % SAMPLES.length;
  let c = samples.get(n);
  if (!c) {
    const s = SAMPLES[n]!;
    const [w, h] = [1200, 800];
    c = canvasOf(w, h);
    const g = c.getContext('2d')!;
    const back: Picture = {
      width: w,
      height: h,
      items: scenery(w, h, {
        ...s,
        seed: 30 + n,
        mist: 30,
        layers: 4,
        light: { x: 0.68, y: 0.3 },
        clouds: 40,
        front: true,
        details: true,
      }),
    };
    drawPicture(g, back);
    if (s.who !== undefined) {
      const p = heroineSample(s.who);
      const k = 0.92;
      const one = canvasOf(p.width, p.height);
      drawPicture(one.getContext('2d')!, p);
      const hh = h * k;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.drawImage(one, w * 0.14, h * 0.18, (hh * p.width) / p.height, hh);
    }
    samples.set(n, c);
  }
  return c;
}
/** 縮小、調顏色過的圖；同一張同一種顏色只做一次 */
const toned = new WeakMap<CanvasImageSource & object, Map<Tone, Bitmap>>();
const SIDE = 1920;
function tint(src: ImageBitmap | HTMLCanvasElement, tone: Tone): Bitmap {
  let list = toned.get(src);
  if (!list) {
    list = new Map();
    toned.set(src, list);
  }
  const old = list.get(tone);
  if (old) return old;
  const k = Math.min(1, SIDE / Math.max(src.width, src.height));
  const c = canvasOf(
    Math.max(1, Math.round(src.width * k)),
    Math.max(1, Math.round(src.height * k)),
  );
  const g = c.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(src, 0, 0, c.width, c.height);
  if (tone !== 'color') {
    const px = g.getImageData(0, 0, c.width, c.height);
    applyTone(px.data, tone);
    g.putImageData(px, 0, 0);
  }
  const made = { source: c, width: c.width, height: c.height };
  list.set(tone, made);
  return made;
}
let grain: HTMLCanvasElement[] | null = null;
function grainTiles(): HTMLCanvasElement[] {
  grain ??= Array.from({ length: 4 }, () => {
    const c = canvasOf(360, 360);
    const g = c.getContext('2d')!;
    const px = g.createImageData(360, 360);
    for (let i = 0; i < px.data.length; i += 4) {
      const v = Math.random() + Math.random() - 1;
      px.data[i] = px.data[i + 1] = px.data[i + 2] = v > 0 ? 255 : 0;
      px.data[i + 3] = Math.abs(v) * 110;
    }
    g.putImageData(px, 0, 0);
    return c;
  });
  return grain;
}
export function stockOf(d: ReelDoc, bitmaps: ReadonlyMap<string, ImageBitmap>): Stock {
  const src = d.slides.map((s, i) => (s.image && bitmaps.get(s.image.id)) || sampleOf(i));
  return {
    photos: src.map((b) => tint(b, d.tone)),
    gray: d.forget ? src.map((b) => tint(b, 'mono')) : null,
    grain: grainTiles(),
  };
}
