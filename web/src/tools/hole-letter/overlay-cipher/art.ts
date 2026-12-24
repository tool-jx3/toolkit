/** 每張紙的圖與疊起來的樣子（要用畫布，只在瀏覽器） */
import type { Picture, Shape } from '@/core/vector';
import { circle, line, rect, text } from '@/core/vector/kit';
import { pictureDark, pixelsCanvas, secretPicture } from '@/core/vector/secret';
import { makeShares, type Shares, stack } from './cipher';
import { countOf, gridOf, nameOf, type OverlayDoc } from './model';

type Bitmaps = ReadonlyMap<string, ImageBitmap>;
/** 一個小點幾 px */
export const DOT = 6;
const PAD = 54;

export function sharesOf(d: OverlayDoc, images: Bitmaps): Shares {
  const [cols, rows] = gridOf(d);
  /* 先畫大一點再縮，邊緣才不會斷 */
  const k = 4;
  const dark = pictureDark(
    secretPicture(d.secret, cols * k, rows * k, d.image ? images.get(d.image.id) : undefined, 0.1),
  );
  const secret = new Uint8Array(cols * rows);
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      let sum = 0;
      for (let i = 0; i < k * k; i++)
        sum += dark[(y * k + Math.floor(i / k)) * cols * k + x * k + (i % k)] ?? 0;
      secret[y * cols + x] = sum / (k * k) > 0.45 ? 1 : 0;
    }
  return makeShares(secret, cols, rows, countOf(d), d.seed);
}
const hex = (c: string, i: number) => Number.parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
/** 黑點是墨色、白點透明 */
export function dotsCanvas(dots: Uint8Array, w: number, h: number, ink: string) {
  const px = new Uint8ClampedArray(w * h * 4);
  const c = [0, 1, 2].map((i) => hex(ink, i));
  for (let i = 0; i < dots.length; i++) {
    if (!dots[i]) continue;
    px[i * 4] = c[0]!;
    px[i * 4 + 1] = c[1]!;
    px[i * 4 + 2] = c[2]!;
    px[i * 4 + 3] = 255;
  }
  /* 放大成整數倍，匯出縮放時邊緣才利 */
  const small = pixelsCanvas(px, w, h);
  const big = document.createElement('canvas');
  big.width = w * DOT;
  big.height = h * DOT;
  const ctx = big.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(small, 0, 0, big.width, big.height);
  }
  return big;
}

/** which：第幾張；'all'＝疊起來 */
export function sheetPicture(d: OverlayDoc, s: Shares, which: number | 'all'): Picture {
  const [w, h] = [s.width * DOT, s.height * DOT];
  const [W, H] = [w + PAD * 2, h + PAD * 2];
  const items: Shape[] = [];
  if (!d.clear && (which === 0 || which === 'all')) items.push(rect(0, 0, W, H, { fill: d.paper }));
  const dots = which === 'all' ? stack(s.sheets) : s.sheets[which]!;
  items.push({
    type: 'image',
    source: dotsCanvas(dots, s.width, s.height, d.ink),
    x: PAD,
    y: PAD,
    w,
    h,
  });
  if (d.marks)
    for (const [x, y] of [
      [PAD / 2, PAD / 2],
      [W - PAD / 2, PAD / 2],
      [PAD / 2, H - PAD / 2],
      [W - PAD / 2, H - PAD / 2],
    ] as const)
      items.push(
        circle(x, y, 9, { stroke: d.ink, width: 2 }),
        line(x - 15, y, x + 15, y, { stroke: d.ink, width: 2 }),
        line(x, y - 15, x, y + 15, { stroke: d.ink, width: 2 }),
      );
  /* 每張的名字錯開寫，疊起來也讀得到 */
  const n = s.sheets.length;
  for (let i = 0; i < n; i++)
    if (which === 'all' || which === i)
      items.push(
        text(nameOf(d, i), PAD + (w * (i + 0.5)) / n, H - PAD / 2, 24, {
          anchor: 'middle',
          fill: d.ink,
          weight: 500,
        }),
      );
  return { width: W, height: H, items };
}
