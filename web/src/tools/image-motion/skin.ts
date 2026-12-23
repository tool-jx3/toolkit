/**
 * 貼在圖上的效果：在「圖加上四周留白」的畫布上就地加工，之後跟著圖一起移動、轉動、翻面。
 * 每個效果都是循環的：p＝0 與 p＝1 畫出來一樣。
 */
import { makeCanvas } from '@/core/image';
import { hashUnit } from '@/core/timeline';
import { alpha } from '@/core/vector/kit';
import {
  behind,
  blurOf,
  type Ctx,
  copyOf,
  ctxOf,
  inside,
  type Layer,
  type Pool,
  put,
  shapeOf,
} from './canvas';
import { clamp01, frac, type SkinId, wave01 } from './rules';

const TAU = Math.PI * 2;

export interface SkinEnv {
  pool: Pool;
  /** 圖的長邊、四周的留白（像素） */
  u: number;
  pad: number;
  /** 整段的進度（0～1，登場時是負的、退場時超過 1） */
  p: number;
  /** 0～1 */
  strength: number;
  times: number;
  /** 不規則的程度 0～1 */
  random: number;
  color: string;
  seed: number;
}
type Skin = (layer: Layer, e: SkinEnv) => void;

/** 第幾次、在這一次的哪裡；次數繞回來，頭尾才接得起來 */
const turn = (e: SkinEnv): { i: number; f: number } => {
  const q = e.p * e.times;
  const i = Math.floor(q);
  return { i: ((i % e.times) + e.times) % e.times, f: q - i };
};
/** 斜的一道光從左掃到右；at 是中心（−0.3～1.3） */
function band(x: Ctx, w: number, h: number, at: number, wide: number, color: string): void {
  const slant = h * 0.35;
  const cx = at * (w + slant) - slant / 2;
  const [dx, dy] = [Math.cos(0.35), Math.sin(0.35)];
  const r = wide * w;
  const g = x.createLinearGradient(cx - dx * r, h / 2 - dy * r, cx + dx * r, h / 2 + dy * r);
  g.addColorStop(0, alpha(color, 0));
  g.addColorStop(0.42, alpha(color, 0.35));
  g.addColorStop(0.5, color);
  g.addColorStop(0.58, alpha(color, 0.35));
  g.addColorStop(1, alpha(color, 0));
  x.fillStyle = g;
  x.fillRect(0, 0, w, h);
}
/** 一小段時間才發作一次的東西：每次分成幾格，哪幾格發作由亂數決定。回傳 0（沒事）～1 */
function burst(e: SkinEnv, slots: number): { on: number; slot: number } {
  const { i, f } = turn(e);
  const slot = Math.floor(f * slots);
  const wild = hashUnit(e.seed, i * 97 + slot, 3) < 0.35 + e.random * 0.4;
  /* 不規則是 0 時固定在每次的開頭發作 */
  const calm = slot < Math.max(1, slots * 0.35);
  const on = (hashUnit(e.seed, i, 5) < e.random ? wild : calm) ? 1 : 0;
  return { on, slot: i * slots + slot };
}

let grain: Layer | null = null;
/** 一張重複用的雜訊 */
function grainTile(): Layer {
  if (grain) return grain;
  const n = 128;
  const c = makeCanvas(n, n);
  const x = ctxOf(c);
  const img = x.createImageData(n, n);
  for (let i = 0; i < n * n; i++) {
    const v = hashUnit(77, i, 1) * 255;
    img.data.set([v, v, v, 255], i * 4);
  }
  x.putImageData(img, 0, 0);
  grain = c;
  return c;
}

/** 用濾鏡重畫一次；不支援的瀏覽器改成逐像素乘一個矩陣 */
function recolor(layer: Layer, pool: Pool, css: string, matrix: () => number[]): void {
  const src = copyOf(pool, 'recolor', layer);
  const x = ctxOf(layer);
  if ('filter' in x) {
    put(layer, (l) => {
      l.filter = css;
      l.drawImage(src, 0, 0);
      l.filter = 'none';
    });
    return;
  }
  const c = x as CanvasRenderingContext2D;
  const img = c.getImageData(0, 0, layer.width, layer.height);
  const k = matrix();
  const v = img.data;
  for (let i = 0; i < v.length; i += 4) {
    if (!v[i + 3]) continue;
    const [r, g, b] = [v[i]!, v[i + 1]!, v[i + 2]!];
    v[i] = r * k[0]! + g * k[1]! + b * k[2]!;
    v[i + 1] = r * k[3]! + g * k[4]! + b * k[5]!;
    v[i + 2] = r * k[6]! + g * k[7]! + b * k[8]!;
  }
  c.putImageData(img, 0, 0);
}
/** 色相轉 deg 度、飽和度乘 s（和 CSS 濾鏡同樣的係數） */
export function colorMatrix(deg: number, s: number): number[] {
  const a = (deg * Math.PI) / 180;
  const [c, n] = [Math.cos(a) * s, Math.sin(a) * s];
  const [R, G, B] = [0.213, 0.715, 0.072];
  return [
    R + c * (1 - R) - n * R,
    G - c * G - n * G,
    B - c * B + n * (1 - B),
    R - c * R + n * 0.143,
    G + c * (1 - G) + n * 0.14,
    B - c * B - n * 0.283,
    R - c * R - n * (1 - R),
    G - c * G + n * G,
    B + c * (1 - B) + n * B,
  ];
}

export const SKINS: Record<SkinId, Skin> = {
  shine(layer, e) {
    const { f } = turn(e);
    const at = -0.3 + 1.6 * clamp01(f / 0.62);
    if (f > 0.64) return;
    inside(e.pool, 'fx', layer, 'source-over', e.strength, (x, w, h) =>
      band(x, w, h, at, 0.16, e.color),
    );
  },
  metal(layer, e) {
    const { f } = turn(e);
    inside(e.pool, 'fx', layer, 'overlay', e.strength * 1.1, (x, w, h) => {
      const [vx, vy] = [(w + h) * 0.8, (w + h) * 0.4];
      const g = x.createLinearGradient((f - 1) * vx, (f - 1) * vy, (f + 1) * vx, (f + 1) * vy);
      /* 兩輪一樣的明暗，往右移一輪剛好接上 */
      for (let k = 0; k < 2; k++)
        for (const [at, dark, a] of [
          [0, true, 0.75],
          [0.12, false, 0.25],
          [0.2, false, 1],
          [0.27, true, 0.5],
          [0.42, true, 0.8],
          [0.55, false, 0.9],
          [0.6, false, 1],
          [0.68, true, 0.6],
          [1, true, 0.75],
        ] as const)
          g.addColorStop((k + at) / 2, dark ? alpha('#000000', a) : alpha(e.color, a));
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
    });
  },
  glow(layer, e) {
    const v = 0.25 + 0.75 * wave01(e.p * e.times);
    const s = shapeOf(e.pool, 'shape', layer, e.color);
    behind(layer, blurOf(e.pool, 'near', s, e.u * 0.02), v * e.strength);
    behind(layer, blurOf(e.pool, 'far', s, e.u * 0.065), v * e.strength * 1.1);
    inside(e.pool, 'fx', layer, 'screen', v * e.strength * 0.22, (x, w, h) => {
      x.fillStyle = e.color;
      x.fillRect(0, 0, w, h);
    });
  },
  orbit(layer, e) {
    const a = e.p * e.times * TAU - Math.PI / 2;
    const [w, h] = [layer.width, layer.height];
    const cx = w / 2 + (Math.cos(a) * (w - e.pad * 2)) / 2;
    const cy = h / 2 + (Math.sin(a) * (h - e.pad * 2)) / 2;
    const spot = (x: Ctx, r: number) => {
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, '#fff');
      g.addColorStop(0.35, alpha('#ffffff', 0.75));
      g.addColorStop(1, alpha('#ffffff', 0));
      return g;
    };
    const s = shapeOf(e.pool, 'shape', layer, e.color);
    const halo = e.pool.get('halo', w, h);
    const x = ctxOf(halo);
    x.globalAlpha = 1;
    x.drawImage(blurOf(e.pool, 'far', s, e.u * 0.045), 0, 0, w, h);
    x.drawImage(blurOf(e.pool, 'near', s, e.u * 0.014), 0, 0, w, h);
    x.globalCompositeOperation = 'destination-in';
    x.fillStyle = spot(x, e.u * 0.5);
    x.fillRect(0, 0, w, h);
    behind(layer, halo, e.strength * 1.1);
    inside(e.pool, 'fx', layer, 'screen', e.strength * 0.7, (y) => {
      const g = y.createRadialGradient(cx, cy, 0, cx, cy, e.u * 0.4);
      g.addColorStop(0, e.color);
      g.addColorStop(1, alpha(e.color, 0));
      y.fillStyle = g;
      y.fillRect(0, 0, w, h);
    });
  },
  shadow(layer, e) {
    const q = e.p * e.times * TAU;
    const s = shapeOf(e.pool, 'shape', layer, e.color);
    behind(
      layer,
      blurOf(e.pool, 'far', s, e.u * 0.018),
      e.strength,
      e.u * 0.055 * Math.sin(q),
      e.u * (0.05 + 0.02 * Math.cos(q)),
    );
  },
  bloom(layer, e) {
    const v = (0.3 + 0.7 * wave01(e.p * e.times)) * e.strength;
    const soft = blurOf(e.pool, 'far', layer, e.u * 0.03);
    const l = ctxOf(layer);
    l.save();
    l.globalCompositeOperation = 'lighter';
    l.globalAlpha = Math.min(1, v * 0.85);
    l.drawImage(soft, 0, 0, layer.width, layer.height);
    l.restore();
  },
  caustic(layer, e) {
    const n = 72;
    const tile = e.pool.get('tile', n, n);
    const x = ctxOf(tile);
    const img = x.createImageData(n, n);
    const q = e.p * e.times * TAU;
    const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(e.color.slice(i, i + 2), 16));
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const X = (i / n) * 9;
        const Y = (j / n) * 9;
        const wx = X + 0.9 * Math.sin(Y * 1.1 + q) + 0.4 * Math.cos(X * 1.7 - q);
        const wy = Y + 0.9 * Math.cos(X * 0.9 - q) + 0.4 * Math.sin(Y * 1.9 + q);
        /* 兩組波交錯的地方亮成一條一條的 */
        const v = 1 - Math.abs(Math.sin(wx) * 0.55 + Math.sin(wy + wx * 0.4) * 0.45);
        img.data.set([r!, g!, b!, 255 * clamp01((v - 0.62) / 0.38) ** 1.6], (j * n + i) * 4);
      }
    x.putImageData(img, 0, 0);
    inside(e.pool, 'fx', layer, 'multiply', e.strength * 0.3, (c, w, h) => {
      c.fillStyle = '#5aa4d8';
      c.fillRect(0, 0, w, h);
    });
    inside(e.pool, 'fx', layer, 'screen', e.strength * 1.3, (c, w, h) => {
      c.imageSmoothingQuality = 'high';
      c.drawImage(tile, 0, 0, w, h);
    });
  },
  flicker(layer, e) {
    const calm = wave01(e.p * e.times);
    const n = 8;
    const { i, f } = turn(e);
    const wild = hashUnit(e.seed, i * n + Math.floor(f * n), 9);
    const v = calm * (1 - e.random) + wild * e.random;
    const src = copyOf(e.pool, 'recolor', layer);
    put(layer, (x) => {
      x.globalAlpha = 1 - e.strength * v;
      x.drawImage(src, 0, 0);
    });
  },
  outline(layer, e) {
    const r = Math.max(1, e.u * (0.006 + 0.034 * e.strength));
    const s = shapeOf(e.pool, 'shape', layer, e.color);
    const ring = e.pool.get('halo', layer.width, layer.height);
    const x = ctxOf(ring);
    for (let i = 0; i < 24; i++)
      x.drawImage(s, Math.cos((i / 24) * TAU) * r, Math.sin((i / 24) * TAU) * r);
    behind(layer, ring, 1 - e.random * wave01(e.p * e.times));
  },
  hue(layer, e) {
    const deg = Math.round(360 * frac(e.p * e.times) * 10) / 10;
    /* 強度不到 100% 時只在原本的顏色附近來回 */
    const d = e.strength >= 0.995 ? deg : 180 * e.strength * Math.sin((deg / 180) * Math.PI);
    recolor(layer, e.pool, `hue-rotate(${d.toFixed(1)}deg)`, () => colorMatrix(d, 1));
  },
  gray(layer, e) {
    const s = 1 - e.strength * wave01(e.p * e.times);
    recolor(layer, e.pool, `saturate(${s.toFixed(3)})`, () => colorMatrix(0, s));
  },
  focus(layer, e) {
    const s = e.u * 0.06 * e.strength * wave01(e.p * e.times);
    if (s < 0.4) return;
    const soft = blurOf(e.pool, 'far', layer, s);
    put(layer, (x) => {
      x.imageSmoothingQuality = 'high';
      x.drawImage(soft, 0, 0, layer.width, layer.height);
    });
  },
  chroma(layer, e) {
    const d = e.u * 0.07 * e.strength * Math.sin(e.p * e.times * TAU);
    if (Math.abs(d) < 0.4) return;
    split(layer, e, d);
  },
  flash(layer, e) {
    /* 只在主要的那段閃；退場時不要再閃一次 */
    if (e.p < 0 || e.p >= 1) return;
    const { f } = turn(e);
    const v = f > 0.96 ? 0 : Math.exp(-f * 6);
    inside(e.pool, 'fx', layer, 'source-over', v * e.strength, (x, w, h) => {
      x.fillStyle = e.color;
      x.fillRect(0, 0, w, h);
    });
  },
  pixel(layer, e) {
    const v = wave01(e.p * e.times) * e.strength;
    blocks(layer, e.pool, e.u * 0.12 * v);
  },
  glitch(layer, e) {
    const { on, slot } = burst(e, 8);
    if (!on) return;
    slices(layer, e, slot, 0.16 * e.strength);
    split(layer, e, e.u * 0.03 * e.strength * (hashUnit(e.seed, slot, 21) < 0.5 ? -1 : 1));
  },
  scan(layer, e) {
    const step = Math.max(3, e.u / 90);
    const { f } = turn(e);
    inside(e.pool, 'fx', layer, 'source-over', e.strength * 0.8, (x, w, h) => {
      x.fillStyle = 'rgba(0,0,0,.55)';
      /* 線往下走的距離是線距的整數倍 */
      for (let y = frac(f * 6) * step - step; y < h; y += step) x.fillRect(0, y, w, step * 0.42);
    });
    inside(e.pool, 'fx', layer, 'screen', e.strength, (x, w, h) => {
      const y = -h * 0.2 + f * h * 1.4;
      const g = x.createLinearGradient(0, y - h * 0.16, 0, y);
      g.addColorStop(0, alpha(e.color, 0));
      g.addColorStop(0.9, alpha(e.color, 0.55));
      g.addColorStop(1, e.color);
      x.fillStyle = g;
      x.fillRect(0, y - h * 0.16, w, h * 0.16);
    });
  },
  dropout(layer, e) {
    const { on, slot } = burst(e, 10);
    if (!on) return;
    const x = ctxOf(layer);
    const n = 2 + Math.round(4 * e.strength);
    for (let i = 0; i < n; i++) {
      const y = hashUnit(e.seed, slot * 31 + i, 41) * layer.height;
      const h = layer.height * (0.02 + 0.13 * hashUnit(e.seed, slot * 31 + i, 42) * e.strength);
      x.clearRect(0, y, layer.width, h);
    }
    slices(layer, e, slot + 500, 0.05 * e.strength);
  },
  holo(layer, e) {
    const { f, i } = turn(e);
    inside(e.pool, 'fx', layer, 'color', e.strength, (x, w, h) => {
      x.fillStyle = e.color;
      x.fillRect(0, 0, w, h);
    });
    inside(e.pool, 'fx', layer, 'screen', e.strength * 0.35, (x, w, h) => {
      x.fillStyle = e.color;
      x.fillRect(0, 0, w, h);
    });
    const step = Math.max(3, e.u / 70);
    const l = ctxOf(layer);
    l.save();
    l.globalCompositeOperation = 'destination-out';
    l.fillStyle = `rgba(0,0,0,${0.6 * e.strength})`;
    for (let y = frac(f * 4) * step - step; y < layer.height; y += step)
      l.fillRect(0, y, layer.width, step * 0.45);
    l.fillStyle = `rgba(0,0,0,${0.22 * e.strength * (0.5 + hashUnit(e.seed, i * 12 + Math.floor(f * 12), 6))})`;
    l.fillRect(0, 0, layer.width, layer.height);
    l.restore();
    const s = shapeOf(e.pool, 'shape', layer, e.color);
    behind(layer, blurOf(e.pool, 'far', s, e.u * 0.03), e.strength * 0.6);
  },
  noise(layer, e) {
    const tile = grainTile();
    const slot = Math.floor(frac(e.p) * 24 + 1e-6);
    const k = Math.max(1, e.u / 260);
    inside(e.pool, 'fx', layer, 'overlay', e.strength * 1.2, (x, w, h) => {
      x.imageSmoothingEnabled = false;
      const s = tile.width * k;
      const ox = -hashUnit(e.seed, slot, 51) * s;
      const oy = -hashUnit(e.seed, slot, 52) * s;
      for (let y = oy; y < h; y += s) for (let X = ox; X < w; X += s) x.drawImage(tile, X, y, s, s);
    });
  },
};

/** 紅、青兩張往兩邊錯開，墊在後面 */
export function split(layer: Layer, e: Pick<SkinEnv, 'pool'>, d: number): void {
  const [w, h] = [layer.width, layer.height];
  const src = copyOf(e.pool, 'split', layer);
  const tinted = (name: string, color: string) => {
    const c = copyOf(e.pool, name, layer);
    const x = ctxOf(c);
    x.globalCompositeOperation = 'source-atop';
    x.globalAlpha = 0.85;
    x.fillStyle = color;
    x.fillRect(0, 0, w, h);
    return c;
  };
  const red = tinted('red', '#ff2b55');
  const cyan = tinted('cyan', '#19e6ff');
  const l = ctxOf(layer);
  l.save();
  l.globalCompositeOperation = 'destination-over';
  l.drawImage(red, d, 0);
  l.drawImage(cyan, -d, 0);
  /* 圖裡面把紅和青綠拆開各往一邊，再加起來 */
  const channel = (name: string, color: string) => {
    const c = copyOf(e.pool, name, src);
    const x = ctxOf(c);
    x.globalCompositeOperation = 'multiply';
    x.fillStyle = color;
    x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = 'destination-in';
    x.drawImage(src, 0, 0);
    return c;
  };
  const both = e.pool.get('both', w, h);
  const b = ctxOf(both);
  b.globalCompositeOperation = 'lighter';
  b.drawImage(channel('red', '#ff0000'), d * 0.5, 0);
  b.drawImage(channel('cyan', '#00ffff'), -d * 0.5, 0);
  l.globalCompositeOperation = 'source-atop';
  l.globalAlpha = 0.85;
  l.drawImage(both, 0, 0);
  l.restore();
}
/** 切成幾條、各自往左右錯開 */
export function slices(
  layer: Layer,
  e: Pick<SkinEnv, 'pool' | 'seed'>,
  slot: number,
  far: number,
): void {
  const src = copyOf(e.pool, 'slices', layer);
  const [w, h] = [layer.width, layer.height];
  put(layer, (x) => {
    let y = 0;
    for (let i = 0; y < h; i++) {
      const r = hashUnit(e.seed, slot * 53 + i, 31);
      const tall = Math.max(2, Math.round(h * (0.03 + 0.13 * r)));
      const go = hashUnit(e.seed, slot * 53 + i, 32);
      const dx = go < 0.5 ? 0 : (hashUnit(e.seed, slot * 53 + i, 33) * 2 - 1) * far * w;
      x.drawImage(src, 0, y, w, tall, dx, y, w, tall);
      y += tall;
    }
  });
}
/** 變成一格一格的；size 是格子的邊長 */
export function blocks(layer: Layer, pool: Pool, size: number): void {
  if (size < 1.5) return;
  const [w, h] = [layer.width, layer.height];
  const nx = Math.max(2, Math.round(w / size));
  const ny = Math.max(2, Math.round(h / size));
  const small = pool.get('small', nx, ny);
  const s = ctxOf(small);
  s.imageSmoothingQuality = 'high';
  s.drawImage(layer, 0, 0, nx, ny);
  put(layer, (x) => {
    x.imageSmoothingEnabled = false;
    x.drawImage(small, 0, 0, w, h);
  });
}
