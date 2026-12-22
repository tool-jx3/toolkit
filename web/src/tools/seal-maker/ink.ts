/** 印泥的痕跡：把黑白的印面變成有顏色、有缺墨與暈開的樣子。純計算，Node 也能測 */
import { parseColor } from '@/core/color';
import { blurPlane } from '@/core/image/filters';
import { valueNoise2 } from '@/core/timeline/noise';

export interface InkOptions {
  color: string;
  /** 0～100 */
  lack: number;
  spread: number;
  rough: number;
  press: number;
  /** 20～100 */
  density: number;
  seed: number;
}

const step = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** 印面的濃度：不透明度 × 黑的程度 */
export function maskOf(data: Uint8ClampedArray): Float32Array {
  const m = new Float32Array(data.length / 4);
  for (let i = 0; i < m.length; i++) {
    const o = i * 4;
    m[i] = ((data[o + 3] as number) / 255) * (1 - (data[o] as number) / 255);
  }
  return m;
}

/** 直接改 data（RGBA）；scale 是放大倍率，放大後的痕跡位置與形狀不變 */
export function inkPixels(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  scale: number,
  o: InkOptions,
): void {
  const mask = maskOf(data);
  const { r, g, b } = parseColor(o.color) ?? { r: 0, g: 0, b: 0 };
  const spread = o.spread / 100;
  const rough = o.rough / 100;
  const soft = blurPlane(mask, w, h, (0.6 + spread * 4.5) * scale);
  /* 印泥往邊緣擠：裡面比較淡、邊緣比較深 */
  const deep = blurPlane(mask, w, h, 9 * scale);
  const at = 0.5 - spread * 0.24;
  const width = 0.1 + spread * 0.12;
  const lack = o.lack / 100;
  const press = o.press / 100;
  /* 哪一邊比較淡：由種子決定 */
  const dir = valueNoise2(o.seed, 3.5, 7.5) * Math.PI * 2;
  const [dx, dy] = [Math.cos(dir), Math.sin(dir)];
  const reach = Math.hypot(w, h) / 2;
  for (let y = 0; y < h; y++) {
    const v = y / scale;
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const s = soft[i] as number;
      const p = i * 4;
      if (s < 0.004) {
        data[p + 3] = 0;
        continue;
      }
      const u = x / scale;
      const edge = rough ? (valueNoise2(o.seed + 11, u / 3.2, v / 3.2) - 0.5) * rough * 0.7 : 0;
      let a = step(at - width, at + width, s + edge);
      const side = press
        ? Math.max(0, ((x - w / 2) * dx + (y - h / 2) * dy) / reach + 0.12) * press
        : 0;
      const need = lack * 0.55 + side * 0.75;
      if (need > 0) {
        const n =
          valueNoise2(o.seed + 23, u / 70, v / 70) * 0.42 +
          valueNoise2(o.seed + 37, u / 13, v / 13) * 0.26 +
          valueNoise2(o.seed + 51, u / 2.6, v / 2.6) * 0.32;
        a *= step(need - 0.1, need + 0.13, n + 0.06);
      }
      a *= (1 - side * 0.35) * (1.04 - 0.2 * step(0.55, 1, deep[i] as number)) * (o.density / 100);
      data[p] = r;
      data[p + 1] = g;
      data[p + 2] = b;
      data[p + 3] = Math.round(Math.min(1, a) * 255);
    }
  }
}
