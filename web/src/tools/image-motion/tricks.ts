/** 貼在圖上的效果共用的手法：第幾次、一陣一陣地發作、換顏色、紅青錯位、切條、變方塊 */
import { hashUnit } from '@/core/timeline';
import { copyOf, ctxOf, type Layer, type Pool, put } from './canvas';

export interface SkinEnv {
  pool: Pool;
  /** 圖的長邊、四周的留白（像素） */
  u: number;
  pad: number;
  /** 整段的進度（0～1，登場時是負的、退場時超過 1） */
  p: number;
  /** 0～1 */
  strength: number;
  times: number;
  /** 不規則的程度 0～1 */
  random: number;
  color: string;
  seed: number;
}
export type Skin = (layer: Layer, e: SkinEnv) => void;

/** 第幾次、在這一次的哪裡；次數繞回來，頭尾才接得起來 */
export const turn = (e: SkinEnv): { i: number; f: number } => {
  const q = e.p * e.times;
  const i = Math.floor(q);
  return { i: ((i % e.times) + e.times) % e.times, f: q - i };
};
/** 一小段時間才發作一次的東西：每次分成幾格，哪幾格發作由亂數決定。回傳 0（沒事）～1 */
export function burst(e: SkinEnv, slots: number): { on: number; slot: number } {
  const { i, f } = turn(e);
  const slot = Math.floor(f * slots);
  const wild = hashUnit(e.seed, i * 97 + slot, 3) < 0.35 + e.random * 0.4;
  /* 不規則是 0 時固定在每次的開頭發作 */
  const calm = slot < Math.max(1, slots * 0.35);
  const on = (hashUnit(e.seed, i, 5) < e.random ? wild : calm) ? 1 : 0;
  return { on, slot: i * slots + slot };
}

/** 用濾鏡重畫一次；不支援的瀏覽器改成逐像素乘一個矩陣 */
export function recolor(layer: Layer, pool: Pool, css: string, matrix: () => number[]): void {
  const src = copyOf(pool, 'recolor', layer);
  const x = ctxOf(layer);
  if ('filter' in x) {
    put(layer, (l) => {
      l.filter = css;
      l.drawImage(src, 0, 0);
      l.filter = 'none';
    });
    return;
  }
  const c = x as CanvasRenderingContext2D;
  const img = c.getImageData(0, 0, layer.width, layer.height);
  const k = matrix();
  const v = img.data;
  for (let i = 0; i < v.length; i += 4) {
    if (!v[i + 3]) continue;
    const [r, g, b] = [v[i]!, v[i + 1]!, v[i + 2]!];
    v[i] = r * k[0]! + g * k[1]! + b * k[2]!;
    v[i + 1] = r * k[3]! + g * k[4]! + b * k[5]!;
    v[i + 2] = r * k[6]! + g * k[7]! + b * k[8]!;
  }
  c.putImageData(img, 0, 0);
}
/** 色相轉 deg 度、飽和度乘 s（和 CSS 濾鏡同樣的係數） */
export function colorMatrix(deg: number, s: number): number[] {
  const a = (deg * Math.PI) / 180;
  const [c, n] = [Math.cos(a) * s, Math.sin(a) * s];
  const [R, G, B] = [0.213, 0.715, 0.072];
  return [
    R + c * (1 - R) - n * R,
    G - c * G - n * G,
    B - c * B + n * (1 - B),
    R - c * R + n * 0.143,
    G + c * (1 - G) + n * 0.14,
    B - c * B - n * 0.283,
    R - c * R - n * (1 - R),
    G - c * G + n * G,
    B + c * (1 - B) + n * B,
  ];
}

/** 紅、青兩張往兩邊錯開，墊在後面 */
export function split(layer: Layer, e: Pick<SkinEnv, 'pool'>, d: number): void {
  const [w, h] = [layer.width, layer.height];
  const src = copyOf(e.pool, 'split', layer);
  const tinted = (name: string, color: string) => {
    const c = copyOf(e.pool, name, layer);
    const x = ctxOf(c);
    x.globalCompositeOperation = 'source-atop';
    x.globalAlpha = 0.85;
    x.fillStyle = color;
    x.fillRect(0, 0, w, h);
    return c;
  };
  const red = tinted('red', '#ff2b55');
  const cyan = tinted('cyan', '#19e6ff');
  const l = ctxOf(layer);
  l.save();
  l.globalCompositeOperation = 'destination-over';
  l.drawImage(red, d, 0);
  l.drawImage(cyan, -d, 0);
  /* 圖裡面把紅和青綠拆開各往一邊，再加起來 */
  const channel = (name: string, color: string) => {
    const c = copyOf(e.pool, name, src);
    const x = ctxOf(c);
    x.globalCompositeOperation = 'multiply';
    x.fillStyle = color;
    x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = 'destination-in';
    x.drawImage(src, 0, 0);
    return c;
  };
  const both = e.pool.get('both', w, h);
  const b = ctxOf(both);
  b.globalCompositeOperation = 'lighter';
  b.drawImage(channel('red', '#ff0000'), d * 0.5, 0);
  b.drawImage(channel('cyan', '#00ffff'), -d * 0.5, 0);
  l.globalCompositeOperation = 'source-atop';
  l.globalAlpha = 0.85;
  l.drawImage(both, 0, 0);
  l.restore();
}
/** 切成幾條、各自往左右錯開 */
export function slices(
  layer: Layer,
  e: Pick<SkinEnv, 'pool' | 'seed'>,
  slot: number,
  far: number,
): void {
  const src = copyOf(e.pool, 'slices', layer);
  const [w, h] = [layer.width, layer.height];
  put(layer, (x) => {
    let y = 0;
    for (let i = 0; y < h; i++) {
      const r = hashUnit(e.seed, slot * 53 + i, 31);
      const tall = Math.max(2, Math.round(h * (0.03 + 0.13 * r)));
      const go = hashUnit(e.seed, slot * 53 + i, 32);
      const dx = go < 0.5 ? 0 : (hashUnit(e.seed, slot * 53 + i, 33) * 2 - 1) * far * w;
      x.drawImage(src, 0, y, w, tall, dx, y, w, tall);
      y += tall;
    }
  });
}
/** 變成一格一格的；size 是格子的邊長 */
export function blocks(layer: Layer, pool: Pool, size: number): void {
  if (size < 1.5) return;
  const [w, h] = [layer.width, layer.height];
  const nx = Math.max(2, Math.round(w / size));
  const ny = Math.max(2, Math.round(h / size));
  const small = pool.get('small', nx, ny);
  const s = ctxOf(small);
  s.imageSmoothingQuality = 'high';
  s.drawImage(layer, 0, 0, nx, ny);
  put(layer, (x) => {
    x.imageSmoothingEnabled = false;
    x.drawImage(small, 0, 0, w, h);
  });
}
