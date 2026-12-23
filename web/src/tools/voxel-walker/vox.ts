/**
 * 方塊小人的畫法（規格 1.4）：每個部位是一堆小方塊，轉好之後一顆一顆投影到小畫布上，前面的蓋住後面的。
 *
 * - 部位自己的座標：x 往前、y 往角色的左手邊、z 往上；單位是一顆方塊。
 * - 畫面：X 往右、Y 往看的人、Z 往上；朝向 0 是面對看的人。
 * - 全部用數字陣列算，不用 canvas 的 API，所以每次畫出來都一樣，也能在測試裡跑。
 */

/** 3×3 旋轉（列）＋移動 */
export interface Frame {
  m: readonly number[];
  t: readonly [number, number, number];
}
export const HOME: Frame = { m: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [0, 0, 0] };
const mul = (a: readonly number[], b: readonly number[]): number[] => {
  const o = new Array<number>(9);
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++)
      o[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[c + 3] + a[r * 3 + 2] * b[c + 6];
  return o;
};
export function toWorld(f: Frame, x: number, y: number, z: number): [number, number, number] {
  const { m, t } = f;
  return [
    m[0] * x + m[1] * y + m[2] * z + t[0],
    m[3] * x + m[4] * y + m[5] * z + t[1],
    m[6] * x + m[7] * y + m[8] * z + t[2],
  ];
}
/** 往前傾（繞左右軸；正的是頭往前） */
const pitch = (a: number) => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)];
/** 往旁邊倒（繞前後軸；正的是下端往左） */
const roll = (a: number) => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)];
/** 轉身（正的是往左轉） */
const yaw = (a: number) => [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1];
/** 接在 f 的 (x, y, z) 上，再依序轉身、前傾、側倒 */
export function joint(
  f: Frame,
  x: number,
  y: number,
  z: number,
  { p = 0, r = 0, w = 0 }: { p?: number; r?: number; w?: number } = {},
): Frame {
  let m: readonly number[] = f.m;
  if (w) m = mul(m, yaw(w));
  if (p) m = mul(m, pitch(p));
  if (r) m = mul(m, roll(r));
  return { m, t: toWorld(f, x, y, z) };
}
/** 從 a 指到 b 的一節（部位往下長，−z 對準 b）；side 是左右軸的參考 */
export function along(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  side: readonly [number, number, number],
): Frame {
  const n = (v: number[]) => {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  };
  const z = n([a[0] - b[0], a[1] - b[1], a[2] - b[2]]);
  const d = side[0] * z[0] + side[1] * z[1] + side[2] * z[2];
  const y = n([side[0] - z[0] * d, side[1] - z[1] * d, side[2] - z[2] * d]);
  const x = [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]];
  return { m: [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]], t: a };
}
/**
 * 兩節骨頭：知道兩端，算中間的關節在哪裡（餘弦定理）。hint 是關節往哪邊彎。搆不到時伸直。
 */
export function twoBone(
  root: readonly [number, number, number],
  target: readonly [number, number, number],
  a: number,
  b: number,
  hint: readonly [number, number, number],
): { mid: [number, number, number]; end: [number, number, number] } {
  const v = [target[0] - root[0], target[1] - root[1], target[2] - root[2]];
  const len = Math.hypot(v[0], v[1], v[2]) || 1e-6;
  const u = v.map((n) => n / len);
  const d = Math.min(Math.max(len, Math.abs(a - b) + 1e-3), a + b - 1e-3);
  const cos = (a * a + d * d - b * b) / (2 * a * d);
  const sin = Math.sqrt(Math.max(0, 1 - cos * cos));
  const k = hint[0] * u[0] + hint[1] * u[1] + hint[2] * u[2];
  const q = hint.map((h, i) => h - k * u[i]);
  const l = Math.hypot(q[0], q[1], q[2]) || 1;
  const at = (i: number) => root[i] + u[i] * a * cos + (q[i] / l) * a * sin;
  return {
    mid: [at(0), at(1), at(2)],
    end: [root[0] + u[0] * d, root[1] + u[1] * d, root[2] + u[2] * d],
  };
}

/** 一個部位：看得到的方塊（位置、顏色、露出來的面） */
export interface Part {
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;
  /** 0xRRGGBB */
  color: Int32Array;
  /** 露出的面：1 前 2 後 4 左 8 右 16 上 32 下 */
  mask: Uint8Array;
}
/** 十二個斜角的鄰居，和它夾在哪兩個面中間 */
const EDGES: readonly (readonly [number, number, number, number])[] = [
  [1, 1, 0, 5],
  [1, -1, 0, 9],
  [-1, 1, 0, 6],
  [-1, -1, 0, 10],
  [1, 0, 1, 17],
  [-1, 0, 1, 18],
  [0, 1, 1, 20],
  [0, -1, 1, 24],
  [1, 0, -1, 33],
  [-1, 0, -1, 34],
  [0, 1, -1, 36],
  [0, -1, -1, 40],
];
export type Fill = (x: number, y: number, z: number) => string | null | undefined | false;

/** 在 [x0, x1) × [y0, y1) × [z0, z1) 裡一顆一顆問要不要放；問的是方塊的正中間 */
export function buildPart(
  box: readonly [x0: number, x1: number, y0: number, y1: number, z0: number, z1: number],
  fill: Fill,
  palette: Readonly<Record<string, string>>,
): Part {
  const [x0, x1, y0, y1, z0, z1] = box;
  const [w, d, h] = [x1 - x0, y1 - y0, z1 - z0];
  const grid = new Int32Array(w * d * h).fill(-1);
  const at = (i: number, j: number, k: number) => (k * d + j) * w + i;
  const rgb = new Map<string, number>();
  for (let k = 0; k < h; k++)
    for (let j = 0; j < d; j++)
      for (let i = 0; i < w; i++) {
        const c = fill(x0 + i + 0.5, y0 + j + 0.5, z0 + k + 0.5);
        if (!c) continue;
        const hex = palette[c] ?? c;
        let n = rgb.get(hex);
        if (n === undefined) {
          n = Number.parseInt(hex.slice(1), 16) || 0;
          rgb.set(hex, n);
        }
        grid[at(i, j, k)] = n;
      }
  const out: number[][] = [[], [], [], [], []];
  const empty = (i: number, j: number, k: number) =>
    i < 0 || j < 0 || k < 0 || i >= w || j >= d || k >= h || grid[at(i, j, k)] < 0;
  for (let k = 0; k < h; k++)
    for (let j = 0; j < d; j++)
      for (let i = 0; i < w; i++) {
        const c = grid[at(i, j, k)];
        if (c < 0) continue;
        let mask =
          (empty(i + 1, j, k) ? 1 : 0) |
          (empty(i - 1, j, k) ? 2 : 0) |
          (empty(i, j + 1, k) ? 4 : 0) |
          (empty(i, j - 1, k) ? 8 : 0) |
          (empty(i, j, k + 1) ? 16 : 0) |
          (empty(i, j, k - 1) ? 32 : 0);
        /* 藏在裡面、但斜角露出來的也要：斜著看時會從兩顆中間的縫看到它 */
        if (!mask)
          for (const [di, dj, dk, m] of EDGES) if (empty(i + di, j + dj, k + dk)) mask |= m;
        if (!mask) continue;
        out[0].push(x0 + i + 0.5);
        out[1].push(y0 + j + 0.5);
        out[2].push(z0 + k + 0.5);
        out[3].push(c);
        out[4].push(mask);
      }
  return {
    x: Float32Array.from(out[0]),
    y: Float32Array.from(out[1]),
    z: Float32Array.from(out[2]),
    color: Int32Array.from(out[3]),
    mask: Uint8Array.from(out[4]),
  };
}

export interface View {
  /** 一顆方塊幾個像素 */
  scale: number;
  /** 從多高的角度看（弧度；90° 是正上方） */
  pitch: number;
  /** 原點在畫布的哪裡 */
  x: number;
  y: number;
}
export interface Buffer {
  width: number;
  height: number;
  pixels: Uint8ClampedArray<ArrayBuffer>;
  depth: Float32Array;
}
export function createBuffer(width: number, height: number): Buffer {
  return {
    width,
    height,
    pixels: new Uint8ClampedArray(width * height * 4),
    depth: new Float32Array(width * height).fill(-1e9),
  };
}
export function clearBuffer(b: Buffer): void {
  b.pixels.fill(0);
  b.depth.fill(-1e9);
}

/** 光從左上前方來 */
const LIGHT = [-0.42, 0.5, 0.76];
/** 亮度只分幾級，看起來才像像素畫 */
const step = (v: number) => Math.round(v * 9) / 9;
const lit = (nx: number, ny: number, nz: number) =>
  step(0.7 + 0.42 * Math.max(-0.45, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]));
const NORMALS = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];

/** 把一個部位畫上去。f 是「部位 → 畫面的世界」 */
export function drawPart(b: Buffer, view: View, part: Part, f: Frame): void {
  const { scale: s, pitch: p } = view;
  const [sp, cp] = [Math.sin(p), Math.cos(p)];
  const { m, t } = f;
  /* 六個面轉過去之後朝哪裡、多亮 */
  const faces = NORMALS.map(([x, y, z]) => {
    const n = [
      m[0] * x + m[1] * y + m[2] * z,
      m[3] * x + m[4] * y + m[5] * z,
      m[6] * x + m[7] * y + m[8] * z,
    ];
    return { up: n[2], toward: n[1] * cp + n[2] * sp, light: lit(n[0], n[1], n[2]) };
  });
  /* 每一種「露出哪幾面」各算一次：上面那截多亮、側面那截多亮 */
  const tops = new Float32Array(64);
  const sides = new Float32Array(64);
  for (let k = 1; k < 64; k++) {
    let [best, side, weight] = [0, 0, 0];
    for (let i = 0; i < 6; i++) {
      if (!(k & (1 << i))) continue;
      const q = faces[i];
      if (q.up > 0.55 && q.toward > 0) best = Math.max(best, q.light);
      const w = q.up > 0.55 ? 0 : Math.max(0, q.toward) ** 2;
      side += q.light * w;
      weight += w;
    }
    sides[k] = weight > 1e-4 ? step(side / weight) : best || 0.6;
    tops[k] = best || sides[k];
  }
  const w = s * 1.16;
  const topH = s * sp * 1.12;
  const all = s * cp + topH;
  const { width, height, pixels, depth } = b;
  for (let i = 0; i < part.x.length; i++) {
    const [x, y, z] = [part.x[i], part.y[i], part.z[i]];
    const wx = m[0] * x + m[1] * y + m[2] * z + t[0];
    const wy = m[3] * x + m[4] * y + m[5] * z + t[1];
    const wz = m[6] * x + m[7] * y + m[8] * z + t[2];
    const far = wy * cp + wz * sp;
    const cx = view.x + wx * s;
    const cy = view.y + wy * s * sp - wz * s * cp;
    const x0 = Math.max(0, Math.round(cx - w / 2));
    const x1 = Math.min(width, Math.max(x0 + 1, Math.round(cx + w / 2)));
    const ya = Math.round(cy - all / 2);
    const yb = Math.round(cy - all / 2 + topH);
    const y1 = Math.min(height, Math.max(ya + 1, Math.round(cy + all / 2)));
    const c = part.color[i];
    const k = part.mask[i];
    for (let py = Math.max(0, ya); py < y1; py++) {
      const v = py < yb ? tops[k] : sides[k];
      for (let px = x0; px < x1; px++) {
        const o = py * width + px;
        if (depth[o] >= far) continue;
        depth[o] = far;
        const q = o * 4;
        /* 亮的往暖色、暗的往藍色偏一點 */
        const cool = v < 0.78 ? (0.78 - v) * 26 : 0;
        const warm = v > 1 ? (v - 1) * 90 : 0;
        pixels[q] = ((c >> 16) & 255) * Math.min(1, v) + warm;
        pixels[q + 1] = ((c >> 8) & 255) * Math.min(1, v) + warm * 0.9;
        pixels[q + 2] = (c & 255) * Math.min(1, v) + warm * 0.7 + cool;
        pixels[q + 3] = 255;
      }
    }
  }
}

/** 地上的影子：畫在還沒有東西的地方（dots＝隔一點畫一點，不用半透明） */
export function drawShadow(
  b: Buffer,
  view: View,
  x: number,
  y: number,
  r: number,
  a: number,
  dots = false,
): void {
  const { scale: s, pitch: p } = view;
  const [cx, cy] = [view.x + x * s, view.y + y * s * Math.sin(p)];
  const [rx, ry] = [r * s, r * s * Math.sin(p)];
  for (let py = Math.max(0, Math.floor(cy - ry)); py < Math.min(b.height, cy + ry); py++)
    for (let px = Math.max(0, Math.floor(cx - rx)); px < Math.min(b.width, cx + rx); px++) {
      if (((px + 0.5 - cx) / rx) ** 2 + ((py + 0.5 - cy) / ry) ** 2 > 1) continue;
      const q = (py * b.width + px) * 4;
      if (b.pixels[q + 3] || (dots && (px + py) % 2)) continue;
      b.pixels[q] = 14;
      b.pixels[q + 1] = 12;
      b.pixels[q + 2] = 24;
      b.pixels[q + 3] = dots ? 255 : a * 255;
    }
}

/**
 * 描邊：外面一圈（空的像素旁邊有東西），inner＝true 時前後差很多的地方也壓暗一條，手腳疊在身上才分得開。
 */
export function outline(b: Buffer, color: string | null, inner: boolean, gap: number): void {
  const { width: w, height: h, pixels, depth } = b;
  const n = color ? Number.parseInt(color.slice(1), 16) || 0 : 0;
  const near = [-1, 1, -w, w];
  const ring: number[] = [];
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const o = y * w + x;
      const mine = depth[o];
      if (mine < -1e8) {
        if (color && near.some((d) => depth[o + d] > -1e8)) ring.push(o);
        continue;
      }
      if (!inner) continue;
      /* 被前面的東西擋住的那一側壓暗 */
      if (near.some((d) => depth[o + d] > -1e8 && depth[o + d] - mine > gap)) {
        const q = o * 4;
        pixels[q] *= 0.62;
        pixels[q + 1] *= 0.6;
        pixels[q + 2] *= 0.68;
      }
    }
  for (const o of ring) {
    const q = o * 4;
    pixels[q] = n >> 16;
    pixels[q + 1] = (n >> 8) & 255;
    pixels[q + 2] = n & 255;
    pixels[q + 3] = 255;
  }
}
