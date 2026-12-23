/** 把一張圖拆成「墨線」與「外形」兩層：花紋用墨線上色、用外形遮住後面；自己的圖先變成刻線 */
import { type DrawableImage, imageSize } from '@/core/image';
import type { Shape } from '../layout';
import { Cache, clamp, img, type Layer, layer, lerp, step } from './base';

export interface Source {
  id: string;
  w: number;
  h: number;
  /** 黑色，透明度＝墨的深淺 */
  ink: Layer;
  /** 黑色，透明度＝外形 */
  sil: Layer;
  shape: Shape;
  /** 墨的平均深淺 0～1 */
  tone: number;
}
const GRID = 72;

function finish(id: string, w: number, h: number, ink: Float32Array, alpha: Float32Array): Source {
  let sum = 0;
  let n = 0;
  for (let i = 0; i < alpha.length; i++)
    if (alpha[i]! > 0.5) {
      sum += ink[i]!;
      n++;
    }
  const tone = n ? sum / n : 0.4;
  const [a, ac] = layer(w, h);
  const [b, bc] = layer(w, h);
  const da = ac.createImageData(w, h);
  const db = bc.createImageData(w, h);
  for (let i = 0; i < alpha.length; i++) {
    da.data[i * 4 + 3] = ink[i]! * 255;
    db.data[i * 4 + 3] = alpha[i]! * 255;
  }
  ac.putImageData(da, 0, 0);
  bc.putImageData(db, 0, 0);
  const cols = w >= h ? GRID : Math.max(6, Math.round((GRID * w) / h));
  const rows = w >= h ? Math.max(6, Math.round((GRID * h) / w)) : GRID;
  const data = new Uint8Array(cols * rows);
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const px = Math.min(w - 1, Math.floor(((x + 0.5) * w) / cols));
      const py = Math.min(h - 1, Math.floor(((y + 0.5) * h) / rows));
      data[y * cols + x] = alpha[py * w + px]! > 0.5 ? 1 : 0;
    }
  return { id, w, h, ink: a, sil: b, shape: { w, h, cols, rows, data }, tone };
}

/** 去背的黑白圖（素材庫的版畫、館藏物品） */
function fromPrint(id: string, src: DrawableImage): Source {
  const { width: w, height: h } = imageSize(src);
  const [, ctx] = layer(w, h, true);
  ctx.drawImage(src as CanvasImageSource, 0, 0);
  const d = ctx.getImageData(0, 0, w, h).data;
  const ink = new Float32Array(w * h);
  const alpha = new Float32Array(w * h);
  let sum = 0;
  let n = 0;
  for (let i = 0; i < ink.length; i++) {
    const a = d[i * 4 + 3]! / 255;
    alpha[i] = a;
    ink[i] = (1 - (d[i * 4]! * 0.3 + d[i * 4 + 1]! * 0.59 + d[i * 4 + 2]! * 0.11) / 255) * a;
    if (a > 0.5) {
      sum += ink[i]!;
      n++;
    }
  }
  /* 木刻黑、銅版淡：拉近一點，放在一起才像同一塊布 */
  const gain = clamp(0.44 / Math.max(0.05, sum / Math.max(1, n)), 0.74, 1.4);
  for (let i = 0; i < ink.length; i++) ink[i] = Math.min(1, ink[i]! * gain);
  return finish(id, w, h, ink, alpha);
}

const LONG = 900;
/** 自己的圖變成刻線：暗的地方線粗、更暗的地方多一組斜線，輪廓描深。tone 0～100 */
export function engrave(id: string, src: DrawableImage, tone: number): Source {
  const s = imageSize(src);
  const f = Math.min(1.5, LONG / Math.max(s.width, s.height));
  const w = Math.max(8, Math.round(s.width * f));
  const h = Math.max(8, Math.round(s.height * f));
  const [, ctx] = layer(w, h, true);
  ctx.drawImage(src as CanvasImageSource, 0, 0, w, h);
  const d = ctx.getImageData(0, 0, w, h).data;
  const lum = new Float32Array(w * h);
  const alpha = new Float32Array(w * h);
  const hist = new Uint32Array(256);
  let n = 0;
  for (let i = 0; i < lum.length; i++) {
    alpha[i] = d[i * 4 + 3]! / 255;
    const v = d[i * 4]! * 0.3 + d[i * 4 + 1]! * 0.59 + d[i * 4 + 2]! * 0.11;
    lum[i] = v / 255;
    if (alpha[i]! > 0.5) {
      hist[Math.floor(v)]!++;
      n++;
    }
  }
  const at = (q: number): number => {
    let sum = 0;
    for (let v = 0; v < 256; v++) {
      sum += hist[v]!;
      if (sum >= n * q) return v / 255;
    }
    return 1;
  };
  const lo = at(0.03);
  const hi = Math.max(lo + 0.08, at(0.96));
  const gamma = lerp(1.7, 0.62, tone / 100);
  const get = (x: number, y: number) =>
    lum[clamp(y, 0, h - 1) * w + clamp(x, 0, w - 1)]! *
      alpha[clamp(y, 0, h - 1) * w + clamp(x, 0, w - 1)]! +
    1 -
    alpha[clamp(y, 0, h - 1) * w + clamp(x, 0, w - 1)]!;
  const ink = new Float32Array(w * h);
  const line = (u: number, dark: number, soft: number): number => {
    const tri = Math.abs((((u % 1) + 1) % 1) - 0.5) * 2;
    return step(1 - dark - soft, 1 - dark + soft, tri);
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const a = alpha[i]!;
      if (a < 0.02) continue;
      const dark = clamp(1 - (lum[i]! - lo) / (hi - lo)) ** (1 / gamma);
      const u = (y + Math.sin(x / 34) * 5 + Math.sin((x + y) / 90) * 9 - dark * 7) / 4.6;
      let v = dark < 0.1 ? 0 : line(u, clamp(dark * 0.92 - 0.04), 0.24);
      if (dark > 0.55) v = Math.max(v, line((x * 0.86 + y * 0.5) / 5, (dark - 0.5) * 1.1, 0.24));
      if (dark > 0.9) v = Math.max(v, (dark - 0.9) * 8);
      const gx = get(x + 1, y) - get(x - 1, y);
      const gy = get(x, y + 1) - get(x, y - 1);
      v = Math.max(v, step(0.12, 0.42, Math.hypot(gx, gy)));
      ink[i] = clamp(v) * a;
    }
  return finish(id, w, h, ink, alpha);
}

const cache = new Cache<Source>(260);
/** engraved＝自己的圖（要先變成刻線） */
export const sourceOf = (id: string, src: DrawableImage, engraved?: number): Source =>
  cache.get(`${id}|${engraved ?? ''}`, () =>
    engraved === undefined ? fromPrint(id, src) : engrave(id, src, engraved),
  );
export { img };
