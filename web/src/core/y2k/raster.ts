/**
 * 要一點一點算的質感：鉻金屬、果凍、發光、像素。
 * 鉻金屬與果凍先算每一點離邊緣多遠，當成鼓起來的表面，再看表面朝哪裡決定顏色。
 */
import { makeCanvas } from '@/core/image';
import { type Frame, frameOf, type Loops, loopsPath } from '@/core/path/clip';
import type { Shape } from '@/core/vector';
import { mix } from '@/core/vector/kit';
import type { Look, Render, ToneId } from './finish';
import { spread } from './finish';

type Canvas = HTMLCanvasElement | OffscreenCanvas;
type Ctx = CanvasRenderingContext2D;
const context = (c: Canvas): Ctx => {
  const ctx = c.getContext('2d', { willReadFrequently: true }) as Ctx | null;
  if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
  return ctx;
};
type RGB = readonly [number, number, number];
const rgb = (hex: string): RGB => {
  const n = Number.parseInt(hex.slice(1, 7), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** 每一點到外面的距離（px）：先直的再橫的（Felzenszwalb 的拋物線包絡） */
export function insideDistance(mask: Uint8ClampedArray, w: number, h: number): Float32Array {
  const far = 1e9;
  const d = new Float32Array(w * h);
  for (let x = 0; x < w; x++) {
    let run = 0;
    for (let y = 0; y < h; y++) {
      run = mask[(y * w + x) * 4 + 3]! >= 128 ? run + 1 : 0;
      d[y * w + x] = run;
    }
    run = 0;
    for (let y = h - 1; y >= 0; y--) {
      const i = y * w + x;
      run = d[i]! ? run + 1 : 0;
      d[i] = Math.min(d[i]!, run) ** 2;
    }
  }
  const f = new Float64Array(w + 2);
  const v = new Int32Array(w + 2);
  const z = new Float64Array(w + 3);
  for (let y = 0; y < h; y++) {
    /* 圖的左右外面也算外面 */
    f[0] = 0;
    f[w + 1] = 0;
    for (let x = 0; x < w; x++) f[x + 1] = d[y * w + x]!;
    let k = 0;
    v[0] = 0;
    z[0] = -far;
    z[1] = far;
    for (let q = 1; q < w + 2; q++) {
      let s = 0;
      for (;;) {
        const p = v[k]!;
        s = (f[q]! + q * q - (f[p]! + p * p)) / (2 * q - 2 * p);
        if (s > z[k]!) break;
        k--;
      }
      k++;
      v[k] = q;
      z[k] = s;
      z[k + 1] = far;
    }
    k = 0;
    for (let x = 0; x < w; x++) {
      while (z[k + 1]! < x + 1) k++;
      const p = v[k]!;
      d[y * w + x] = Math.sqrt((x + 1 - p) ** 2 + f[p]!);
    }
  }
  return d;
}
/** 方塊模糊（橫、直各一次）；做兩輪接近高斯 */
function blurred(a: Float32Array, w: number, h: number, r: number): Float32Array {
  if (r < 1) return a;
  const n = r * 2 + 1;
  const t = new Float32Array(a.length);
  for (let y = 0; y < h; y++) {
    let s = 0;
    const o = y * w;
    for (let x = -r; x < w; x++) {
      if (x + r < w) s += a[o + x + r]!;
      if (x - r - 1 >= 0) s -= a[o + x - r - 1]!;
      if (x >= 0) t[o + x] = s / n;
    }
  }
  const out = new Float32Array(a.length);
  const s = new Float64Array(w);
  for (let y = -r; y < h; y++) {
    const [add, drop] = [(y + r) * w, (y - r - 1) * w];
    for (let x = 0; x < w; x++) {
      if (y + r < h) s[x]! += t[add + x]!;
      if (y - r - 1 >= 0) s[x]! -= t[drop + x]!;
      if (y >= 0) out[y * w + x] = s[x]! / n;
    }
  }
  return out;
}

/** 表面：遮罩、離邊緣多遠、往右與往下的傾斜 */
interface Surface {
  w: number;
  h: number;
  mask: Uint8ClampedArray;
  depth: Float32Array;
  nx: Float32Array;
  ny: Float32Array;
  round: number;
}
const surfaces = new WeakMap<Loops, { key: string; s: Surface }>();
function surfaceOf(a: Loops, box: Frame, k: number, round: number): Surface {
  const key = `${k}|${round}|${box.w}|${box.h}`;
  const hit = surfaces.get(a);
  if (hit?.key === key) return hit.s;
  const w = Math.max(2, Math.ceil(box.w * k));
  const h = Math.max(2, Math.ceil(box.h * k));
  const ctx = context(makeCanvas(w, h));
  ctx.setTransform(k, 0, 0, k, -box.x * k, -box.y * k);
  ctx.fill(new Path2D(loopsPath(a, 3)));
  const mask = ctx.getImageData(0, 0, w, h).data;
  const depth = insideDistance(mask, w, h);
  const R = Math.max(1.5, round * k);
  let up = new Float32Array(w * h);
  for (let i = 0; i < up.length; i++) {
    const d = Math.min(1, depth[i]! / R);
    up[i] = R * Math.sqrt(1 - (1 - d) ** 2);
  }
  const soft = Math.max(2, Math.round(R * 0.13));
  up = blurred(blurred(up, w, h, soft), w, h, soft) as Float32Array<ArrayBuffer>;
  const nx = new Float32Array(w * h);
  const ny = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!mask[i * 4 + 3]) continue;
      const gx = (up[x + 1 < w ? i + 1 : i]! - up[x ? i - 1 : i]!) / 2;
      const gy = (up[y + 1 < h ? i + w : i]! - up[y ? i - w : i]!) / 2;
      const l = Math.sqrt(gx * gx + gy * gy + 0.5);
      nx[i] = -gx / l;
      ny[i] = -gy / l;
    }
  const s = { w, h, mask, depth, nx, ny, round: R };
  surfaces.set(a, { key, s });
  return s;
}

/** 金屬照到的景：0 是朝上看到的天空、0.5 是地平線、1 是朝下看到的地面 */
const SKY: Record<ToneId, readonly (readonly [number, string])[]> = {
  silver: [
    [0, '#ffffff'],
    [0.16, '#dfe6f0'],
    [0.32, '#8d9bb3'],
    [0.44, '#f6f9ff'],
    [0.5, '#ffffff'],
    [0.53, '#1b2130'],
    [0.64, '#4b566d'],
    [0.8, '#b9c4d6'],
    [0.92, '#f3f6fb'],
    [1, '#9aa6bb'],
  ],
  ice: [
    [0, '#ffffff'],
    [0.18, '#bfe4ff'],
    [0.34, '#4f8fe8'],
    [0.46, '#e8f7ff'],
    [0.5, '#ffffff'],
    [0.54, '#0b1f5c'],
    [0.66, '#2f6fd6'],
    [0.82, '#8fd0ff'],
    [0.93, '#f2fbff'],
    [1, '#6fa8ee'],
  ],
  pink: [
    [0, '#ffffff'],
    [0.18, '#ffd3ea'],
    [0.34, '#f277b6'],
    [0.46, '#fff0f8'],
    [0.5, '#ffffff'],
    [0.54, '#7a124f'],
    [0.66, '#d8468f'],
    [0.82, '#ffa9d3'],
    [0.93, '#fff3fa'],
    [1, '#ef86bd'],
  ],
  gold: [
    [0, '#fffdf0'],
    [0.18, '#ffe9a3'],
    [0.34, '#d9962c'],
    [0.46, '#fff6d2'],
    [0.5, '#fffef6'],
    [0.54, '#4d2503'],
    [0.66, '#a8641a'],
    [0.82, '#f2c45a'],
    [0.93, '#fff5cf'],
    [1, '#d59a37'],
  ],
  dark: [
    [0, '#e8edf6'],
    [0.14, '#8a93a6'],
    [0.32, '#262b37'],
    [0.45, '#6d7689'],
    [0.5, '#d4dbe8'],
    [0.53, '#050608'],
    [0.7, '#12151d'],
    [0.86, '#4a5266'],
    [0.95, '#aab3c6'],
    [1, '#2a303d'],
  ],
  holo: [
    [0, '#ffffff'],
    [0.14, '#ffd0f0'],
    [0.26, '#c9a8ff'],
    [0.38, '#8fd3ff'],
    [0.48, '#e9fff6'],
    [0.53, '#6a4fd0'],
    [0.63, '#4fc9e8'],
    [0.74, '#b8ffd0'],
    [0.85, '#fff1a0'],
    [0.94, '#ffb3d6'],
    [1, '#d8b0ff'],
  ],
};
const ramps = new Map<ToneId, Uint8ClampedArray>();
function ramp(tone: ToneId): Uint8ClampedArray {
  let out = ramps.get(tone);
  if (out) return out;
  out = new Uint8ClampedArray(1024 * 3);
  const stops = SKY[tone].map(([at, c]) => [at, rgb(c)] as const);
  for (let i = 0; i < 1024; i++) {
    const t = i / 1023;
    const n = Math.max(
      1,
      stops.findIndex(([at]) => at >= t),
    );
    const [[a, ca], [b, cb]] = [stops[n - 1]!, stops[n]!];
    const f = Math.min(1, Math.max(0, (t - a) / (b - a)));
    for (let c = 0; c < 3; c++) out[i * 3 + c] = ca[c]! + (cb[c]! - ca[c]!) * f;
  }
  ramps.set(tone, out);
  return out;
}
/** a 到 b 之間平滑地從 0 變 1（a 可以比 b 大） */
const step = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function chrome(s: Surface, o: Look, shine: number): ImageData {
  const out = new ImageData(s.w, s.h);
  const px = out.data;
  const sky = ramp(o.tone);
  /* 光從上面來是 90 度；會動的整圈轉 */
  const a = ((o.angle - 90) * Math.PI) / 180 + shine * Math.PI * 2;
  const [ca, sa] = [Math.cos(a), Math.sin(a)];
  const wave = shine * Math.PI * 2;
  const rim = Math.max(1.2, s.round * 0.16);
  for (let y = 0; y < s.h; y++) {
    const py = y / s.h - 0.5;
    for (let x = 0; x < s.w; x++) {
      const i = y * s.w + x;
      const alpha = s.mask[i * 4 + 3]!;
      if (!alpha) continue;
      const [nx, ny] = [s.nx[i]!, s.ny[i]!];
      const up = ny * ca - nx * sa;
      const side = nx * ca + ny * sa;
      const u = x / s.w - 0.5;
      const v =
        0.5 +
        up * 0.46 +
        py * 0.24 +
        side * 0.05 +
        0.05 * Math.sin(u * 8 + py * 3 + wave) +
        0.02 * Math.sin(u * 17 - py * 6 - wave) +
        0.03;
      const at = Math.min(1023, Math.max(0, Math.round(v * 1023))) * 3;
      const edge = 0.45 + 0.55 * step(0, rim, s.depth[i]!);
      /* 一小塊最亮的反光 */
      const hot = step(0.55, 0.95, -up * 0.8 + side * -0.5) * 90 * edge;
      px[i * 4] = sky[at]! * edge + hot;
      px[i * 4 + 1] = sky[at + 1]! * edge + hot;
      px[i * 4 + 2] = sky[at + 2]! * edge + hot;
      px[i * 4 + 3] = alpha;
    }
  }
  return out;
}
function jelly(s: Surface, o: Look, shine: number): ImageData {
  const out = new ImageData(s.w, s.h);
  const px = out.data;
  const [body, deep, light] = [
    rgb(o.main),
    rgb(mix(o.main, '#0a0018', 0.42)),
    rgb(mix(o.sub, '#ffffff', 0.45)),
  ];
  const a = ((o.angle - 90) * Math.PI) / 180 + shine * Math.PI * 2;
  const [ca, sa] = [Math.cos(a), Math.sin(a)];
  for (let y = 0; y < s.h; y++) {
    const py = y / s.h - 0.5;
    for (let x = 0; x < s.w; x++) {
      const i = y * s.w + x;
      const alpha = s.mask[i * 4 + 3]!;
      if (!alpha) continue;
      const [nx, ny] = [s.nx[i]!, s.ny[i]!];
      const up = ny * ca - nx * sa;
      const side = nx * ca + ny * sa;
      const tilt = Math.min(1, nx * nx + ny * ny);
      const d = s.depth[i]!;
      /* 朝下的那一側透光，最外圈是深色 */
      const glow = step(0.1, 0.95, up) * 0.85 + step(-0.4, 0.6, py) * 0.25;
      const dark = step(0.62, 1, tilt) * (1 - glow * 0.8) * 0.75;
      const bead =
        step(0.34, 0.5, -up) *
        (1 - step(0.74, 0.92, -up)) *
        (1 - step(0.4, 0.75, Math.abs(side))) *
        step(s.round * 0.05, s.round * 0.14, d);
      /* 上半部一大片的反光，下緣是彎的 */
      const u = x / s.w - 0.5;
      const sheet =
        step(s.round * 0.2, s.round * 0.3, d) *
        step(0.012, -0.012, py + 0.05 - 0.07 * Math.cos(u * 6)) *
        (0.62 - (py + 0.5) * 0.85);
      const gloss = Math.min(1, Math.max(bead, sheet));
      for (let c = 0; c < 3; c++) {
        let v = body[c]! + (light[c]! - body[c]!) * Math.min(1, glow);
        v += (deep[c]! - v) * dark;
        px[i * 4 + c] = v + (255 - v) * gloss * 0.92;
      }
      px[i * 4 + 3] = alpha * Math.min(1, 0.84 + dark * 0.2 + gloss * 0.2);
    }
  }
  return out;
}

export function rasterFinish(a: Loops, o: Look, r: Render & { unit: number }): Shape[] {
  const f = frameOf(a);
  const [l, t, right, b] = spread({ ...o, border: 0 }, r.unit);
  const pad = 1.5 / r.scale;
  const box: Frame = {
    x: f.x - l - pad,
    y: f.y - t - pad,
    w: f.w + l + right + pad * 2,
    h: f.h + t + b + pad * 2,
  };
  const k = Math.min(r.scale, 4096 / Math.max(box.w, box.h));
  const amount = o.amount / 100;
  const place = (source: Canvas, w: number, h: number): Shape[] => [
    { type: 'image', source: source as CanvasImageSource, x: box.x, y: box.y, w: w / k, h: h / k },
  ];
  if (o.finish === 'chrome' || o.finish === 'jelly') {
    /* 小圖多算一倍再縮小，斜的邊才平滑 */
    const fine = k * Math.min(2, Math.max(1, 1400 / (Math.max(box.w, box.h) * k)));
    const round = o.finish === 'chrome' ? 4 + amount * 32 : 8 + amount * 52;
    const s = surfaceOf(a, box, fine, round * r.unit);
    const canvas = makeCanvas(s.w, s.h);
    context(canvas).putImageData(
      (o.finish === 'chrome' ? chrome : jelly)(s, o, r.shine ?? 0),
      0,
      0,
    );
    return [
      {
        type: 'image',
        source: canvas as CanvasImageSource,
        x: box.x,
        y: box.y,
        w: s.w / fine,
        h: s.h / fine,
      },
    ];
  }
  const w = Math.max(2, Math.ceil(box.w * k));
  const h = Math.max(2, Math.ceil(box.h * k));
  const canvas = makeCanvas(w, h);
  const ctx = context(canvas);
  const shape = new Path2D(loopsPath(a, 3));
  if (o.finish === 'glow') {
    const wide = (6 + amount * 20) * r.unit * k;
    const pulse = r.shine === undefined ? 1 : 0.72 + 0.28 * Math.cos(r.shine * Math.PI * 2);
    ctx.setTransform(k, 0, 0, k, -box.x * k, -box.y * k);
    for (const [color, blur, times] of [
      [o.sub, wide * 1.7, 2],
      [o.main, wide * 0.8, 2],
      [o.main, wide * 0.3, 1],
    ] as const) {
      ctx.shadowColor = color;
      ctx.shadowBlur = blur;
      ctx.fillStyle = color;
      ctx.globalAlpha = pulse;
      for (let i = 0; i < times; i++) ctx.fill(shape);
    }
    ctx.shadowColor = 'transparent';
    ctx.globalAlpha = 1;
    ctx.fillStyle = mix(o.main, '#ffffff', 0.86);
    ctx.fill(shape);
    return place(canvas, w, h);
  }
  /* 像素：一格一格取樣 */
  const cells = Math.round(52 - amount * 36);
  const cell = Math.max(1, Math.round(((200 * r.unit) / cells) * k));
  const [cols, rows] = [Math.ceil(w / cell), Math.ceil(h / cell)];
  const small = context(makeCanvas(cols * 4, rows * 4));
  const q = (4 / cell) * k;
  small.setTransform(q, 0, 0, q, -box.x * q, -box.y * q);
  small.fill(shape);
  const seen = small.getImageData(0, 0, cols * 4, rows * 4).data;
  const on = new Uint8Array(cols * rows);
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      let sum = 0;
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 4; i++) sum += seen[((y * 4 + j) * cols * 4 + x * 4 + i) * 4 + 3]!;
      on[y * cols + x] = sum > 255 * 16 * 0.42 ? 1 : 0;
    }
  const at = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < cols && y < rows && !!on[y * cols + x];
  const [lit, body, shade] = [mix(o.main, '#ffffff', 0.55), o.main, o.sub];
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      if (!at(x, y)) continue;
      ctx.fillStyle =
        !at(x, y + 1) || !at(x + 1, y) ? shade : !at(x, y - 1) || !at(x - 1, y) ? lit : body;
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  return place(canvas, w, h);
}
