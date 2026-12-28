/** 貼在圖上的效果，第二批（2026-12-27）：光、顏色、錄影帶與壞掉的檔案、扭曲、線稿、侵蝕、火焰與氣場 */
import { distanceField, makeCanvas } from '@/core/image';
import { hashUnit } from '@/core/timeline';
import { alpha } from '@/core/vector/kit';
import { behind, blurOf, copyOf, ctxOf, inside, keep, type Layer, put, shapeOf } from './canvas';
import { clamp01, frac, lerp, type SkinId, wave01 } from './rules';
import { burst, colorMatrix, recolor, type Skin, type SkinEnv, split, turn } from './tricks';
import { loopCloud, warpPixels } from './warp';

const TAU = Math.PI * 2;
export const rgb = (hex: string): [number, number, number] =>
  [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
/** 一直都在的效果：不規則調高時才忽明忽暗 */
const held = (e: SkinEnv): number => e.strength * (1 - e.random * wave01(e.p * e.times));

/* 要逐點算的效果先在小張上算，再放大貼回去 */
const SMALL = 200;
const smalls = new Map<string, Layer>();
function small(name: string, w: number, h: number): Layer {
  let c = smalls.get(name);
  if (!c) {
    c = makeCanvas(w, h);
    smalls.set(name, c);
  }
  c.width = w;
  c.height = h;
  return c;
}
/** 縮小的透明度（0～1）與小張的大小、一點是幾個像素 */
export function outlineOf(layer: Layer): { a: Float32Array; w: number; h: number; cell: number } {
  const cell = Math.max(1, Math.max(layer.width, layer.height) / SMALL);
  const w = Math.max(2, Math.round(layer.width / cell));
  const h = Math.max(2, Math.round(layer.height / cell));
  const x = ctxOf(small('shape', w, h));
  x.imageSmoothingQuality = 'high';
  x.drawImage(layer, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data;
  const a = new Float32Array(w * h);
  for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3]! / 255;
  return { a, w, h, cell };
}
/** 逐點算顏色，做成一小張 */
export function field(
  name: string,
  w: number,
  h: number,
  paint: (x: number, y: number, i: number, out: Uint8ClampedArray, at: number) => void,
): Layer {
  const c = small(name, w, h);
  const x = ctxOf(c);
  const img = x.createImageData(w, h);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) paint(i, j, j * w + i, img.data, (j * w + i) * 4);
  x.putImageData(img, 0, 0);
  return c;
}

/** 火舌：每一點往下找圖在多遠的地方，越高越弱，被往上捲的直條雜訊咬成一根一根的 */
function flames(layer: Layer, e: SkinEnv): Layer {
  const { a, w, h, cell } = outlineOf(layer);
  const u = e.u / cell;
  const reach = u * (0.16 + 0.24 * e.strength);
  const cloud = loopCloud(e.seed);
  const q = e.p * e.times;
  const steps = 24;
  const [r, g, b] = rgb(e.color);
  return field('flame', w, h, (x, y, i, out, at) => {
    const X0 = x / u;
    const Y0 = y / u;
    const n =
      cloud(X0 * 2.1, Y0 * 0.62 + q) * 0.65 + cloud(X0 * 3.7 + 0.3, Y0 * 1.3 + q * 2) * 0.35;
    const bite = clamp01((n - 0.32) / 0.36);
    let heat: number;
    if (a[i]! > 0.5) {
      /* 圖的上面只有零星的火苗 */
      heat = (0.42 - bite) * 1.7;
    } else {
      const bend = (cloud(X0 * 0.8 + 0.5, Y0 * 0.7 + q) - 0.5) * u * 0.2;
      let up = 1;
      for (let k = 0; k <= steps; k++) {
        const X = Math.round(x + (bend * k) / steps);
        const Y = Math.round(y + (k / steps) * reach);
        if (X < 0 || X >= w || Y >= h || a[Y * w + X]! < 0.5) continue;
        up = k / steps;
        break;
      }
      if (up >= 1) return;
      heat = 1.12 - up - bite * 0.95;
    }
    const v = clamp01(heat * 2.2);
    if (v <= 0) return;
    /* 外面是選的顏色，越熱越黃、越亮 */
    const lit = clamp01(heat * 1.5 - 0.1);
    out[at] = lerp(r * 0.92, 255, lit);
    out[at + 1] = lerp(g * 0.8, 236, lit);
    out[at + 2] = lerp(b * 0.7, 140, lit ** 2);
    out[at + 3] = 255 * v;
  });
}

export function tape(layer: Layer, e: SkinEnv, amount: number): void {
  /* 錄影帶：每一條左右抖一點、一段雜訊從下往上捲、顏色暈開、掃描線 */
  const [w, h] = [layer.width, layer.height];
  const n = 24;
  const slot = Math.floor(frac(e.p) * n + 1e-6);
  const { f } = turn(e);
  const src = copyOf(e.pool, 'slices', layer);
  const row = Math.max(1, Math.round(e.u / 160));
  const roll = 1.15 - 1.3 * f;
  put(layer, (x) => {
    for (let y = 0; y < h; y += row) {
      const v = y / h;
      const near = Math.exp(-(((v - roll) / 0.05) ** 2));
      const jit = (hashUnit(e.seed, slot * 613 + Math.floor(y / row), 11) - 0.5) * 0.012;
      const dx = (jit + near * 0.09 * (hashUnit(e.seed, slot, y) - 0.2)) * amount * 1.6 * e.u;
      x.drawImage(src, 0, y, w, row, dx, y, w, row);
    }
  });
  recolor(layer, e.pool, `saturate(${(1 - 0.35 * amount).toFixed(2)}) contrast(1.06)`, () =>
    colorMatrix(0, 1 - 0.35 * amount),
  );
  split(layer, e, e.u * 0.016 * amount);
  inside(e.pool, 'fx', layer, 'source-over', 0.5 * amount, (x) => {
    x.fillStyle = 'rgba(0,0,0,.5)';
    const step = Math.max(3, e.u / 100);
    for (let y = 0; y < h; y += step) x.fillRect(0, y, w, step * 0.4);
  });
  inside(e.pool, 'fx', layer, 'screen', amount, (x) => {
    /* 捲過去的那一段：短短的白線 */
    for (let i = 0; i < 46; i++) {
      const r = (c: number) => hashUnit(e.seed, slot * 101 + i, 20 + c);
      const y = (roll + (r(0) - 0.5) * 0.13) * h;
      x.fillStyle = `rgba(255,255,255,${0.25 + 0.6 * r(1)})`;
      x.fillRect(r(2) * w, y, e.u * (0.02 + 0.12 * r(3)), Math.max(1, e.u * 0.004));
    }
  });
}

/** 切成方塊，一部分移到別的地方、換顏色或不見；far 是移多遠（長邊＝1），share 是動到幾成 */
export function scramble(
  layer: Layer,
  e: Pick<SkinEnv, 'pool' | 'u' | 'seed'>,
  slot: number,
  share: number,
  far: number,
): void {
  const src = copyOf(e.pool, 'slices', layer);
  const s = Math.max(3, Math.round(e.u / 16));
  const [w, h] = [layer.width, layer.height];
  const l = ctxOf(layer);
  l.save();
  for (let y = 0, j = 0; y < h; y += s, j++)
    for (let x = 0, i = 0; x < w; x += s * 2, i++) {
      const r = (c: number) => hashUnit(e.seed + slot * 131, i * 97 + j, 30 + c);
      if (r(0) >= share) continue;
      const wide = s * (r(1) < 0.3 ? 4 : 2);
      l.clearRect(x, y, wide, s);
      if (r(2) < 0.18) continue;
      const dx = (r(3) - 0.5) * 2 * far * e.u;
      const dy = (r(4) - 0.5) * 0.35 * far * e.u;
      l.drawImage(src, x - dx, y - dy, wide, s, x, y, wide, s);
    }
  l.restore();
}

export const MORE_SKINS = {
  inner(layer, e) {
    const v = e.strength * (0.4 + 0.6 * wave01(e.p * e.times));
    const hole = e.pool.get('hole', layer.width, layer.height);
    const x = ctxOf(hole);
    x.fillStyle = e.color;
    x.fillRect(0, 0, hole.width, hole.height);
    x.globalCompositeOperation = 'destination-out';
    x.drawImage(layer, 0, 0);
    const far = blurOf(e.pool, 'far', hole, e.u * 0.05);
    const near = blurOf(e.pool, 'near', hole, e.u * 0.014);
    inside(e.pool, 'fx', layer, 'source-over', v, (c, w, h) => {
      c.imageSmoothingQuality = 'high';
      c.drawImage(far, 0, 0, w, h);
      c.drawImage(near, 0, 0, w, h);
    });
  },
  echo(layer, e) {
    const s = shapeOf(e.pool, 'shape', layer, e.color);
    const [w, h] = [layer.width, layer.height];
    const rings = e.pool.get('halo', w, h);
    const one = e.pool.get('both', w, h);
    const out = ctxOf(rings);
    for (let i = 0; i < 3; i++) {
      const life = frac(e.p * e.times + i / 3);
      const x = ctxOf(one);
      const at = (k: number) => x.drawImage(s, (w / 2) * (1 - k), (h / 2) * (1 - k), w * k, h * k);
      x.globalCompositeOperation = 'copy';
      at(1 + life * 0.42);
      x.globalCompositeOperation = 'destination-out';
      at(1 + life * 0.42 - 0.035 * (1 - life * 0.5));
      out.globalAlpha = Math.min(1, life * 6) * (1 - life) ** 1.2;
      out.drawImage(one, 0, 0);
    }
    behind(layer, rings, e.strength * 1.3);
  },
  tint(layer, e) {
    const v = held(e);
    for (const [mode, k] of [
      ['color', 0.9],
      ['multiply', 0.85],
    ] as const)
      inside(e.pool, 'fx', layer, mode, v * k, (x, w, h) => {
        x.fillStyle = e.color;
        x.fillRect(0, 0, w, h);
      });
  },
  rainbow(layer, e) {
    const { f } = turn(e);
    const paint = (light: number) => (x: ReturnType<typeof ctxOf>, w: number, h: number) => {
      /* 往右上移一輪剛好接上；多畫幾輪，整張都蓋得到 */
      const [vx, vy] = [e.u * 0.9, -e.u * 0.7];
      const g = x.createLinearGradient(
        (f - 1) * vx,
        h + (f - 1) * vy,
        (f + 3) * vx,
        h + (f + 3) * vy,
      );
      for (let i = 0; i <= 48; i++) g.addColorStop(i / 48, `hsl(${(i / 12) * 360} 100% ${light}%)`);
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
    };
    inside(e.pool, 'fx', layer, 'color', e.strength, paint(60));
    inside(e.pool, 'fx', layer, 'multiply', e.strength * 0.8, paint(64));
    inside(e.pool, 'fx', layer, 'screen', e.strength * 0.35, paint(45));
  },
  vivid(layer, e) {
    const v = held(e);
    const [s, c, b] = [1 + v, 1 + v * 0.24, 1 + v * 0.03];
    recolor(
      layer,
      e.pool,
      `saturate(${s.toFixed(3)}) contrast(${c.toFixed(3)}) brightness(${b.toFixed(3)})`,
      () => colorMatrix(0, s),
    );
  },
  vhs: (layer, e) => tape(layer, e, e.strength),
  corrupt(layer, e) {
    const { on, slot } = burst(e, 9);
    if (!on) return;
    scramble(layer, e, slot, 0.12 + 0.5 * e.strength, 0.3 * e.strength);
    split(layer, e, e.u * 0.02 * e.strength * (slot % 2 ? 1 : -1));
  },
  wave(layer, e) {
    const [cx, cy] = [layer.width / 2, layer.height / 2];
    const amp = e.u * 0.035 * e.strength;
    const long = e.u * 0.24;
    const q = e.p * e.times;
    warpPixels(
      layer,
      (x, y, to) => {
        const [dx, dy] = [x - cx, y - cy];
        const r = Math.hypot(dx, dy) || 1;
        const v = (Math.sin((r / long - q) * TAU) * amp * Math.min(1, r / long)) / r;
        to[0] = x + dx * v;
        to[1] = y + dy * v;
      },
      amp,
    );
    /* 波峰上淡淡的光 */
    inside(e.pool, 'fx', layer, 'screen', e.strength * 0.35, (c, w, h) => {
      const far = Math.hypot(w, h) / 2;
      const g = c.createRadialGradient(cx, cy, 0, cx, cy, far);
      const n = Math.min(60, Math.ceil((far / long) * 8));
      for (let i = 0; i <= n; i++) {
        const r = (i / n) * (far / long);
        g.addColorStop(
          i / n,
          `rgba(255,255,255,${(clamp01(Math.cos((r - q) * TAU)) ** 4).toFixed(3)})`,
        );
      }
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    });
  },
  heat(layer, e) {
    const cloud = loopCloud(e.seed + 7);
    const q = e.p * e.times;
    const amp = e.u * 0.075 * e.strength;
    warpPixels(
      layer,
      (x, y, to) => {
        const v = cloud((x / e.u) * 0.5, (y / e.u) * 1.6 + q) - 0.5;
        const n = cloud((x / e.u) * 0.7 + 0.4, (y / e.u) * 1.3 + q + 0.3) - 0.5;
        to[0] = x + v * amp * 1.6;
        to[1] = y + n * amp * 0.6;
      },
      amp,
    );
  },
  edges(layer, e) {
    const v = held(e);
    if (v <= 0) return;
    const { width: w, height: h } = layer;
    const c = ctxOf(layer);
    const src = c.getImageData(0, 0, w, h).data;
    /* 透明的地方當成很暗，外框才描得出來 */
    const lum = new Float32Array(w * h);
    for (let i = 0; i < lum.length; i++) {
      const p = i * 4;
      const a = src[p + 3]! / 255;
      lum[i] = (0.25 + (src[p]! * 0.3 + src[p + 1]! * 0.59 + src[p + 2]! * 0.11) / 340) * a;
    }
    const line = e.pool.get('halo', w, h);
    const x = ctxOf(line);
    const img = x.createImageData(w, h);
    const [r, g, b] = rgb(e.color);
    const s = Math.max(1, Math.round(e.u / 260));
    for (let j = s; j < h - s; j++)
      for (let i = s; i < w - s; i++) {
        const at = j * w + i;
        const [T, B] = [at - s * w, at + s * w];
        const gx =
          lum[T + s]! +
          2 * lum[at + s]! +
          lum[B + s]! -
          lum[T - s]! -
          2 * lum[at - s]! -
          lum[B - s]!;
        const gy =
          lum[B - s]! + 2 * lum[B]! + lum[B + s]! - lum[T - s]! - 2 * lum[T]! - lum[T + s]!;
        const k = clamp01((Math.hypot(gx, gy) - 0.16) * 2.4);
        if (k <= 0) continue;
        const p = at * 4;
        img.data[p] = r;
        img.data[p + 1] = g;
        img.data[p + 2] = b;
        img.data[p + 3] = 255 * k;
      }
    x.putImageData(img, 0, 0);
    const old = copyOf(e.pool, 'recolor', layer);
    const soft = blurOf(e.pool, 'near', line, e.u * 0.008);
    put(layer, (l) => {
      l.globalAlpha = 1 - v;
      l.drawImage(old, 0, 0);
      l.globalAlpha = v;
      l.drawImage(line, 0, 0);
      l.globalAlpha = v * 0.6;
      l.drawImage(soft, 0, 0, w, h);
    });
  },
  erode(layer, e) {
    const v = e.strength * wave01(e.p * e.times);
    if (v <= 0.01) return;
    const { a, w, h, cell } = outlineOf(layer);
    const empty = new Uint8Array(a.length);
    for (let i = 0; i < a.length; i++) empty[i] = a[i]! < 0.35 ? 1 : 0;
    const deep = distanceField(empty, w, h);
    const u = e.u / cell;
    const cloud = loopCloud(e.seed + 3);
    const far = v * u * 0.14;
    const [r, g, b] = rgb(e.color);
    /* 離邊緣越近越早被咬掉；at 是還剩多深 */
    const left = (x: number, y: number, i: number) =>
      deep[i]! - far * (0.1 + 1.6 * clamp01(cloud((x / u) * 1.6, (y / u) * 1.6) * 2.2 - 0.6));
    const mask = field('erode', w, h, (x, y, i, out, at) => {
      out[at + 3] = 255 * clamp01(left(x, y, i) + 0.5);
    });
    keep(layer, mask);
    const edge = field('flame', w, h, (x, y, i, out, at) => {
      const d = left(x, y, i);
      if (d < -1 || d > u * 0.035) return;
      const k = clamp01(1 - d / (u * 0.035));
      out[at] = lerp(r, 255, k ** 3 * 0.7);
      out[at + 1] = lerp(g, 255, k ** 3 * 0.7);
      out[at + 2] = lerp(b, 255, k ** 3 * 0.5);
      out[at + 3] = 255 * k * clamp01(v * 8);
    });
    inside(e.pool, 'fx', layer, 'source-over', 1, (c, W, H) => {
      c.imageSmoothingQuality = 'high';
      c.drawImage(edge, 0, 0, W, H);
    });
  },
  flame(layer, e) {
    const fire = flames(layer, e);
    const s = shapeOf(e.pool, 'shape', layer, e.color);
    inside(e.pool, 'fx', layer, 'source-over', 0.4 + 0.4 * e.strength, (c, w, h) => {
      c.imageSmoothingQuality = 'high';
      c.drawImage(fire, 0, 0, w, h);
      /* 臉通常在上面：火苗集中在下半部 */
      c.globalCompositeOperation = 'destination-in';
      const g = c.createLinearGradient(0, h * 0.45, 0, h * 0.85);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, '#000');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    });
    behind(layer, fire, 0.7 + 0.3 * e.strength);
    behind(layer, blurOf(e.pool, 'far', s, e.u * 0.05), 0.55 * e.strength);
  },
  aura(layer, e) {
    const { a, w, h, cell } = outlineOf(layer);
    const inShape = new Uint8Array(a.length);
    for (let i = 0; i < a.length; i++) inShape[i] = a[i]! > 0.4 ? 1 : 0;
    const off = distanceField(inShape, w, h);
    const u = e.u / cell;
    const cloud = loopCloud(e.seed + 11);
    const q = e.p * e.times;
    const far = u * (0.07 + 0.15 * e.strength);
    const [r, g, b] = rgb(e.color);
    const mist = field('flame', w, h, (x, y, i, out, at) => {
      const d = off[i]! / far;
      if (d >= 1.6) return;
      const n = cloud((x / u) * 1.1, (y / u) * 0.8 + q);
      const m = cloud((x / u) * 0.6 + 0.3, (y / u) * 0.5 + q);
      /* 一圈往上飄、寬窄不一的光；最外面有一道比較亮的邊 */
      const reach = 0.35 + 1.3 * clamp01((n * 0.6 + m * 0.4) * 2.4 - 0.7);
      const v = clamp01(1 - d / reach);
      if (v <= 0) return;
      const rim = Math.exp(-(((v - 0.22) / 0.14) ** 2));
      const lit = clamp01(rim * 0.55 + v * 0.35);
      out[at] = lerp(r, 255, lit);
      out[at + 1] = lerp(g, 255, lit);
      out[at + 2] = lerp(b, 255, lit);
      out[at + 3] = 255 * clamp01(v ** 0.8 * 0.75 + rim * 0.35);
    });
    const v = 0.55 + 0.45 * e.strength;
    const s = shapeOf(e.pool, 'shape', layer, alpha(e.color, 1));
    behind(layer, mist, v);
    behind(layer, blurOf(e.pool, 'far', s, e.u * 0.05), v * 0.7);
  },
} satisfies Partial<Record<SkinId, Skin>>;
