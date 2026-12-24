/**
 * 彩光粒子的小圖：一點一點算亮度，紅綠藍三個顏色各錯開一點（稜鏡把光拆開），再收成「顏色＋透明度」。
 * 透明度取三個顏色裡最亮的，所以透明的底、黑底、疊在圖上看起來都是光，邊緣不會有一圈灰。
 */
import { hsvToRgb, parseColor, rgbToHsv } from '@/core/color';
import { makeCanvas } from '@/core/image';
import { createRandom } from '@/core/timeline/random';
import type { Form } from './glints';

export interface Sprite {
  image: HTMLCanvasElement | OffscreenCanvas;
  /** 半寬、半高，單位是粒子的半徑 */
  rx: number;
  ry: number;
}
export interface SpriteSpec {
  form: Form;
  variant: number;
  /** 0（側面）～1（正面） */
  face: number;
  /** 糊多少，單位是粒子的半徑 */
  blur: number;
  power: number;
  tint: Rgb;
  /** 色散強度，1 是一般 */
  chroma: number;
  /** 一個半徑用幾個像素畫（小的、糊的不用那麼細） */
  res: number;
}
type Rgb = readonly [number, number, number];
type Pt = readonly [number, number];
type Field = (x: number, y: number) => number;

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** 凸多邊形到邊的距離（裡面是負的）；點照順時針或逆時針排都可以 */
function convex(pts: readonly Pt[]): Field {
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const edges = pts.map((p, i) => {
    const q = pts[(i + 1) % pts.length]!;
    const [ux, uy] = [q[0] - p[0], q[1] - p[1]];
    const len = Math.hypot(ux, uy) || 1;
    const flip = (uy * (cx - p[0]) - ux * (cy - p[1])) / len > 0 ? -1 : 1;
    const [nx, ny] = [(uy / len) * flip, (-ux / len) * flip];
    return {
      ax: p[0],
      ay: p[1],
      ux,
      uy,
      q: ux * ux + uy * uy || 1,
      nx,
      ny,
      c: nx * p[0] + ny * p[1],
    };
  });
  return (x, y) => {
    let d = -9;
    for (const e of edges) d = Math.max(d, e.nx * x + e.ny * y - e.c);
    if (d <= 0) return d;
    /* 外面要算到線段的距離：只看邊的延長線時，尖角外面會拖出一長條 */
    let near = 81;
    for (const e of edges) {
      const [px, py] = [x - e.ax, y - e.ay];
      const t = Math.min(1, Math.max(0, (px * e.ux + py * e.uy) / e.q));
      const [qx, qy] = [px - e.ux * t, py - e.uy * t];
      near = Math.min(near, qx * qx + qy * qy);
    }
    return Math.sqrt(near);
  };
}
/** 稜鏡碎片的外形：兩邊平行、頭尾是尖的 */
const SHARDS: readonly (readonly Pt[])[] = [
  [
    [-1, -0.2],
    [0.5, -0.21],
    [1, 0.2],
    [-0.5, 0.21],
  ],
  [
    [-1, -0.05],
    [-0.55, -0.2],
    [0.78, -0.13],
    [1, 0.05],
    [0.55, 0.2],
    [-0.78, 0.13],
  ],
  [
    [-1, 0],
    [-0.25, -0.17],
    [1, 0],
    [0.25, 0.17],
  ],
  [
    [-1, -0.13],
    [0.66, -0.17],
    [1, 0.1],
    [-0.72, 0.17],
  ],
];
/** 不規則的玻璃碎片：三角形、四邊形 */
const shatter = (variant: number): Pt[] => {
  const r = createRandom(`shatter-${variant}`);
  const n = 3 + (variant % 3);
  const at = r.next() * 7;
  return Array.from({ length: n }, (_, i): Pt => {
    const a = at + ((i + r.range(-0.3, 0.3)) / n) * Math.PI * 2;
    const q = i === 0 ? 1 : r.range(0.38, 1);
    return [Math.cos(a) * q, Math.sin(a) * q];
  });
};
const HEX: readonly Pt[] = Array.from(
  { length: 6 },
  (_, i): Pt => [Math.cos((i * Math.PI) / 3), Math.sin((i * Math.PI) / 3)],
);
export const VARIANTS: Record<Form, number> = {
  shard: SHARDS.length,
  shatter: 6,
  flake: 1,
  foil: 5,
  petal: 1,
  disc: 1,
  ring: 1,
  drop: 3,
  dot: 1,
  star: 2,
};
/** 這幾種會翻面 */
export const FLIPS = new Set<Form>(['shard', 'shatter', 'flake', 'foil', 'petal']);

/** 沒有糊時邊緣的軟硬 */
const EDGE: Record<Form, number> = {
  shard: 0.035,
  shatter: 0.03,
  flake: 0.12,
  foil: 0.16,
  petal: 0.07,
  disc: 0.24,
  ring: 0.07,
  drop: 0.14,
  dot: 0.5,
  star: 0,
};
/** 半高（正面時） */
const TALL: Partial<Record<Form, number>> = { shard: 0.21, petal: 0.66, drop: 0.5 };

function fieldOf({ form, variant, face, blur }: SpriteSpec): Field {
  const soft = EDGE[form] + blur;
  const cover = (d: number) => smooth(soft, -soft, d);
  const squash = Math.max(0.1, face);
  const flat = (pts: readonly Pt[]) => pts.map(([x, y]): Pt => [x, y * squash]);
  if (form === 'shard') {
    const d = convex(flat(SHARDS[variant]!));
    return (x, y) => cover(d(x, y));
  }
  if (form === 'flake' || form === 'foil') {
    const d = convex(flat(form === 'flake' ? HEX : shatter(variant)));
    return (x, y) => cover(d(x, y));
  }
  if (form === 'shatter') {
    const pts = flat(shatter(variant));
    const d = convex(pts);
    /* 一條稜線把碎片分成亮、暗兩面；迎著光的那幾邊才亮 */
    const [a, b] = [pts[0]!, pts[1]!];
    const m: Pt = [(b[0] + pts[2]![0]) / 2, (b[1] + pts[2]![1]) / 2];
    const w = 0.028 + blur * 0.7;
    return (x, y) => {
      const v = d(x, y);
      const c = cover(v);
      if (!c) return 0;
      const side = (m[0] - a[0]) * (y - a[1]) - (m[1] - a[1]) * (x - a[0]);
      const rim = Math.exp(-(((v + w) / w) ** 2));
      const lit = smooth(-0.35, 0.8, x * 0.55 - (y / squash) * 0.83);
      return c * (side > 0 ? 0.16 + 0.4 * lit : 0.05 + 0.12 * lit) + rim * (0.08 + 1.1 * lit);
    };
  }
  if (form === 'petal') {
    /* 尖的那頭在左、越往右越寬，右邊挖一個缺口 */
    return (x, y) => {
      const t = Math.min(1, Math.max(0, (x + 1) / 2));
      const v = Math.abs(y) / squash;
      const wide = 0.66 * t ** 0.8 * Math.sqrt(1 - t ** 7);
      const notch = x - (0.74 + v * 1.1);
      const d = Math.max((v - wide) * 0.75 * (0.3 + 0.7 * squash), notch * 0.6, Math.abs(x) - 1);
      return cover(d) * (0.35 + 0.65 * smooth(-1, 0.9, x));
    };
  }
  if (form === 'drop') {
    /* 靠近鏡頭的光點：兩顆水滴黏在一起 */
    const r = createRandom(`drop-${variant}`);
    const [ax, bx, ar, br] = [-0.52, r.range(0.3, 0.6), r.range(0.38, 0.46), r.range(0.2, 0.34)];
    const by = r.range(-0.2, 0.2);
    return (x, y) => {
      const [p, q] = [Math.hypot(x - ax, y) - ar, Math.hypot(x - bx, y - by) - br];
      const h = Math.max(0, 0.62 - Math.abs(p - q)) / 0.62;
      return cover(Math.min(p, q) - h * h * 0.62 * 0.25);
    };
  }
  if (form === 'ring')
    /* 失焦的光斑：裡面淡、外圈亮 */
    return (x, y) => {
      const q = Math.hypot(x, y);
      return cover(q - 1) * (0.42 + 0.58 * smooth(0.62, 0.98, q));
    };
  return (x, y) => cover(Math.hypot(x, y) - (form === 'dot' ? 0.6 : 0.86));
}
/** 十字光芒：scale 是這個顏色的光芒長度（紅的比藍的長） */
function starLight(x: number, y: number, scale: number, variant: number, blur: number): number {
  const ray = (u: number, v: number, len: number) => {
    const q = 1 - Math.abs(u) / (len * scale);
    if (q <= 0) return 0;
    const w = 0.012 + 0.03 * q + blur * 0.12;
    return q * q * Math.exp(-((v / w) ** 2));
  };
  const s = Math.SQRT1_2;
  const extra = variant
    ? ray((x + y) * s, (x - y) * s, 0.36) + ray((x - y) * s, (x + y) * s, 0.36)
    : 0;
  const q = x * x + y * y;
  return (
    ray(y, x, 0.96) +
    ray(x, y, 0.62) +
    extra * 0.6 +
    1.6 * Math.exp(-q / 0.0035) +
    0.1 * Math.exp(-q / (0.05 * scale)) * Math.max(0, 1 - q)
  );
}

/** 側面時光線射進鏡頭：碎片越薄越亮；玻璃、薄片轉到某個角度閃一下 */
export function shineOf(form: Form, face: number): number {
  if (form === 'shard') return 0.24 + 2.6 * (1 - face) ** 1.4;
  if (form === 'shatter' || form === 'flake' || form === 'foil')
    return 0.42 + 2.6 * Math.exp(-(((face - 0.82) / 0.11) ** 2));
  if (form === 'petal') return 0.6 + 0.9 * (1 - face);
  return 1;
}

/** 選的顏色 → 光的顏色：色相偏一點，太暗的顏色拉亮（黑色的光看不見） */
export function lightTint(color: string, shift: number): Rgb {
  const c = parseColor(color) ?? { r: 255, g: 255, b: 255, a: 1 };
  const v = rgbToHsv(c);
  const { r, g, b } = hsvToRgb({ h: (v.h + shift + 360) % 360, s: v.s, v: Math.max(0.35, v.v) });
  /* 顏色拉濃：光一淡就會變灰 */
  const deep = (v: number) => (v / 255) ** 1.8;
  return [deep(r), deep(g), deep(b)];
}

/**
 * 光譜取 7 個點，從紅到紫各錯開一點；每個點分給紅綠藍多少（每個顏色加起來是 1）。
 * 只取紅綠藍三個點的話，色散調大會變成三條色帶，不是連續的彩虹。
 */
export const SPECTRUM: readonly { at: number; weight: Rgb }[] = (() => {
  const at = [-1, -2 / 3, -1 / 3, 0, 1 / 3, 2 / 3, 1];
  const bell = (v: number, mid: number) => Math.exp(-(((v - mid) / 0.36) ** 2));
  const mids = [-0.8, 0, 0.8];
  const sums = mids.map((m) => at.reduce((s, v) => s + bell(v, m), 0));
  return at.map((v) => ({
    at: v,
    weight: mids.map((m, c) => bell(v, m) / sums[c]!) as unknown as Rgb,
  }));
})();

/** 一個顏色的亮度收進 0～1：很亮的地方慢慢變白，不會一刀切平 */
export const tone = (light: number): number => 1 - Math.exp(-light);

/** 一種形狀的光：每個像素的紅綠藍各收到多少光（還沒上色）。換顏色、亮度時共用同一張 */
interface Shape {
  w: number;
  h: number;
  rx: number;
  ry: number;
  light: Float32Array;
}
function makeShape(spec: SpriteSpec): Shape {
  const { form, face, blur, chroma, res } = spec;
  const split = (form === 'shard' ? 0.062 : form === 'petal' ? 0.055 : 0.043) * chroma;
  const room = EDGE[form] + blur + split + 0.03;
  const star = form === 'star';
  const rx = star ? 1.12 : 1 + room;
  const ry = star ? 1.12 : (TALL[form] ?? 1) * (FLIPS.has(form) ? Math.max(0.1, face) : 1) + room;
  const [w, h] = [Math.ceil(rx * res) * 2, Math.ceil(ry * res) * 2];
  const light = new Float32Array(w * h * 3);
  /* 圖的邊緣一定淡到沒有，才不會看到切掉的直線 */
  const fade = 0.03 + blur * 0.4;
  const [kx, ky] = [(2 * rx) / w, (2 * ry) / h];
  const edgeAt = (x: number, y: number) =>
    Math.min(1, (rx - Math.abs(x)) / fade, (ry - Math.abs(y)) / fade);
  if (star) {
    for (let j = 0, i = 0; j < h; j++)
      for (let k = 0; k < w; k++) {
        const [x, y] = [(k + 0.5) * kx - rx, (j + 0.5) * ky - ry];
        for (let c = 0; c < 3; c++, i++)
          light[i] =
            starLight(x, y, 1 - (c - 1) * 0.16 * chroma, spec.variant, blur) * edgeAt(x, y);
      }
    return { w, h, rx, ry, light };
  }
  /* 形狀只算一次，七種顏色從同一張錯開來讀 */
  const field = fieldOf(spec);
  const cover = new Float32Array(w * h);
  for (let j = 0, i = 0; j < h; j++)
    for (let k = 0; k < w; k++, i++) cover[i] = field((k + 0.5) * kx - rx, (j + 0.5) * ky - ry);
  for (const { at, weight } of SPECTRUM) {
    const [dx, dy] = [(at * split * 0.45) / kx, (at * split) / ky];
    const [fx, fy] = [Math.floor(dx), Math.floor(dy)];
    const [u, v] = [dx - fx, dy - fy];
    const [wa, wb, wc, wd] = [(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v];
    const [r, g, b] = weight;
    for (let j = Math.max(0, -fy); j < Math.min(h, h - 1 - fy); j++)
      for (let k = Math.max(0, -fx); k < Math.min(w, w - 1 - fx); k++) {
        const q = (j + fy) * w + k + fx;
        const f = cover[q]! * wa + cover[q + 1]! * wb + cover[q + w]! * wc + cover[q + w + 1]! * wd;
        if (!f) continue;
        const i = (j * w + k) * 3;
        light[i]! += f * r;
        light[i + 1]! += f * g;
        light[i + 2]! += f * b;
      }
  }
  for (let j = 0, i = 0; j < h; j++)
    for (let k = 0; k < w; k++) {
      const e = edgeAt((k + 0.5) * kx - rx, (j + 0.5) * ky - ry);
      for (let c = 0; c < 3; c++, i++) light[i]! *= e;
    }
  return { w, h, rx, ry, light };
}
/** tone 的對照表：0～8，再亮就是全白 */
const TONES = Float32Array.from({ length: 2049 }, (_, i) => tone(i / 256));

/** 存起來重複用，總像素數到上限就全部重來 */
function memo<T>(limit: number, cost: (v: T) => number) {
  const kept = new Map<string, T>();
  let used = 0;
  return (key: string, make: () => T): T => {
    let hit = kept.get(key);
    if (hit === undefined) {
      hit = make();
      used += cost(hit);
      if (used > limit) {
        kept.clear();
        used = cost(hit);
      }
      kept.set(key, hit);
    }
    return hit;
  };
}
const shapes = memo<Shape>(4_000_000, (s) => s.w * s.h);
const sprites = memo<Sprite>(16_000_000, (s) => s.image.width * s.image.height);

export function spriteOf(spec: SpriteSpec): Sprite {
  const shape = [spec.form, spec.variant, spec.face, spec.blur, spec.chroma, spec.res].join();
  return sprites(`${shape}|${spec.power}|${spec.tint.join()}`, () =>
    paintSprite(
      spec,
      shapes(shape, () => makeShape(spec)),
    ),
  );
}
function paintSprite(spec: SpriteSpec, { w, h, rx, ry, light }: Shape): Sprite {
  const { form, face, blur } = spec;
  const image = makeCanvas(w, h);
  const ctx = image.getContext('2d') as CanvasRenderingContext2D | null;
  if (!ctx) return { image, rx, ry };
  const data = ctx.createImageData(w, h);
  const px = data.data;
  const shine = shineOf(form, face);
  /* 光攤得越開越淡 */
  const gain = ((spec.power * shine * 1.5) / (1 + 1.5 * blur)) * 256;
  /* 閃到的時候變白 */
  const white = form === 'star' ? 0.3 : FLIPS.has(form) ? Math.min(0.85, (shine - 0.3) * 0.34) : 0;
  const [r, g, b] = spec.tint.map(
    (v) => (v + (1 - v) * Math.max(0, white)) * gain,
  ) as unknown as Rgb;
  for (let i = 0, q = 0; i < px.length; i += 4, q += 3) {
    const red = TONES[Math.min(2048, (light[q]! * r) | 0)]!;
    const green = TONES[Math.min(2048, (light[q + 1]! * g) | 0)]!;
    const blue = TONES[Math.min(2048, (light[q + 2]! * b) | 0)]!;
    const top = Math.max(red, green, blue);
    if (top < 0.004) continue;
    px[i] = (red / top) * 255;
    px[i + 1] = (green / top) * 255;
    px[i + 2] = (blue / top) * 255;
    px[i + 3] = top * 255;
  }
  ctx.putImageData(data, 0, 0);
  return { image, rx, ry };
}
