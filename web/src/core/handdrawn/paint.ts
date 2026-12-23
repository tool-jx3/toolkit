/**
 * 手繪圖案的筆觸（2026-12-23，手繪素材組）：同一份筆畫（`marks.ts`）畫成水彩、墨線、炭筆、色鉛筆、平塗、霓虹、剪影。
 * 每一筆先畫在暫存的畫布上做出顏料的濃淡、邊緣的積色、紙的顆粒，再疊到成品。同樣的種子一定畫出同樣的圖；
 * 換種子＝重畫一次（輪廓的抖動、濃淡都不同），連續換就是手繪的抖動動畫。
 */
import { makeCanvas } from '@/core/image';
import { createRandom, mix, type Pt, type Random } from '@/core/vector/kit';
import { type Bounds, boundsOf, type Mark, type Tone } from './marks';

export const STYLES = {
  watercolor: '水彩',
  pencil: '色鉛筆',
  charcoal: '炭筆',
  ink: '墨線',
  flat: '平塗',
  mono: '剪影',
  neon: '霓虹燈',
} as const;
export type StyleId = keyof typeof STYLES;
export const STYLE_IDS = Object.keys(STYLES) as StyleId[];

export interface Palette {
  /** 最多三個主色（一個圖案只用第一個；花束的三種花各用一個） */
  hues: readonly string[];
  accent: string;
  leaf: string;
  ink: string;
  paper: string;
}
export interface PaintOptions {
  style: StyleId;
  palette: Palette;
  seed: number;
  /** 一單位幾 px */
  scale: number;
  /** 手抖的程度（1＝平常） */
  rough?: number;
  /** 紙的顆粒與濃淡（1＝平常） */
  grain?: number;
  /** 顏料的濃度 0～1 */
  density?: number;
  /** 墨線的留白塗不塗白（預設塗） */
  filled?: boolean;
  /** 底下墊一層紙色，超出圖案幾單位（0＝不墊；0 以上會多一圈白邊） */
  backing?: number | null;
}

type Canvas = HTMLCanvasElement | OffscreenCanvas;
type Ctx = CanvasRenderingContext2D;
const canvasOf = (w: number, h: number): [Canvas, Ctx] => {
  const c = makeCanvas(Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h)));
  const ctx = c.getContext('2d') as Ctx | null;
  if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
  return [c, ctx];
};

/* ---------- 紙與顏料的紋理（透明度就是濃淡，可以無縫接） ---------- */

const TILE = 384;
type TileId = 'bloom' | 'mottle' | 'grain' | 'tooth';
/** 每種紋理：[格數…]（由大到小疊起來）、低於這個值是 0、高於這個值是 1 */
const TILES: Record<TileId, { cells: readonly number[]; low: number; high: number }> = {
  bloom: { cells: [3, 6, 12, 24], low: 0.36, high: 0.68 },
  mottle: { cells: [12, 24, 48, 96], low: 0.38, high: 0.7 },
  grain: { cells: [128, 192, 384], low: 0.42, high: 0.82 },
  tooth: { cells: [96, 192, 384], low: 0.47, high: 0.6 },
};
const alphas = new Map<TileId, Uint8ClampedArray>();
function tileAlpha(id: TileId): Uint8ClampedArray {
  const old = alphas.get(id);
  if (old) return old;
  const { cells, low, high } = TILES[id];
  const r = createRandom(`tile-${id}`);
  const sum = new Float32Array(TILE * TILE);
  let total = 0;
  for (const [o, n] of cells.entries()) {
    const amp = 0.62 ** o;
    total += amp;
    const grid = Float32Array.from({ length: n * n }, () => r.next());
    const k = n / TILE;
    for (let y = 0; y < TILE; y++) {
      const fy = y * k;
      const y0 = Math.floor(fy);
      const v = fy - y0;
      const sv = v * v * (3 - 2 * v);
      const r0 = (y0 % n) * n;
      const r1 = ((y0 + 1) % n) * n;
      for (let x = 0; x < TILE; x++) {
        const fx = x * k;
        const x0 = Math.floor(fx);
        const u = fx - x0;
        const su = u * u * (3 - 2 * u);
        const c0 = x0 % n;
        const c1 = (x0 + 1) % n;
        const top = grid[r0 + c0]! + (grid[r0 + c1]! - grid[r0 + c0]!) * su;
        const low2 = grid[r1 + c0]! + (grid[r1 + c1]! - grid[r1 + c0]!) * su;
        sum[y * TILE + x]! += (top + (low2 - top) * sv) * amp;
      }
    }
  }
  const out = new Uint8ClampedArray(TILE * TILE);
  for (let i = 0; i < out.length; i++)
    out[i] = Math.min(1, Math.max(0, (sum[i]! / total - low) / (high - low))) * 255;
  alphas.set(id, out);
  return out;
}
const tiles = new Map<string, Canvas>();
/** 一種顏色的紋理（留最近用過的 80 張） */
function tile(id: TileId, color: string): Canvas {
  const key = `${id}${color}`;
  const old = tiles.get(key);
  if (old) {
    tiles.delete(key);
    tiles.set(key, old);
    return old;
  }
  const [c, ctx] = canvasOf(TILE, TILE);
  const a = tileAlpha(id);
  const img = ctx.createImageData(TILE, TILE);
  const rgb = [1, 3, 5].map((i) => Number.parseInt(color.slice(i, i + 2), 16));
  for (let i = 0; i < a.length; i++) {
    img.data[i * 4] = rgb[0]!;
    img.data[i * 4 + 1] = rgb[1]!;
    img.data[i * 4 + 2] = rgb[2]!;
    img.data[i * 4 + 3] = a[i]!;
  }
  ctx.putImageData(img, 0, 0);
  tiles.set(key, c);
  if (tiles.size > 80) tiles.delete(tiles.keys().next().value!);
  return c;
}

/* ---------- 手抖 ---------- */

/** 沿著外框的平滑亂數：一圈 n 個節點 */
function wobble(r: Random, n: number): (t: number) => number {
  const v = Array.from({ length: n }, () => r.signed());
  return (t) => {
    const f = (((t % 1) + 1) % 1) * n;
    const i = Math.floor(f);
    const u = f - i;
    const s = u * u * (3 - 2 * u);
    return v[i % n]! + (v[(i + 1) % n]! - v[i % n]!) * s;
  };
}
/** 外框抖一抖（amp：單位） */
export function shaky(pts: readonly Pt[], r: Random, amp: number): Pt[] {
  if (amp <= 0 || pts.length < 3) return [...pts];
  const n = pts.length;
  const acc = [0];
  for (let i = 1; i <= n; i++) {
    const [a, b] = [pts[i - 1]!, pts[i % n]!];
    acc.push(acc[i - 1]! + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const L = acc[n]! || 1;
  const big = wobble(r, Math.max(3, Math.round(L / 26)));
  const mid = wobble(r, Math.max(4, Math.round(L / 9)));
  const fine = wobble(r, Math.max(6, Math.round(L / 2.6)));
  const out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const [a, b] = [pts[(i + n - 1) % n]!, pts[(i + 1) % n]!];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    /* 長的直段中間補點，細的抖動才看得到 */
    const seg = acc[i + 1]! - acc[i]!;
    const m = Math.max(1, Math.min(12, Math.round(seg / 1.4)));
    const [p, q] = [pts[i]!, pts[(i + 1) % n]!];
    for (let j = 0; j < m; j++) {
      const u = j / m;
      const t = (acc[i]! + seg * u) / L;
      const w = (big(t) * 0.9 + mid(t) * 0.45 + fine(t) * 0.28) * amp;
      out.push([
        p[0] + (q[0] - p[0]) * u + ((b[1] - a[1]) / d) * w,
        p[1] + (q[1] - p[1]) * u - ((b[0] - a[0]) / d) * w,
      ]);
    }
  }
  return out;
}
function pathOf(pts: readonly Pt[], k: number, dx: number, dy: number): Path2D {
  const p = new Path2D();
  for (const [i, [x, y]] of pts.entries()) {
    if (i) p.lineTo((x - dx) * k, (y - dy) * k);
    else p.moveTo((x - dx) * k, (y - dy) * k);
  }
  p.closePath();
  return p;
}

/* ---------- 顏色 ---------- */

export function toneColor(p: Palette, tone: Tone, hue = 0): string {
  const main = p.hues[hue % p.hues.length] ?? '#888888';
  switch (tone) {
    case 'main':
      return main;
    case 'deep':
      return mix(main, '#1c1030', 0.42);
    case 'pale':
      return mix(main, p.paper, 0.6);
    case 'accent':
      return p.accent;
    case 'leaf':
      return p.leaf;
    case 'ink':
      return p.ink;
    case 'gray':
      return mix(p.ink, p.paper, 0.5);
    case 'paper':
      return p.paper;
  }
}
const darker = (c: string, t: number) => mix(c, '#140c26', t);

/* ---------- 一筆怎麼畫 ---------- */

interface Job {
  m: Mark;
  /** 抖過的外框（成品的 px） */
  path: Path2D;
  color: string;
  /** 一單位幾 px */
  k: number;
  r: Random;
  o: Required<Pick<PaintOptions, 'grain' | 'density' | 'filled'>> & PaintOptions;
  /** 暫存畫布上要動到的範圍 */
  x: number;
  y: number;
  w: number;
  h: number;
  /** 圖案座標的哪一點對到畫布的左上角 */
  dx: number;
  dy: number;
  /** 不含抖動的外框範圍有多大（單位） */
  size: number;
}
function fillTile(t: Ctx, j: Job, id: TileId, color: string, a: number, zoom = 1): void {
  if (a <= 0) return;
  const p = t.createPattern(tile(id, color) as CanvasImageSource, 'repeat');
  if (!p) return;
  /* 紋理跟著圖案的大小放大，匯出大圖時顆粒才不會變細 */
  const s = Math.max(0.35, (j.k / 5) * zoom);
  p.setTransform(
    new DOMMatrix()
      .translate(j.r.range(0, TILE * s), j.r.range(0, TILE * s))
      .rotate(j.r.pick([0, 90, 180, 270]))
      .scale(s),
  );
  t.globalAlpha = a;
  t.fillStyle = p;
  t.fillRect(j.x, j.y, j.w, j.h);
  t.globalAlpha = 1;
}
/** 蓋掉下面的東西：後面的花莖才不會從花瓣透出來 */
function knock(ctx: Ctx, j: Job, a: number): void {
  if (j.m.veil) return;
  ctx.globalCompositeOperation = 'destination-out';
  ctx.globalAlpha = a * (j.m.a ?? 1);
  ctx.fill(j.path);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}
type Draw = (t: Ctx, j: Job) => void;

const watercolor: Draw = (t, j) => {
  const { grain, density } = j.o;
  const light = j.m.tone === 'paper' || j.m.tone === 'pale';
  /* 只有幾 px 大的看不出濃淡，塗一層、描一圈就好（花很多的花束才跟得上滑桿） */
  if (j.size * j.k < 9) {
    t.globalAlpha = 0.6 + density * 0.36;
    t.fillStyle = light ? j.color : darker(j.color, j.r.next() * 0.16);
    t.fill(j.path);
    t.globalAlpha = 0.3;
    t.strokeStyle = darker(j.color, 0.4);
    t.lineWidth = 0.7 * j.k;
    if (!j.m.line) t.stroke(j.path);
    t.globalAlpha = 1;
    return;
  }
  t.globalAlpha = light ? 0.95 : 0.56 + density * 0.44;
  t.fillStyle = j.color;
  t.fill(j.path);
  t.globalAlpha = 1;
  t.globalCompositeOperation = 'source-atop';
  const wet = j.m.line ? 0.6 : 1;
  fillTile(t, j, 'bloom', darker(j.color, light ? 0.12 : 0.42), 0.62 * grain * wet, 0.8);
  fillTile(t, j, 'bloom', mix(j.color, '#ffffff', 0.5), 0.36 * grain * wet, 0.7);
  fillTile(t, j, 'mottle', darker(j.color, light ? 0.1 : 0.34), 0.34 * grain);
  /* 邊緣的積色 */
  t.strokeStyle = darker(j.color, light ? 0.24 : 0.46);
  const e = Math.min(1, 0.22 + j.size / 60);
  for (const [w, a] of [
    [8, 0.13],
    [4, 0.2],
    [1.6, 0.42],
  ] as const) {
    t.lineWidth = w * j.k * e;
    t.globalAlpha = a * (light ? 0.6 : 1);
    t.stroke(j.path);
  }
  t.globalCompositeOperation = 'destination-out';
  fillTile(t, j, 'bloom', '#000000', 0.15 * grain * (light ? 0.4 : 1), 1.1);
  fillTile(t, j, 'grain', '#000000', 0.24 * grain * (light ? 0.5 : 1));
  t.globalCompositeOperation = 'source-over';
};

const pencil: Draw = (t, j) => {
  const { grain, density } = j.o;
  const light = j.m.tone === 'paper';
  t.save();
  t.fillStyle = light ? j.color : mix(j.color, j.o.palette.paper, 0.5);
  t.globalAlpha = light ? 0.95 : 0.82;
  t.fill(j.path);
  if (!light) {
    t.clip(j.path);
    t.strokeStyle = j.color;
    t.lineCap = 'round';
    /* 斜的排線：兩個方向，間隔與輕重都不太一樣 */
    const gap = 2.1 * j.k;
    const R = Math.hypot(j.w, j.h) / 2 + gap * 2;
    const [cx, cy] = [j.x + j.w / 2, j.y + j.h / 2];
    for (const [deg, a] of [
      [-52 + j.r.signed() * 9, 0.75],
      [-34 + j.r.signed() * 9, 0.42],
    ] as const) {
      t.save();
      t.translate(cx, cy);
      t.rotate((deg * Math.PI) / 180);
      for (let y = -R; y < R; y += gap * j.r.range(0.72, 1.25)) {
        t.globalAlpha = a * (0.55 + density * 0.45) * j.r.range(0.55, 1);
        t.lineWidth = j.k * j.r.range(1, 2.1);
        t.beginPath();
        t.moveTo(-R, y + j.r.signed() * gap);
        t.quadraticCurveTo(0, y + j.r.signed() * gap, R, y + j.r.signed() * gap);
        t.stroke();
      }
      t.restore();
    }
  }
  t.restore();
  t.globalAlpha = j.m.veil ? 0.3 : 0.9;
  t.strokeStyle = darker(j.color, light ? 0.45 : 0.28);
  t.lineWidth = j.k * (j.m.line ? 0.7 : 1.15);
  t.stroke(j.path);
  t.globalAlpha = 1;
  t.globalCompositeOperation = 'destination-out';
  fillTile(t, j, 'tooth', '#000000', 0.62 * grain * (light ? 0.35 : 1));
  t.globalCompositeOperation = 'source-over';
};

const charcoal: Draw = (t, j) => {
  const { grain } = j.o;
  const light = j.m.tone === 'paper' || j.m.tone === 'pale';
  const edge = darker(j.color, light ? 0.1 : 0.5);
  const e = Math.min(1, 0.32 + j.size / 90) * (j.m.line ? 0.6 : 1);
  t.lineJoin = 'round';
  t.strokeStyle = edge;
  /* 往外散開的粉：一圈比一圈淡，再用紙的凹凸刮掉 */
  if (!j.m.veil)
    for (const [w, a] of [
      [13, 0.13],
      [8.5, 0.2],
      [5, 0.32],
      [2.4, 0.5],
    ] as const) {
      t.lineWidth = w * j.k * e;
      t.globalAlpha = a * (light ? 0.7 : 1);
      t.stroke(j.path);
    }
  t.globalAlpha = 1;
  t.globalCompositeOperation = 'destination-out';
  fillTile(t, j, 'tooth', '#000000', Math.min(1, 0.95 * grain), 1.15);
  t.globalCompositeOperation = 'source-over';
  t.globalAlpha = 0.93;
  t.fillStyle = j.color;
  t.fill(j.path);
  t.globalAlpha = 1;
  t.globalCompositeOperation = 'source-atop';
  fillTile(t, j, 'mottle', edge, 0.5 * grain);
  fillTile(t, j, 'tooth', edge, 0.42 * grain);
  t.lineWidth = 6 * j.k * e;
  t.globalAlpha = 0.28;
  t.stroke(j.path);
  t.globalAlpha = 1;
  t.globalCompositeOperation = 'source-over';
};

const flat: Draw = (t, j) => {
  t.fillStyle = j.color;
  t.fill(j.path);
};

/** 墨線：塊描邊（粗細會變）、筆塗滿；留白塗紙色或透明 */
const ink: Draw = (t, j) => {
  const { tone, line, veil } = j.m;
  const pen = j.o.palette.ink;
  t.lineJoin = 'round';
  t.fillStyle = pen;
  t.strokeStyle = pen;
  if (line) {
    if (tone === 'paper' || tone === 'pale') {
      t.fillStyle = j.o.palette.paper;
      t.globalAlpha = j.o.filled || tone === 'paper' ? 1 : 0;
    }
    t.fill(j.path);
    t.globalAlpha = 1;
    return;
  }
  if (veil) {
    if (tone === 'paper' || tone === 'pale') return;
    /* 暗部改成排線 */
    t.save();
    t.clip(j.path);
    t.lineWidth = j.k * 0.75;
    const gap = 3.4 * j.k;
    for (let s = -j.h; s < j.w; s += gap * j.r.range(0.8, 1.2)) {
      t.beginPath();
      t.moveTo(j.x + s, j.y + j.h);
      t.lineTo(j.x + s + j.h * 0.9 + j.r.signed() * gap, j.y);
      t.stroke();
    }
    t.restore();
    return;
  }
  if (tone === 'ink') {
    t.fill(j.path);
    return;
  }
  if (j.o.filled) {
    t.fillStyle = tone === 'gray' ? mix(pen, j.o.palette.paper, 0.72) : j.o.palette.paper;
    t.fill(j.path);
  }
  t.lineWidth = j.k * Math.min(1.9, 0.9 + j.size / 90);
  t.stroke(j.path);
};

const mono: Draw = (t, j) => {
  /* 疊在一起的地方留一條空隙，不然會黏成一團 */
  if (!j.m.veil && t.globalCompositeOperation === 'source-over') {
    t.globalCompositeOperation = 'destination-out';
    t.lineJoin = 'round';
    t.lineWidth = j.k * (j.m.line ? 1.4 : 2.2);
    t.stroke(j.path);
    t.globalCompositeOperation = 'source-over';
  }
  t.fillStyle = j.o.palette.hues[0]!;
  t.fill(j.path);
};

const neon: Draw = (t, j) => {
  const { line, veil, tone } = j.m;
  if (veil) return;
  const glow = tone === 'paper' ? '#ffffff' : tone === 'ink' ? j.o.palette.hues[0]! : j.color;
  const core = mix(glow, '#ffffff', 0.78);
  t.lineCap = 'round';
  t.lineJoin = 'round';
  let p = j.path;
  if (line) {
    p = new Path2D();
    for (const [i, [x, y]] of line.mid.entries()) {
      if (i) p.lineTo((x - j.dx) * j.k, (y - j.dy) * j.k);
      else p.moveTo((x - j.dx) * j.k, (y - j.dy) * j.k);
    }
  }
  t.strokeStyle = glow;
  t.shadowColor = glow;
  for (const [w, a, b] of [
    [5.5, 0.28, 11],
    [3.2, 0.7, 5],
  ] as const) {
    t.lineWidth = w * j.k;
    t.globalAlpha = a;
    t.shadowBlur = b * j.k;
    t.stroke(p);
  }
  t.shadowBlur = 0;
  t.shadowColor = 'transparent';
  t.globalAlpha = 1;
  t.strokeStyle = core;
  t.lineWidth = 1.5 * j.k;
  t.stroke(p);
};

const DRAW: Record<StyleId, Draw> = { watercolor, pencil, charcoal, ink, flat, mono, neon };
/** 蓋掉下面多少；剪影的留白要整個挖掉 */
const COVER: Record<StyleId, number> = {
  watercolor: 1,
  pencil: 1,
  charcoal: 1,
  ink: 1,
  flat: 1,
  mono: 0,
  neon: 1,
};
/** 手抖的程度（單位） */
const SHAKE: Record<StyleId, number> = {
  watercolor: 1.25,
  pencil: 0.9,
  charcoal: 0.9,
  ink: 0.8,
  flat: 0.25,
  mono: 0.7,
  neon: 0.5,
};
/** 筆觸會超出外框多少（單位） */
const SPREAD: Record<StyleId, number> = {
  watercolor: 3,
  pencil: 3,
  charcoal: 9,
  ink: 3,
  flat: 2,
  mono: 2,
  neon: 20,
};
export const spreadOf = (o: Pick<PaintOptions, 'style' | 'backing'>): number =>
  SPREAD[o.style] + (o.backing ?? 0);

/** 畫到 ctx：`at` 是圖案座標的哪一塊對到 (0, 0) */
export function paintMarks(
  ctx: Ctx,
  marks: readonly Mark[],
  opts: PaintOptions,
  at: { x: number; y: number },
): void {
  const o = {
    ...opts,
    grain: opts.grain ?? 1,
    density: opts.density ?? 0.8,
    filled: opts.filled ?? true,
  };
  const { style, palette, scale: k } = o;
  const [W, H] = [ctx.canvas.width, ctx.canvas.height];
  const [tmp, t] = canvasOf(W, H);
  const draw = DRAW[style];
  const amp = SHAKE[style] * (o.rough ?? 1);
  const paths: Path2D[] = [];
  for (const [i, m] of marks.entries()) {
    const r = createRandom(`${o.seed}-${i}`);
    const b = boundsOf([m]);
    const size = m.line ? m.line.w : Math.min(b.w, b.h);
    /* 小的東西抖少一點，不然認不出來 */
    const path = pathOf(shaky(m.pts, r, amp * Math.min(1, 0.22 + size / 32)), k, at.x, at.y);
    /* 暗部、光澤疊在別的東西上面，不用自己墊底 */
    if (!m.veil) paths.push(path);
    const pad = SPREAD[style] * k + 2;
    const x = Math.max(0, Math.floor((b.x - at.x) * k - pad));
    const y = Math.max(0, Math.floor((b.y - at.y) * k - pad));
    const w = Math.min(W, Math.ceil((b.x + b.w - at.x) * k + pad)) - x;
    const h = Math.min(H, Math.ceil((b.y + b.h - at.y) * k + pad)) - y;
    if (w <= 0 || h <= 0) continue;
    const job: Job = {
      m,
      path,
      color: toneColor(palette, m.tone, m.hue),
      k,
      r,
      o,
      x,
      y,
      w,
      h,
      size,
      dx: at.x,
      dy: at.y,
    };
    if (style === 'mono') {
      if (m.veil && m.tone !== 'paper' && m.tone !== 'pale') continue;
      ctx.globalCompositeOperation =
        m.tone === 'paper' || m.tone === 'pale' ? 'destination-out' : 'source-over';
      ctx.globalAlpha = m.a ?? 1;
      draw(ctx, job);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      continue;
    }
    t.clearRect(x, y, w, h);
    draw(t, job);
    knock(ctx, job, COVER[style]);
    ctx.globalAlpha = m.a ?? 1;
    ctx.drawImage(tmp as CanvasImageSource, x, y, w, h, x, y, w, h);
    ctx.globalAlpha = 1;
  }
  if (o.backing !== undefined && o.backing !== null && style !== 'neon') {
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = palette.paper;
    ctx.strokeStyle = palette.paper;
    ctx.lineJoin = 'round';
    ctx.lineWidth = o.backing * 2 * k;
    for (const p of paths) {
      if (o.backing > 0) ctx.stroke(p);
      ctx.fill(p);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
}

export interface Painted {
  canvas: Canvas;
  /** 畫布對到圖案座標的哪一塊 */
  box: Bounds;
}
/** 整個圖案畫成剛好包住的一張（長邊 px；margin 是四周再留多少單位） */
export function paintFit(
  marks: readonly Mark[],
  opts: Omit<PaintOptions, 'scale'>,
  px: number,
  margin = 4,
): Painted {
  const b = boundsOf(marks);
  const pad = spreadOf(opts) + margin;
  const box = { x: b.x - pad, y: b.y - pad, w: b.w + pad * 2, h: b.h + pad * 2 };
  const scale = px / Math.max(box.w, box.h);
  const [canvas, ctx] = canvasOf(box.w * scale, box.h * scale);
  paintMarks(ctx, marks, { ...opts, scale }, box);
  return { canvas, box };
}
