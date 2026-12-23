/** 主角的顏色：線留著，明暗換成幾階顏色，加上立體的光；自己的圖可以用原本的顏色 */
import { type DrawableImage, imageSize } from '@/core/image';
import { createRandom } from '@/core/vector/kit';
import { PALETTES, type PaletteId } from '../model';
import { Cache, clamp, img, type Layer, layer, rgb, soften, step } from './base';
import { noiseMap } from './ground';

type Ramp = [number, number, number][];
const parse = (s: string): Ramp => s.split(' ').map(rgb);
/** 在幾階顏色之間取色 */
function pick(r: Ramp, v: number, out: Float64Array): void {
  const t = clamp(v) * (r.length - 1);
  const i = Math.min(r.length - 2, Math.floor(t));
  const f = t - i;
  for (let c = 0; c < 3; c++) out[c] = r[i]![c]! + (r[i + 1]![c]! - r[i]![c]!) * f;
}
const FIELD = 128;
let field: Float32Array | null = null;
const cache = new Cache<Layer>(18);
const METAL = new Set<PaletteId>(['gold', 'silver', 'bronze', 'dragon', 'opal', 'jade', 'ember']);

export interface Subject {
  id: string;
  src: DrawableImage;
  palette: PaletteId;
  glitter: number;
  /** 和花紋同色時的墨色、底色 */
  ink: string;
  paper: string;
}
/** 畫成 w 像素寬 */
export function subjectLayer(s: Subject, width: number): Layer {
  const size = imageSize(s.src);
  const w = Math.max(4, Math.min(1800, Math.round(width)));
  const h = Math.max(4, Math.round((w * size.height) / size.width));
  const key = [s.id, s.palette, s.glitter, s.palette === 'pattern' ? s.ink + s.paper : '', w].join(
    '|',
  );
  return cache.get(key, () => paint(s, w, h));
}
function paint(s: Subject, w: number, h: number): Layer {
  const [c, ctx] = layer(w, h, true);
  ctx.drawImage(s.src as CanvasImageSource, 0, 0, w, h);
  if (s.palette === 'original' && !s.glitter) return c;
  const image = ctx.getImageData(0, 0, w, h);
  const d = image.data;
  /* 線糊掉之後就是明暗 */
  const [flat, fc] = layer(w, h, true);
  fc.fillStyle = '#fff';
  fc.fillRect(0, 0, w, h);
  fc.drawImage(img(c), 0, 0);
  const near = Math.max(3, w / 70);
  const tones = read(soften(flat, near), w, h, 0);
  const form = read(soften(c, Math.max(5, w / 26)), w, h, 3);
  const n = w * h;
  let sum = 0;
  let count = 0;
  for (let i = 0; i < n; i += 7)
    if (d[i * 4 + 3]! > 128) {
      sum += tones[i]!;
      count++;
    }
  const mean = count ? sum / count / 255 : 0.6;
  const spec = PALETTES[s.palette] as readonly [string, string?, string?];
  const a = spec[1] ? parse(spec[1]) : null;
  const b = spec[2] ? parse(spec[2]) : null;
  field ??= noiseMap(FIELD, 3, 'field', 3);
  const metal = METAL.has(s.palette);
  const ca = new Float64Array(3);
  const cb = new Float64Array(3);
  const ink = rgb(s.ink);
  const paper = rgb(s.paper);
  const reach = Math.max(1, Math.round(w / 90));
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const o = i * 4;
      if (!d[o + 3]) continue;
      const v = (d[o]! * 0.3 + d[o + 1]! * 0.59 + d[o + 2]! * 0.11) / 255;
      if (s.palette === 'original') continue;
      if (s.palette === 'pattern') {
        for (let q = 0; q < 3; q++) d[o + q] = ink[q]! + (paper[q]! - ink[q]!) * v;
        continue;
      }
      /* 由外形推出來的坡度：左上亮、右下暗 */
      const l = form[y * w + Math.max(0, x - reach)]!;
      const r = form[y * w + Math.min(w - 1, x + reach)]!;
      const u = form[Math.max(0, y - reach) * w + x]!;
      const t = form[Math.min(h - 1, y + reach) * w + x]!;
      const slope = clamp(((r - l) * 0.75 + (t - u)) / 90, -1, 1);
      const tone = 0.52 + (tones[i]! / 255 - mean) * 1.25;
      const lit = clamp(tone + slope * 0.3, 0, 0.94);
      pick(a!, lit, ca);
      pick(b!, lit, cb);
      const f =
        field[
          (Math.floor((y / w) * FIELD * 0.9) % FIELD) * FIELD +
            (Math.floor((x / w) * FIELD) % FIELD)
        ]!;
      const mix = step(0.4, 0.62, f);
      /* 刻線 */
      const cut = 0.3 + 0.7 * clamp(v * 1.12) ** 0.8;
      const shine = metal ? clamp((lit - 0.62) * 2.6) ** 2 * v * 34 : 0;
      for (let q = 0; q < 3; q++) d[o + q] = (ca[q]! + (cb[q]! - ca[q]!) * mix) * cut + shine;
    }
  if (s.glitter) sprinkle(d, w, h, tones, s);
  ctx.putImageData(image, 0, 0);
  return c;
}
/** 取一個色版 */
function read(c: Layer, w: number, h: number, channel: number): Uint8ClampedArray {
  const ctx = c.getContext('2d') as CanvasRenderingContext2D;
  const d = ctx.getImageData(0, 0, w, h).data;
  const out = new Uint8ClampedArray(w * h);
  for (let i = 0; i < out.length; i++) out[i] = d[i * 4 + channel]!;
  return out;
}
const SPARKS = ['#ffffff', '#fff3c4', '#bff4ee', '#ffd3e6', '#cfd8ff'].map(rgb);
/** 亮的地方撒亮片：大小、顏色不一 */
function sprinkle(
  d: Uint8ClampedArray,
  w: number,
  h: number,
  tones: Uint8ClampedArray,
  s: Subject,
): void {
  const r = createRandom(`glitter-${s.id}`);
  const n = Math.round(s.glitter * 16);
  for (let k = 0; k < n; k++) {
    const x = r.next();
    const y = r.next();
    const rad = (r.next() ** 3 * 0.0044 + 0.0011) * w;
    const color = r.pick(SPARKS);
    const alpha = r.range(0.45, 1);
    const cx = x * w;
    const cy = y * h;
    const at = Math.floor(cy) * w + Math.floor(cx);
    if (d[at * 4 + 3]! < 200 || tones[at]! < 105) continue;
    for (let py = Math.floor(cy - rad - 1); py <= cy + rad + 1; py++)
      for (let px = Math.floor(cx - rad - 1); px <= cx + rad + 1; px++) {
        if (px < 0 || py < 0 || px >= w || py >= h) continue;
        const o = (py * w + px) * 4;
        const m = clamp(rad + 0.5 - Math.hypot(px + 0.5 - cx, py + 0.5 - cy)) * alpha;
        for (let q = 0; q < 3; q++) d[o + q] = d[o + q]! + (color[q]! - d[o + q]!) * m;
      }
  }
}
