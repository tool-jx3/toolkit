/** 圖縮成一格一格：一格取它蓋到的那一塊的平均；大半透明的格子留空 */
export interface PixelSource {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}
/** 不透明的範圍 */
export function bounds({ width, height, data }: PixelSource): Box | null {
  let [x0, y0, x1, y1] = [width, height, -1, -1];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if (data[(y * width + x) * 4 + 3]! > 24) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
  return x1 < 0 ? null : { x: x0, y: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
}
/** 把 b 這一塊縮到長邊 size 格；本來就比較小的（像素畫）一點不動 */
export function shrink(src: PixelSource, b: Box, size: number): PixelSource {
  const long = Math.max(b.width, b.height);
  const k = long <= size ? 1 : size / long;
  const w = Math.max(1, Math.round(b.width * k));
  const h = Math.max(1, Math.round(b.height * k));
  const small = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const [x0, x1] = [
        b.x + Math.floor((x * b.width) / w),
        b.x + Math.max(Math.floor((x * b.width) / w) + 1, Math.ceil(((x + 1) * b.width) / w)),
      ];
      const [y0, y1] = [
        b.y + Math.floor((y * b.height) / h),
        b.y + Math.max(Math.floor((y * b.height) / h) + 1, Math.ceil(((y + 1) * b.height) / h)),
      ];
      let [r, g, bl, a, n] = [0, 0, 0, 0, 0];
      for (let j = y0; j < y1; j++)
        for (let i = x0; i < x1; i++) {
          const q = (j * src.width + i) * 4;
          const al = src.data[q + 3]!;
          r += src.data[q]! * al;
          g += src.data[q + 1]! * al;
          bl += src.data[q + 2]! * al;
          a += al;
          n++;
        }
      if (a / n < 110) continue;
      small.set([r / a, g / a, bl / a, 255], (y * w + x) * 4);
    }
  return { width: w, height: h, data: small };
}
