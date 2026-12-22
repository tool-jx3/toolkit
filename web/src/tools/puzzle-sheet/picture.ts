/**
 * 數織的圖從哪裡來（規格 F30～F33）：縮小的灰階照片＋門檻、像素字型的字、手繪的格子調整大小。
 * 都是純計算；讀圖、畫字的 canvas 部分在 pictureSource.ts。
 */
import { fromBase64, toBase64 } from '@/core/interactive/seal';
import { graphemes } from './letters';
import type { Photo } from './model';

/** 存下來的灰階照片最長邊（格子最多 40，4 倍就夠） */
export const PHOTO_MAX = 160;

/** RGBA → 灰階（透明的地方當成白紙） */
export function grayOf(rgba: Uint8ClampedArray, w: number, h: number, name: string): Photo {
  const out = new Uint8Array(w * h);
  for (let i = 0; i < out.length; i++) {
    const a = rgba[i * 4 + 3] / 255;
    const y = 0.2126 * rgba[i * 4] + 0.7152 * rgba[i * 4 + 1] + 0.0722 * rgba[i * 4 + 2];
    out[i] = Math.round(y * a + 255 * (1 - a));
  }
  return { name, w, h, gray: toBase64(out) };
}

/** 照片 → 格子：整張放進去、置中（比例不同時兩邊留白），一格取平均，比門檻暗的塗 */
export function photoBits(
  photo: Photo,
  cols: number,
  rows: number,
  threshold: number,
  invert: boolean,
): string {
  const gray = fromBase64(photo.gray);
  const k = Math.max(photo.w / cols, photo.h / rows);
  const offX = (cols * k - photo.w) / 2;
  const offY = (rows * k - photo.h) / 2;
  let out = '';
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      let sum = 0;
      let n = 0;
      let inside = 0;
      const y1 = Math.max(Math.floor((r + 1) * k - offY), Math.floor(r * k - offY) + 1);
      const x1 = Math.max(Math.floor((c + 1) * k - offX), Math.floor(c * k - offX) + 1);
      for (let y = Math.floor(r * k - offY); y < y1; y++)
        for (let x = Math.floor(c * k - offX); x < x1; x++) {
          n++;
          if (y < 0 || x < 0 || y >= photo.h || x >= photo.w) continue;
          inside++;
          sum += gray[y * photo.w + x];
        }
      /* 照片外面的留白一律不塗（反相時也是） */
      if (inside * 2 < n) {
        out += '0';
        continue;
      }
      const dark = 100 - (sum / inside / 255) * 100;
      out += (invert ? 100 - dark : dark) > 100 - threshold ? '1' : '0';
    }
  return out;
}

/** 手繪的格子換大小：圖留在中間，切掉或補上四邊 */
export function resizeBits(
  bits: string,
  cols: number,
  rows: number,
  nextCols: number,
  nextRows: number,
): string {
  const dx = Math.floor((nextCols - cols) / 2);
  const dy = Math.floor((nextRows - rows) / 2);
  let out = '';
  for (let r = 0; r < nextRows; r++)
    for (let c = 0; c < nextCols; c++) {
      const x = c - dx;
      const y = r - dy;
      out += x >= 0 && y >= 0 && x < cols && y < rows ? bits[y * cols + x] : '0';
    }
  return out;
}

/** 換掉其中幾格 */
export function paintBits(bits: string, cells: readonly number[], value: 0 | 1): string {
  const out = Array.from(bits);
  for (const k of cells) if (k >= 0 && k < out.length) out[k] = String(value);
  return out.join('');
}

/** 像素字的字身（字 11 格＋字距 1；俐方體 11 號的一個 em 是 12 個像素） */
export const GLYPH = 12;

/** 像素字的排法：每行最多 3 個字，換行可以自己加 */
export function pixelLines(text: string): string[] {
  const out: string[] = [];
  for (const line of text.split(/\r\n?|\n/)) {
    const chars = graphemes(line.trim());
    for (let i = 0; i < chars.length; i += 3) out.push(chars.slice(i, i + 3).join(''));
  }
  return out;
}
