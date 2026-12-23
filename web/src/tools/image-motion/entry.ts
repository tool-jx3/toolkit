/**
 * 登場與退場裡要改像素的那些（擦除、閃白、溶解、碎片…）：k＝0 完全看不到，k＝1 和原圖一樣。退場就是 k 從 1 走到 0。
 * 位移、縮放、旋轉這類在 rules.ts 的 entryPose。
 */
import { makeCanvas } from '@/core/image';
import { fbm2, hashUnit } from '@/core/timeline';

import {
  blurOf,
  type Ctx,
  copyOf,
  ctxOf,
  inside,
  keep,
  type Layer,
  type Pool,
  put,
} from './canvas';
import { clamp01, type EntryId, lerp } from './rules';
import { blocks, slices, split } from './skin';

const TAU = Math.PI * 2;
export interface EntryEnv {
  pool: Pool;
  u: number;
  pad: number;
  seed: number;
  /** 沒套曲線的進度 */
  raw: number;
}

/* ---------- 雜訊的先後順序 ---------- */

const N = 160;
export type Field = 'cloud' | 'sand' | 'ink';
const fields = new Map<string, Float32Array>();
/** 每一格輪到第幾個（0～1，平均分布）：k 走到一半剛好一半的面積 */
export function orderOf(kind: Field, seed: number, ratio = 1, n = N): Float32Array {
  /* 圖不是正方形時，花紋照比例取樣，才不會被拉扁 */
  const shape = Math.round(Math.log2(Math.min(8, Math.max(1 / 8, ratio))) * 4) / 4;
  const [ax, ay] = [2 ** Math.max(0, shape), 2 ** Math.max(0, -shape)];
  const key = `${kind}:${seed}:${shape}:${n}`;
  const hit = fields.get(key);
  if (hit) return hit;
  const v = new Float32Array(n * n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const [a, b] = [x / n, y / n];
      const cloud = fbm2(seed, a * 6 * ax, b * 6 * ay, { octaves: 4 });
      v[y * n + x] =
        kind === 'cloud'
          ? cloud
          : kind === 'sand'
            ? a * 1.2 + (1 - b) * 0.35 + cloud * 0.5 + hashUnit(seed, x, y) * 0.35
            : Math.hypot((a - 0.5) * ax, (b - 0.5) * ay) * 1.3 + cloud * 0.75;
    }
  const rank = Array.from(v.keys()).sort((i, j) => v[i]! - v[j]!);
  const out = new Float32Array(n * n);
  for (const [i, at] of rank.entries()) out[at] = (i + 0.5) / rank.length;
  if (fields.size > 12) fields.clear();
  fields.set(key, out);
  return out;
}
let small: { mask: Layer; edge: Layer } | null = null;
/** 走到 k 時露出來的範圍；edge 是正在變化的那一圈 */
function reveal(kind: Field, layer: Layer, seed: number, k: number, soft: number, wide: number) {
  small ??= { mask: makeCanvas(N, N), edge: makeCanvas(N, N) };
  const order = orderOf(kind, seed, layer.width / layer.height);
  const m = ctxOf(small.mask);
  const g = ctxOf(small.edge);
  const a = m.createImageData(N, N);
  const b = g.createImageData(N, N);
  /* 兩頭各多走一點，k＝0 全空、k＝1 全滿 */
  const at = lerp(-soft, 1 + wide, k);
  for (let i = 0; i < order.length; i++) {
    const v = clamp01((at - order[i]!) / soft + 1);
    a.data[i * 4 + 3] = 255 * v;
    b.data[i * 4 + 3] = 255 * v * clamp01(1 - (at - order[i]!) / wide);
  }
  m.putImageData(a, 0, 0);
  g.putImageData(b, 0, 0);
  return small;
}
/** 把正在變化的那一圈塗上顏色 */
function tintEdge(layer: Layer, pool: Pool, edge: Layer, color: string, a: number): void {
  inside(pool, 'fx', layer, 'source-over', a, (x, w, h) => {
    x.imageSmoothingQuality = 'high';
    x.drawImage(edge, 0, 0, w, h);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = color;
    x.fillRect(0, 0, w, h);
  });
}

/* ---------- 遮罩 ---------- */

/** 用 paint 畫出來的形狀當遮罩 */
function masked(layer: Layer, pool: Pool, paint: (x: Ctx, w: number, h: number) => void): void {
  const c = pool.get('mask', layer.width, layer.height);
  const x = ctxOf(c);
  x.fillStyle = '#000';
  paint(x, c.width, c.height);
  keep(layer, c);
}
/** 沿一個方向擦出來，邊緣柔一點。角度：0＝往右 */
function wipe(layer: Layer, e: EntryEnv, k: number, deg: number): void {
  const a = (deg * Math.PI) / 180;
  const [dx, dy] = [Math.cos(a), Math.sin(a)];
  const [w, h] = [layer.width - e.pad * 1.6, layer.height - e.pad * 1.6];
  const half = (Math.abs(dx) * w + Math.abs(dy) * h) / 2;
  const soft = e.u * 0.07;
  const at = lerp(-half - soft, half + soft, k);
  masked(layer, e.pool, (x, W, H) => {
    const [cx, cy] = [W / 2, H / 2];
    const g = x.createLinearGradient(
      cx + dx * (at - soft),
      cy + dy * (at - soft),
      cx + dx * (at + soft),
      cy + dy * (at + soft),
    );
    g.addColorStop(0, '#000');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
  });
}

type Op = (layer: Layer, k: number, e: EntryEnv) => void;
const OPS: Partial<Record<EntryId, Op>> = {
  blur(layer, k, e) {
    const soft = blurOf(e.pool, 'far', layer, e.u * 0.09 * (1 - k));
    put(layer, (x) => {
      x.imageSmoothingQuality = 'high';
      x.drawImage(soft, 0, 0, layer.width, layer.height);
    });
  },
  wipeR: (l, k, e) => wipe(l, e, k, 0),
  wipeL: (l, k, e) => wipe(l, e, k, 180),
  wipeD: (l, k, e) => wipe(l, e, k, 90),
  wipeU: (l, k, e) => wipe(l, e, k, 270),
  slant: (l, k, e) => wipe(l, e, k, 35),
  open: (l, k, e) => masked(l, e.pool, (x, w, h) => x.fillRect((w / 2) * (1 - k), 0, w * k, h)),
  iris: (l, k, e) =>
    masked(l, e.pool, (x, w, h) => {
      x.beginPath();
      x.arc(w / 2, h / 2, (Math.hypot(w, h) / 2) * k, 0, TAU);
      x.fill();
    }),
  clock: (l, k, e) =>
    masked(l, e.pool, (x, w, h) => {
      x.beginPath();
      x.moveTo(w / 2, h / 2);
      x.arc(w / 2, h / 2, Math.hypot(w, h), -TAU / 4, -TAU / 4 + TAU * k);
      x.closePath();
      x.fill();
    }),
  blinds: (l, k, e) =>
    masked(l, e.pool, (x, w, h) => {
      const n = 9;
      for (let i = 0; i < n; i++) x.fillRect(0, (h / n) * i, w, (h / n) * k + (k >= 1 ? 1 : 0));
    }),
  comb: (l, k, e) =>
    masked(l, e.pool, (x, w, h) => {
      const n = 10;
      for (let i = 0; i < n; i++)
        x.fillRect(i % 2 ? w * (1 - k) : 0, (h / n) * i, w * k, h / n + 1);
    }),
  white: (l, k, e) => flat(l, k, e, '#ffffff'),
  black: (l, k, e) => flat(l, k, e, '#000000'),
  beam(layer, k, e) {
    wipe(layer, e, k, 20);
    /* 跟著擦除的邊走的一道光 */
    const v = Math.sin(clamp01(k) * Math.PI) ** 0.5;
    inside(e.pool, 'fx', layer, 'source-over', v, (x, w, h) => {
      const L = w * 0.94 + h * 0.34;
      const at = lerp(-0.05, 1.05, k) * L;
      const [dx, dy] = [0.94, 0.34];
      const r = e.u * 0.2;
      const g = x.createLinearGradient(dx * (at - r), dy * (at - r), dx * (at + r), dy * (at + r));
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.5, '#fff');
      g.addColorStop(1, '#fff');
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
    });
  },
  warp: (l, k, e) => flat(l, k, e, '#dffcff'),
  glitch(layer, k, e) {
    const slot = Math.floor(e.raw * 14);
    const v = 1 - k;
    if (v <= 0) return;
    slices(layer, e, slot, 0.5 * v);
    split(layer, e, e.u * 0.07 * v * (slot % 2 ? 1 : -1));
    masked(layer, e.pool, (x, w, h) => {
      const n = 22;
      for (let i = 0; i < n; i++)
        if (hashUnit(e.seed, slot * 41 + i, 80) < k * 1.15)
          x.fillRect(0, (h / n) * i, w, h / n + 1);
    });
  },
  pixel(layer, k, e) {
    blocks(layer, e.pool, e.u * 0.16 * (1 - k));
    grid(layer, e, k * 1.4, 0.07);
  },
  scan(layer, k, e) {
    const y = e.pad * 0.8 + (layer.height - e.pad * 1.6) * k;
    masked(layer, e.pool, (x, w, h) => x.fillRect(0, 0, w, k >= 1 ? h : y));
    if (k >= 1 || k <= 0) return;
    const t = Math.max(2, e.u * 0.012);
    const c = ctxOf(layer);
    c.save();
    const g = c.createLinearGradient(e.pad * 0.6, 0, layer.width - e.pad * 0.6, 0);
    g.addColorStop(0, 'rgba(160,240,255,0)');
    g.addColorStop(0.2, 'rgba(210,250,255,1)');
    g.addColorStop(0.8, 'rgba(210,250,255,1)');
    g.addColorStop(1, 'rgba(160,240,255,0)');
    c.fillStyle = g;
    c.fillRect(0, y - t / 2, layer.width, t);
    c.restore();
  },
  static: (l, k, e) => grid(l, e, k, 0.018),
  melt(layer, k, e) {
    const src = copyOf(e.pool, 'slices', layer);
    const v = 1 - k;
    const [w, h] = [layer.width, layer.height];
    const step = Math.max(1, Math.round(e.u / 240));
    put(layer, (x) => {
      for (let i = 0; i < w; i += step) {
        const r = fbm2(e.seed + 5, (i / e.u) * 11, 0.5, { octaves: 2 });
        const go = clamp01(v * 1.9 - r * 0.9);
        /* 往下拉長、同時變淡 */
        x.globalAlpha = clamp01(1.15 - go * 1.15);
        x.drawImage(src, i, 0, step, h, i, go * h * 0.3, step, h * (1 + go * 0.4));
      }
    });
  },
  dissolve: (l, k, e) => keep(l, reveal('cloud', l, e.seed, k, 0.08, 0.1).mask),
  burn(layer, k, e) {
    const { mask, edge } = reveal('cloud', layer, e.seed, k, 0.02, 0.2);
    tintEdge(layer, e.pool, edge, '#2a0d04', 0.9);
    keep(layer, mask);
    const hot = reveal('cloud', layer, e.seed, k, 0.02, 0.09);
    if (k < 1) tintEdge(layer, e.pool, hot.edge, '#ff7a1a', 1);
    const core = reveal('cloud', layer, e.seed, k, 0.02, 0.035);
    if (k < 1) tintEdge(layer, e.pool, core.edge, '#fff0a8', 1);
  },
  sand(layer, k, e) {
    const src = copyOf(e.pool, 'slices', layer);
    keep(layer, reveal('sand', layer, e.seed, k, 0.05, 0.1).mask);
    if (k >= 1 || k <= 0) return;
    /* 剛離開（還沒到位）的地方變成一粒一粒往右上飄 */
    const n = 46;
    const order = orderOf('sand', e.seed, layer.width / layer.height);
    const cell = Math.max(layer.width, layer.height) / n;
    const at = lerp(-0.05, 1.1, k);
    const c = ctxOf(layer);
    c.save();
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const [x, y] = [i * cell, j * cell];
        if (x >= layer.width || y >= layer.height) continue;
        const o =
          order[Math.floor((y / layer.height) * N) * N + Math.floor((x / layer.width) * N)]!;
        const gone = (o - at) / 0.3;
        if (gone <= 0 || gone >= 1) continue;
        const r = hashUnit(e.seed, i * 71 + j, 83);
        const s = cell * (0.75 - gone * 0.5) * (0.6 + 0.6 * r);
        c.globalAlpha = (1 - gone) ** 1.3;
        c.drawImage(
          src,
          x,
          y,
          cell,
          cell,
          x + gone * e.u * (0.1 + 0.22 * r),
          y - gone * e.u * (0.03 + 0.2 * hashUnit(e.seed, i * 71 + j, 84)),
          s,
          s,
        );
      }
    c.restore();
  },
  shards(layer, k, e) {
    const src = copyOf(e.pool, 'slices', layer);
    const v = 1 - k;
    if (v <= 0) return;
    const n = 7;
    const [w, h] = [layer.width, layer.height];
    const [cw, ch] = [w / n, h / n];
    put(layer, (x) => {
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++)
          for (const half of [0, 1]) {
            const r = (c: number) => hashUnit(e.seed, (j * n + i) * 2 + half, 85 + c);
            const [cx, cy] = [(i + 0.5) * cw, (j + 0.5) * ch];
            const go = clamp01(v * 1.35 - r(0) * 0.35);
            const out = go ** 1.4;
            x.save();
            x.globalAlpha = clamp01((1 - go) * 1.8);
            x.translate(
              cx + (cx - w / 2) * out * 1.1 + (r(1) - 0.5) * out * e.u * 0.3,
              cy + (cy - h / 2) * out * 1.1 + (r(2) - 0.3) * out * e.u * 0.35,
            );
            x.rotate((r(3) - 0.5) * out * 5);
            x.scale(1 - out * 0.5, (1 - out * 0.5) * Math.cos(out * r(4) * 5));
            x.beginPath();
            const g = 0.6;
            if (half) {
              x.moveTo(-cw / 2 - g, -ch / 2 - g);
              x.lineTo(cw / 2 + g, -ch / 2 - g);
              x.lineTo(-cw / 2 - g, ch / 2 + g);
            } else {
              x.moveTo(cw / 2 + g, -ch / 2 - g);
              x.lineTo(cw / 2 + g, ch / 2 + g);
              x.lineTo(-cw / 2 - g, ch / 2 + g);
            }
            x.clip();
            x.drawImage(src, -cx, -cy);
            x.restore();
          }
    });
  },
  ink: (l, k, e) => keep(l, reveal('ink', l, e.seed, k, 0.05, 0.1).mask),
};

/** 先是一片單色的剪影，再回到原本的顏色 */
function flat(layer: Layer, k: number, e: EntryEnv, color: string): void {
  inside(e.pool, 'fx', layer, 'source-over', clamp01((1 - k) * 1.6), (x, w, h) => {
    x.fillStyle = color;
    x.fillRect(0, 0, w, h);
  });
  if (color === '#000000' || k >= 1) return;
  const soft = blurOf(e.pool, 'far', layer, e.u * 0.05);
  const l = ctxOf(layer);
  l.save();
  l.globalCompositeOperation = 'destination-over';
  l.globalAlpha = clamp01(1 - k);
  l.drawImage(soft, 0, 0, layer.width, layer.height);
  l.restore();
}
/** 一小格一小格隨機出現；size 是格子的邊長（長邊＝1） */
function grid(layer: Layer, e: EntryEnv, k: number, size: number): void {
  if (k >= 1) return;
  const s = Math.max(2, Math.round(e.u * size));
  masked(layer, e.pool, (x, w, h) => {
    for (let y = 0, j = 0; y < h; y += s, j++)
      for (let X = 0, i = 0; X < w; X += s, i++)
        if (hashUnit(e.seed, i * 211 + j, 87) < k) x.fillRect(X, y, s, s);
  });
}

export const changesPixels = (id: EntryId): boolean => id in OPS;
export function applyEntry(id: EntryId, layer: Layer, k: number, e: EntryEnv): void {
  OPS[id]?.(layer, k, e);
}
