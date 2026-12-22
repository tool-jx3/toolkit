/**
 * 一面的圖 → n × n 的剪影（規格 3.3）。純函式：畫布只負責把字、符號、圖片畫成「有多少墨」的灰階（0～255），
 * 裁邊、撐滿、加粗、縮小、門檻都在這裡，所以單元測試不必開瀏覽器。
 */
import { growMask } from '@/core/image/mask';

/** 灰階的圖（0＝沒有、255＝圖案） */
export interface Ink {
  width: number;
  height: number;
  data: Uint8Array;
}

/** 撐滿＝左右上下都拉到邊；保持比例＝長邊到邊、置中 */
export type Fit = 'fill' | 'contain';

/** 加粗、縮小前的工作大小：每格 4 × 4 個點 */
const FINE = 4;

/** 有圖案（≥ 128）的範圍；沒有時 null */
export function inkBounds({ width, height, data }: Ink) {
  let left = width;
  let right = -1;
  let top = height;
  let bottom = -1;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      if (data[y * width + x] < 128) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      bottom = y;
    }
  return right < 0 ? null : { left, top, width: right - left + 1, height: bottom - top + 1 };
}

/** 取一個點（雙線性；邊界外當作沒有） */
function bilinear({ width, height, data }: Ink, x: number, y: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const at = (u: number, v: number) =>
    u < 0 || v < 0 || u >= width || v >= height ? 0 : data[v * width + u];
  return (
    (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) +
    (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy
  );
}

/**
 * 裁掉四周的空白、照 fit 放進正方形、加粗（bold：邊長的百分比，往外長）、縮成 n × n：
 * 一格裡面有 45% 以上是圖案就算有。沒有圖案時回傳 null。
 */
export function inkToMask(ink: Ink, n: number, fit: Fit, bold = 0): Uint8Array | null {
  const box = inkBounds(ink);
  if (!box) return null;
  const side = n * FINE;
  const long = Math.max(box.width, box.height);
  const w = fit === 'fill' ? side : Math.max(FINE, Math.round((side * box.width) / long));
  const h = fit === 'fill' ? side : Math.max(FINE, Math.round((side * box.height) / long));
  const ox = Math.floor((side - w) / 2);
  const oy = Math.floor((side - h) / 2);
  let fine: Uint8Array = new Uint8Array(side * side);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = box.left + ((x + 0.5) * box.width) / w - 0.5;
      const v = box.top + ((y + 0.5) * box.height) / h - 0.5;
      if (bilinear(ink, u, v) >= 128) fine[(y + oy) * side + x + ox] = 255;
    }
  const grow = Math.round((side * bold) / 100);
  if (grow > 0) fine = growMask(fine, side, side, grow);
  const out = new Uint8Array(n * n);
  let any = false;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let hit = 0;
      for (let v = 0; v < FINE; v++)
        for (let u = 0; u < FINE; u++) if (fine[(y * FINE + v) * side + x * FINE + u]) hit++;
      if (hit < FINE * FINE * 0.45) continue;
      out[y * n + x] = 1;
      any = true;
    }
  return any ? out : null;
}

/** 手繪的格子照原位放大（或縮小）成 n × n；沒有畫東西時 null */
export function drawnToMask(cells: Uint8Array, size: number, n: number): Uint8Array | null {
  if (!cells.some((v) => v)) return null;
  const out = new Uint8Array(n * n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const u = Math.floor(((x + 0.5) * size) / n);
      const v = Math.floor(((y + 0.5) * size) / n);
      out[y * n + x] = cells[v * size + u] ? 1 : 0;
    }
  return out;
}

/** 圖片怎麼變成剪影：alpha＝不透明的地方、tone＝比門檻暗的地方；invert 反過來 */
export interface Cut {
  channel: 'alpha' | 'tone';
  /** 0～255 */
  level: number;
  invert: boolean;
}

/** RGBA → 灰階的墨。tone 時全透明的地方不算圖案（反相也不算） */
export function cutImage(
  rgba: ArrayLike<number>,
  width: number,
  height: number,
  { channel, level, invert }: Cut,
): Ink {
  const data = new Uint8Array(width * height);
  for (let i = 0; i < data.length; i++) {
    const a = rgba[i * 4 + 3];
    let on: boolean;
    if (channel === 'alpha') on = a >= Math.max(1, level) !== invert;
    else {
      const tone = lightness(rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]);
      on = a >= 128 && tone < level !== invert;
    }
    if (on) data[i] = 255;
  }
  return { width, height, data };
}

/** 亮度（Rec. 709，0～255） */
const lightness = (r: number, g: number, b: number) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

/** 放進來的圖建議怎麼切：有透明的地方就照透明；沒有就照明暗，門檻用大津法（兩群的差最大） */
export function suggestCut(rgba: ArrayLike<number>, width: number, height: number): Cut {
  const total = width * height;
  let clear = 0;
  const bins = new Array<number>(256).fill(0);
  for (let i = 0; i < total; i++) {
    if (rgba[i * 4 + 3] < 128) clear++;
    else bins[Math.round(lightness(rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]))]++;
  }
  if (clear > total * 0.01) return { channel: 'alpha', level: 128, invert: false };
  const seen = total - clear;
  const mean = bins.reduce((s, c, v) => s + c * v, 0);
  let below = 0;
  let part = 0;
  let best = -1;
  let level = 128;
  for (let v = 0; v < 255; v++) {
    below += bins[v];
    part += bins[v] * v;
    if (!below || below === seen) continue;
    const gap = part / below - (mean - part) / (seen - below);
    const spread = below * (seen - below) * gap * gap;
    if (spread > best) {
      best = spread;
      level = v + 1;
    }
  }
  /* 四周一圈多半是底：底比較暗時圖案是亮的那一邊 */
  let edge = 0;
  let dark = 0;
  const look = (x: number, y: number) => {
    const i = (y * width + x) * 4;
    edge++;
    if (lightness(rgba[i], rgba[i + 1], rgba[i + 2]) < level) dark++;
  };
  for (let x = 0; x < width; x++) {
    look(x, 0);
    look(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    look(0, y);
    look(width - 1, y);
  }
  return { channel: 'tone', level, invert: dark > edge / 2 };
}
