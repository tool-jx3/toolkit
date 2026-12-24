/** 高低 → 磨損、裂縫、髒污、青苔、潮濕 → 顏色、光影與 3D 用的各張貼圖。純像素，在 Worker 裡跑 */
import { parseColor } from '@/core/color';
import { type Ask, KIND, type KindId, type Spot } from './kinds';
import { clamp, Noise, step } from './noise';

export interface Recipe {
  kind: KindId | 'photo';
  colors: readonly [string, string, string];
  seed: number;
  count: number;
  depth: number;
  rough: number;
  wear: number;
  crack: number;
  dirt: number;
  dirtColor: string;
  moss: number;
  mossColor: string;
  wet: number;
  /** 光從哪邊來（度，0＝右、90＝上） */
  light: number;
  /** 光多斜（度，90＝正上方） */
  high: number;
  /** 光影畫進圖裡多少 */
  shade: number;
  bright: number;
  contrast: number;
  vivid: number;
  /** 幾階顏色（0＝不減） */
  steps: number;
  /** 一張幾個像素點（0＝不變成像素） */
  pixels: number;
  /** 法線圖的綠色反過來（DirectX、Unreal） */
  flip: boolean;
}
/** 自己的圖：正方形、四邊已經接好 */
export interface Photo {
  size: number;
  data: Uint8ClampedArray;
}
export const MAPS = ['lit', 'base', 'normal', 'rough', 'ao', 'height', 'metal', 'glow'] as const;
export type MapId = (typeof MAPS)[number];
export type Made = { size: number } & Record<MapId, Uint8ClampedArray>;

const rgb = (hex: string): readonly [number, number, number] => {
  const c = parseColor(hex);
  return c ? [c.r, c.g, c.b] : [128, 128, 128];
};
/** 四邊相接的模糊（上下、左右各兩次方塊平均，接近高斯） */
export function blurWrap(src: Float32Array, n: number, r: number): Float32Array {
  if (r < 1) return src;
  let a = src;
  const k = 1 / (r * 2 + 1);
  for (let pass = 0; pass < 2; pass++) {
    const b = new Float32Array(n * n);
    for (let y = 0; y < n; y++) {
      const row = y * n;
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += a[row + ((i + n) % n)]!;
      for (let x = 0; x < n; x++) {
        b[row + x] = sum * k;
        sum += a[row + ((x + r + 1) % n)]! - a[row + ((x - r + n) % n)]!;
      }
    }
    const c = new Float32Array(n * n);
    const sums = new Float64Array(n);
    for (let i = -r; i <= r; i++) {
      const row = ((i + n) % n) * n;
      for (let x = 0; x < n; x++) sums[x]! += b[row + x]!;
    }
    for (let y = 0; y < n; y++) {
      const add = ((y + r + 1) % n) * n;
      const cut = ((y - r + n) % n) * n;
      for (let x = 0; x < n; x++) {
        c[y * n + x] = sums[x]! * k;
        sums[x]! += b[add + x]! - b[cut + x]!;
      }
    }
    a = c;
  }
  return a;
}

export function make(d: Recipe, want: number, photo?: Photo | null): Made {
  /* 像素化：先做小張的，最後整格放大 */
  if (d.pixels && d.pixels < want) return enlarge(make({ ...d, pixels: 0 }, d.pixels, photo), want);
  const n = want;
  const all = n * n;
  const noise = new Noise(d.seed);
  const ask: Ask = { n: noise, c: Math.max(1, Math.round(d.count)), r: d.rough / 100 };
  const o: Spot = { h: 0, t: 0, g: 0, k: 1, s: 0, e: 0, m: 0 };
  const paint = d.kind === 'photo' ? null : KIND[d.kind].paint;
  const [c0, c1, c2] = [rgb(d.colors[0]), rgb(d.colors[1]), rgb(d.colors[2])];
  const height = new Float32Array(all);
  const base = new Float32Array(all * 3);
  const smooth = new Float32Array(all);
  const metal = new Float32Array(all);
  const glow = new Float32Array(all);
  const crack = d.crack / 100;
  for (let y = 0, i = 0; y < n; y++) {
    const v = (y + 0.5) / n;
    for (let x = 0; x < n; x++, i++) {
      const u = (x + 0.5) / n;
      o.h = 0.5;
      o.t = o.g = o.s = o.e = o.m = 0;
      o.k = 1;
      const j = i * 3;
      if (paint) {
        paint(o, u, v, ask);
        for (let c = 0; c < 3; c++) {
          const a = c0[c]! + (c1[c]! - c0[c]!) * o.t;
          base[j + c] = (a + (c2[c]! - a) * o.g) * o.k;
        }
      } else if (photo) {
        const p =
          (Math.min(photo.size - 1, Math.floor(u * photo.size)) +
            Math.min(photo.size - 1, Math.floor(v * photo.size)) * photo.size) *
          4;
        base[j] = photo.data[p]!;
        base[j + 1] = photo.data[p + 1]!;
        base[j + 2] = photo.data[p + 2]!;
        o.h = (base[j]! * 0.3 + base[j + 1]! * 0.59 + base[j + 2]! * 0.11) / 255;
        o.s = 0.2;
      }
      if (crack) {
        /* 大的裂縫只出現在某些地方，越往裡面越細 */
        const w = (noise.fbm(u, v, 9, 4, 101) - 0.5) * 0.16;
        const w2 = (noise.fbm(u, v, 9, 4, 121) - 0.5) * 0.16;
        const c = noise.cell(u + w, v + w2, 5, 131, 1);
        const where = noise.fbm(u, v, 4, 3, 141);
        const wide = (where - (0.78 - crack * 0.55)) * 0.11;
        const cut = wide > 0 ? 1 - step(0.004, 0.012 + wide, c.f2 - c.f1) : 0;
        if (cut) {
          o.h -= cut * 0.45;
          const dark = 1 - cut * 0.72;
          base[j]! *= dark;
          base[j + 1]! *= dark;
          base[j + 2]! *= dark;
        }
      }
      height[i] = o.h;
      smooth[i] = o.s;
      metal[i] = o.m;
      glow[i] = o.e;
    }
  }
  const wideR = Math.max(1, Math.round(n / 40));
  const nearR = Math.max(1, Math.round(n / 170));
  let wideH = blurWrap(height, n, wideR);
  const nearH = blurWrap(height, n, nearR);
  const [wear, dirt, moss, wet] = [d.wear / 100, d.dirt / 100, d.moss / 100, d.wet / 100];
  const dc = rgb(d.dirtColor);
  const mc = rgb(d.mossColor);
  if (wear || dirt || moss)
    for (let y = 0, i = 0; y < n; y++)
      for (let x = 0; x < n; x++, i++) {
        const u = (x + 0.5) / n;
        const v = (y + 0.5) / n;
        const j = i * 3;
        const h = height[i]!;
        const low = wideH[i]! - h;
        const paintOver = (c: readonly [number, number, number], k: number, tone = 1) => {
          for (let q = 0; q < 3; q++) base[j + q]! += (c[q]! * tone - base[j + q]!) * k;
        };
        if (wear) {
          /* 凸出來的邊先被磨掉 */
          const edge = clamp((h - nearH[i]!) * 9 + (h - wideH[i]!) * 1.6);
          const k = step(
            0.55,
            0.95,
            edge * 0.8 + noise.fbm(u, v, 10, 4, 151) * 0.75 - 0.35 + wear * 0.5,
          );
          for (let q = 0; q < 3; q++) base[j + q]! += (235 - base[j + q]!) * k * wear * 0.55;
          height[i] = h - k * wear * 0.08;
          smooth[i]! += (0.55 - smooth[i]!) * k * wear * 0.6;
        }
        if (dirt) {
          const k =
            clamp((low * 3 + noise.fbm(u, v, 5, 5, 161) * 1.7 - 1.35 + dirt * 1.1) * 1.5) * dirt;
          paintOver(dc, k * 0.85, 0.75 + noise.soft(u, v, 90, 171) * 0.5);
          smooth[i]! *= 1 - k * 0.9;
          metal[i]! *= 1 - k;
          glow[i]! *= 1 - k * 0.8;
        }
        if (moss) {
          const grain = noise.fbm(u, v, 56, 2, 181);
          const k = step(
            0.5,
            0.72,
            low * 1.5 + noise.fbm(u, v, 4, 5, 191) + (grain - 0.5) * 0.3 - 0.35 + moss * 0.6,
          );
          paintOver(mc, k * 0.94, 0.55 + grain * 0.95);
          height[i]! += k * (0.1 + (grain - 0.5) * 0.3);
          smooth[i]! *= 1 - k;
          metal[i]! *= 1 - k;
          glow[i]! *= 1 - k;
        }
      }
  if (wet)
    for (let y = 0, i = 0; y < n; y++)
      for (let x = 0; x < n; x++, i++) {
        const u = (x + 0.5) / n;
        const v = (y + 0.5) / n;
        const j = i * 3;
        /* 低的地方積水：水面是平的 */
        const level = noise.fbm(u, v, 3, 3, 201) * 1.5 - 1.1 + wet * 0.95;
        const pool = step(0, 0.07, level - height[i]!);
        const dark = 1 - wet * 0.3 - pool * 0.22;
        for (let q = 0; q < 3; q++) base[j + q]! *= dark;
        height[i]! += (level - height[i]!) * pool;
        smooth[i] = Math.max(smooth[i]! + (0.8 - smooth[i]!) * wet * 0.8, pool);
      }
  if (wear || dirt || moss || wet) wideH = blurWrap(height, n, wideR);

  const deep = (d.depth / 100) * (d.kind === 'photo' ? 0.6 : 1);
  const push = deep * n * 0.035;
  const th = (d.light * Math.PI) / 180;
  const up = (d.high * Math.PI) / 180;
  const L = [Math.cos(th) * Math.cos(up), -Math.sin(th) * Math.cos(up), Math.sin(up)] as const;
  const hx = L[0];
  const hy = L[1];
  const hz = L[2] + 1;
  const hl = Math.hypot(hx, hy, hz);
  const shade = d.shade / 100;
  const bright = 1 + d.bright / 100;
  const contrast = 1 + d.contrast / 100;
  const vivid = 1 + d.vivid / 100;
  const out = { size: n } as Made;
  for (const m of MAPS) out[m] = new Uint8ClampedArray(all * 4).fill(255);
  const grey = (id: MapId, i: number, v: number) => {
    const a = out[id];
    const c = v * 255;
    a[i * 4] = c;
    a[i * 4 + 1] = c;
    a[i * 4 + 2] = c;
  };
  const px = [0, 0, 0];
  /** 亮度、對比、鮮豔、減色 */
  const tone = () => {
    for (let q = 0; q < 3; q++) px[q] = (px[q]! * bright - 128) * contrast + 128;
    const y = px[0]! * 0.3 + px[1]! * 0.59 + px[2]! * 0.11;
    let to = y;
    if (d.steps) to = (Math.round(clamp(y / 255) * d.steps) / d.steps) * 255;
    for (let q = 0; q < 3; q++) px[q] = to + (px[q]! - y) * vivid;
  };
  let lowest = 9;
  let highest = -9;
  for (const h of height) {
    if (h < lowest) lowest = h;
    if (h > highest) highest = h;
  }
  const span = Math.max(0.0001, highest - lowest);
  for (let y = 0, i = 0; y < n; y++) {
    const yu = (y ? y - 1 : n - 1) * n;
    const yd = (y === n - 1 ? 0 : y + 1) * n;
    for (let x = 0; x < n; x++, i++) {
      const xl = x ? x - 1 : n - 1;
      const xr = x === n - 1 ? 0 : x + 1;
      let nx = (height[y * n + xl]! - height[y * n + xr]!) * push;
      let ny = (height[yu + x]! - height[yd + x]!) * push;
      const l = 1 / Math.sqrt(nx * nx + ny * ny + 1);
      nx *= l;
      ny *= l;
      const nz = l;
      const ao = clamp(1 - Math.max(0, wideH[i]! - height[i]!) * (0.6 + deep * 1.8));
      const s = clamp(smooth[i]!);
      const lit = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]) / L[2];
      const spec =
        Math.max(0, (nx * hx + ny * hy + nz * hz) / hl) ** (6 + s * s * 160) * s * (0.25 + s * 0.5);
      const j = i * 3;
      const k = 1 + (lit * (0.35 + ao * 0.65) - 1) * shade;
      const e = glow[i]!;
      const i4 = i * 4;
      for (let q = 0; q < 3; q++) px[q] = base[j + q]! * (1 - e * 0.4);
      tone();
      for (let q = 0; q < 3; q++) out.base[i4 + q] = px[q]!;
      for (let q = 0; q < 3; q++) {
        const b = base[j + q]!;
        const shine = spec * shade * (metal[i]! ? b * 0.6 + 100 : 210);
        px[q] = b * (k + (1 - k) * e) + shine + c2[q]! * e * 0.35;
      }
      tone();
      for (let q = 0; q < 3; q++) out.lit[i4 + q] = px[q]!;
      out.normal[i4] = (nx * 0.5 + 0.5) * 255;
      out.normal[i4 + 1] = (ny * (d.flip ? 0.5 : -0.5) + 0.5) * 255;
      out.normal[i4 + 2] = (nz * 0.5 + 0.5) * 255;
      grey('rough', i, 1 - s * 0.92);
      grey('ao', i, ao);
      grey('height', i, (height[i]! - lowest) / span);
      grey('metal', i, metal[i]!);
      for (let q = 0; q < 3; q++) out.glow[i4 + q] = c2[q]! * e;
    }
  }
  return out;
}
/** 一點放大成一格（不平滑） */
function enlarge(m: Made, size: number): Made {
  const out = { size } as Made;
  for (const id of MAPS) {
    const from = new Uint32Array(m[id].buffer);
    const to = new Uint32Array(size * size);
    for (let y = 0, i = 0; y < size; y++) {
      const row = Math.floor((y * m.size) / size) * m.size;
      for (let x = 0; x < size; x++, i++) to[i] = from[row + Math.floor((x * m.size) / size)]!;
    }
    out[id] = new Uint8ClampedArray(to.buffer);
  }
  return out;
}
/**
 * 自己的圖做成四邊接得起來：中間取正方形，右邊、下邊多取的一條疊到左邊、上邊淡進來；
 * even 0～1：把一邊亮一邊暗的光線拉平（鋪開才不會一格一格的）。
 */
export function seamless(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  overlap: number,
  even: number,
): Photo {
  const side = Math.min(w, h);
  const x0 = Math.floor((w - side) / 2);
  const y0 = Math.floor((h - side) / 2);
  const over = Math.floor((side * overlap) / (1 + overlap));
  const n = side - over;
  const src = new Float32Array(side * side * 3);
  for (let y = 0; y < side; y++)
    for (let x = 0; x < side; x++)
      for (let c = 0; c < 3; c++)
        src[(y * side + x) * 3 + c] = data[((y + y0) * w + x + x0) * 4 + c]!;
  if (even) {
    /* 大塊的明暗：縮成 16 × 16 再平滑放大 */
    const g = 16;
    const sum = new Float64Array(g * g);
    const num = new Float64Array(g * g);
    let mean = 0;
    for (let y = 0; y < side; y++)
      for (let x = 0; x < side; x++) {
        const i = (y * side + x) * 3;
        const l = src[i]! * 0.3 + src[i + 1]! * 0.59 + src[i + 2]! * 0.11;
        const k = Math.floor((y * g) / side) * g + Math.floor((x * g) / side);
        sum[k]! += l;
        num[k]! += 1;
        mean += l;
      }
    mean /= side * side;
    const at = (x: number, y: number) => {
      const k = Math.min(g - 1, Math.max(0, y)) * g + Math.min(g - 1, Math.max(0, x));
      return sum[k]! / Math.max(1, num[k]!);
    };
    for (let y = 0; y < side; y++)
      for (let x = 0; x < side; x++) {
        const gx = (x * g) / side - 0.5;
        const gy = (y * g) / side - 0.5;
        const ix = Math.floor(gx);
        const iy = Math.floor(gy);
        const fx = gx - ix;
        const fy = gy - iy;
        const l =
          (at(ix, iy) * (1 - fx) + at(ix + 1, iy) * fx) * (1 - fy) +
          (at(ix, iy + 1) * (1 - fx) + at(ix + 1, iy + 1) * fx) * fy;
        const k = 1 + (mean / Math.max(8, l) - 1) * even;
        const i = (y * side + x) * 3;
        for (let c = 0; c < 3; c++) src[i + c]! *= k;
      }
  }
  const out = new Uint8ClampedArray(n * n * 4).fill(255);
  const at = (x: number, y: number, c: number) => src[(y * side + x) * 3 + c]!;
  for (let y = 0; y < n; y++) {
    const b = over ? step(0, 1, (y + 0.5) / over) : 1;
    for (let x = 0; x < n; x++) {
      const a = over ? step(0, 1, (x + 0.5) / over) : 1;
      for (let c = 0; c < 3; c++) {
        let top = at(x, y, c);
        if (a < 1) top = at(x + n, y, c) * (1 - a) + top * a;
        if (b < 1) {
          let low = at(x, y + n, c);
          if (a < 1) low = at(x + n, y + n, c) * (1 - a) + low * a;
          top = low * (1 - b) + top * b;
        }
        out[(y * n + x) * 4 + c] = top;
      }
    }
  }
  return { size: n, data: out };
}
