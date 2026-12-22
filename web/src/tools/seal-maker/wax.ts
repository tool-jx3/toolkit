/** 火漆：不規則的一滴蠟、壓印下去的平面與突起的圖案，用高度圖算光影。純計算 */
import { parseColor } from '@/core/color';
import { blurPlane } from '@/core/image/filters';
import { valueNoise2 } from '@/core/timeline/noise';
import { maskOf } from './ink';

export interface WaxOptions {
  color: string;
  /** 0～100：邊緣有多不規則 */
  edge: number;
  /** 圖案凹下去（預設突起） */
  sunk: boolean;
  gloss: number;
  shadow: boolean;
  seed: number;
}

const step = (a: number, b: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** 蠟的邊緣（半徑，px）：繞一圈接得起來的幾個波 */
export function waxRadius(angle: number, edge: number, seed: number): number {
  let v = 0;
  for (let k = 2; k <= 7; k++) {
    const phase = valueNoise2(seed, k * 3.1, 0.5) * Math.PI * 2;
    v += (Math.sin(angle * k + phase) * (0.6 + valueNoise2(seed, k * 3.1, 9.5))) / k;
  }
  return 236 + v * 26 * (edge / 100) + (edge / 100) * 6;
}

export function waxPixels(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  scale: number,
  o: WaxOptions,
): void {
  const n = w * h;
  const mark = blurPlane(maskOf(data), w, h, 2.1 * scale);
  const inside = new Float32Array(n);
  const height = new Float32Array(n);
  /** 印章壓下去的圓 */
  const R = 176;
  const TABLE = 1440;
  const edges = Float32Array.from({ length: TABLE + 1 }, (_, i) =>
    waxRadius((i / TABLE) * Math.PI * 2, o.edge, o.seed),
  );
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = (x + 0.5 - w / 2) / scale;
      const v = (y + 0.5 - h / 2) / scale;
      const i = y * w + x;
      const r = Math.hypot(u, v);
      const t = ((Math.atan2(v, u) / (Math.PI * 2) + 1) % 1) * TABLE;
      const at = Math.floor(t);
      const e0 = edges[at] as number;
      const out = e0 + ((edges[at + 1] as number) - e0) * (t - at) - r;
      inside[i] = Math.max(0, Math.min(1, out * scale + 0.5));
      if (inside[i] === 0) continue;
      /* 外緣是圓的；中間壓平、比邊低 */
      const side = Math.min(1, Math.max(0, out) / 26);
      const round = Math.sqrt(1 - (1 - side) ** 2) * 26;
      const flat = 1 - step(R - 9, R + 7, r);
      const lump = (valueNoise2(o.seed + 5, u / 42, v / 42) - 0.5) * 5 * (1 - flat);
      const ring = step(R - 24, R - 20, r) * (1 - step(R - 17, R - 13, r)) * 3;
      height[i] = round + lump - flat * 12 + ring + (mark[i] as number) * (o.sunk ? -8 : 8) * flat;
    }
  const smooth = blurPlane(height, w, h, 1.1 * scale);
  const { r, g, b } = parseColor(o.color) ?? { r: 0, g: 0, b: 0 };
  /* 光從左上來 */
  const L = [-0.48, -0.6, 0.64] as const;
  const H = (() => {
    const z = L[2] + 1;
    const k = Math.hypot(L[0], L[1], z);
    return [L[0] / k, L[1] / k, z / k] as const;
  })();
  const gloss = o.gloss / 100;
  const shade = o.shadow ? blurPlane(inside, w, h, 9 * scale) : null;
  const off = Math.round(8 * scale);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const p = i * 4;
      const a = inside[i] as number;
      const dark =
        shade && x >= off && y >= off ? (shade[(y - off) * w + x - off] as number) * 0.5 : 0;
      if (a <= 0) {
        data[p] = 0;
        data[p + 1] = 0;
        data[p + 2] = 0;
        data[p + 3] = Math.round(dark * 255);
        continue;
      }
      const l = smooth[i - (x > 0 ? 1 : 0)] as number;
      const q = smooth[i + (x < w - 1 ? 1 : 0)] as number;
      const t = smooth[i - (y > 0 ? w : 0)] as number;
      const d = smooth[i + (y < h - 1 ? w : 0)] as number;
      const nx = ((l - q) * scale) / 2;
      const ny = ((t - d) * scale) / 2;
      const k = 1 / Math.hypot(nx, ny, 1.15);
      const lit = Math.max(0, (nx * L[0] + ny * L[1] + 1.15 * L[2]) * k);
      const hot = Math.max(0, (nx * H[0] + ny * H[1] + 1.15 * H[2]) * k) ** 38 * gloss * 0.75;
      /* 平的地方（lit ≈ 0.64）剛好是選的顏色 */
      const m = 0.26 + lit * 1.16;
      const alpha = a + dark * (1 - a);
      const mix = (c: number) =>
        (Math.min(255, c * m) * (1 - hot) + 255 * hot) * (a / (alpha || 1));
      data[p] = mix(r);
      data[p + 1] = mix(g);
      data[p + 2] = mix(b);
      data[p + 3] = Math.round(alpha * 255);
    }
}
