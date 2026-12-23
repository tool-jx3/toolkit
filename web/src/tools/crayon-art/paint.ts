/**
 * 蠟筆線＋水彩的筆（瀏覽器的 canvas）：
 * - 線：沿著路徑點很多大小不一、位置微偏的圓，一次填滿，邊緣就一顆一顆的；朝左上（受光）的那一側比較細、偏紅、容易斷開；
 * - 色塊：先鋪紙白，顏色的邊緣歪一點、有深淺的水痕，下緣加一圈暖色的陰影，左上沿著線留白；
 * - 最後用紙紋把線擦掉一點點。
 * 所有長度在畫之前就換成像素，所以東西放大縮小、旋轉時，筆觸的粗細與光的方向不變。同樣的種子一定畫出同樣的圖。
 */
import { makeCanvas } from '@/core/image';
import { createRandom, hashUnit } from '@/core/timeline/random';
import { lightness, type Pt, smooth } from '@/core/vector/kit';
import { LINE, type Mark, mix } from './marks';

export type Canvas = HTMLCanvasElement | OffscreenCanvas;
export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
/** 仿射變換（同 canvas 的 a b c d e f） */
export type Mat = readonly [number, number, number, number, number, number];
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Ink {
  /** 線色 */
  line: string;
  /** 筆的粗細（px） */
  pen: number;
  /** 筆觸的粗糙 0～1：斷線、抖動、紙紋 */
  rough: number;
  /** 水彩的深淺與陰影 0～1 */
  wash: number;
  /** 紋路的大小（輸出倍率） */
  grain: number;
  seed: number;
}

export const ctxOf = (c: Canvas): Ctx => {
  const x = c.getContext('2d') as Ctx | null;
  if (!x) throw new Error('這個瀏覽器沒辦法建立畫布。');
  return x;
};
export const newCanvas = (w: number, h: number): Canvas =>
  makeCanvas(Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h)));

/* ---------- 變換 ---------- */

export const IDENTITY: Mat = [1, 0, 0, 1, 0, 0];
export const times = (m: Mat, n: Mat): Mat => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];
export function placed(x: number, y: number, rotate = 0, scale = 1, mirror = false): Mat {
  const a = (rotate * Math.PI) / 180;
  const [c, s] = [Math.cos(a) * scale, Math.sin(a) * scale];
  const f = mirror ? -1 : 1;
  return [c * f, s * f, -s, c, x, y];
}
const scaleOf = (m: Mat): number => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));

/* ---------- 路徑 → 等距的點 ---------- */

interface Run {
  /** x, y, x, y… */
  p: number[];
  closed: boolean;
  /** 封閉時：1＝順時針（外側在行進方向的左邊） */
  way: 1 | -1;
}
type XY = [number, number];

function corners(d: string, m: Mat): { pts: XY[]; closed: boolean }[] {
  const out: { pts: XY[]; closed: boolean }[] = [];
  const tok = d.match(/[MLCQZ]|-?\d*\.?\d+(?:e-?\d+)?/g) ?? [];
  let i = 0;
  let cmd = 'M';
  let cur: { pts: XY[]; closed: boolean } | null = null;
  const next = (): XY => {
    const x = Number(tok[i++]);
    const y = Number(tok[i++]);
    return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  };
  while (i < tok.length) {
    if (/[MLCQZ]/.test(tok[i]!)) cmd = tok[i++]!;
    if (cmd === 'Z') {
      if (cur) cur.closed = true;
      continue;
    }
    if (cmd === 'M') {
      cur = { pts: [next()], closed: false };
      out.push(cur);
      cmd = 'L';
      continue;
    }
    if (!cur) break;
    if (cmd === 'L') {
      cur.pts.push(next());
      continue;
    }
    const a = cur.pts[cur.pts.length - 1]!;
    const b = next();
    const c = next();
    const e = cmd === 'C' ? next() : null;
    const len =
      Math.hypot(b[0] - a[0], b[1] - a[1]) +
      Math.hypot(c[0] - b[0], c[1] - b[1]) +
      (e ? Math.hypot(e[0] - c[0], e[1] - c[1]) : 0);
    const n = Math.min(60, Math.max(3, Math.ceil(len / 4)));
    for (let j = 1; j <= n; j++) {
      const t = j / n;
      const u = 1 - t;
      const f = (k: 0 | 1) =>
        e
          ? u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * e[k]
          : u * u * a[k] + 2 * u * t * b[k] + t * t * c[k];
      cur.pts.push([f(0), f(1)]);
    }
  }
  return out;
}
/** 重新取樣成每 step 一點 */
function even(pts: readonly XY[], closed: boolean, step: number): Run {
  const src = closed ? [...pts, pts[0]!] : pts;
  const p: number[] = [src[0]![0], src[0]![1]];
  let left = step;
  let turn = 0;
  for (let i = 1; i < src.length; i++) {
    const [ax, ay] = src[i - 1]!;
    const [bx, by] = src[i]!;
    turn += ax * by - bx * ay;
    const len = Math.hypot(bx - ax, by - ay);
    let at = left;
    while (at <= len) {
      const t = at / len;
      p.push(ax + (bx - ax) * t, ay + (by - ay) * t);
      at += step;
    }
    left = at - len;
  }
  const [first, last] = [src[0]!, src[src.length - 1]!];
  turn += last[0] * first[1] - first[0] * last[1];
  if (!closed) p.push(last[0], last[1]);
  return { p, closed, way: turn >= 0 ? 1 : -1 };
}
/** 手畫的歪：整張圖一起慢慢地扭，同一個地方的線與顏色歪得一樣多 */
let warp = { amp: 0, size: 1, seed: 1 };
function bend([x, y]: XY): XY {
  const { amp, size, seed } = warp;
  if (!amp) return [x, y];
  const [u, v] = [x / size, y / size];
  const s = (seed % 97) * 0.7;
  return [
    x + amp * (Math.sin(v * 1.9 + s) + Math.sin(u * 1.3 + v * 0.7 + s * 2.1) * 0.7),
    y + amp * (Math.sin(u * 1.7 + s * 1.3) + Math.sin(v * 1.1 - u * 0.8 + s * 0.6) * 0.7),
  ];
}
const runsOf = (d: string, m: Mat, step: number): Run[] =>
  corners(d, m)
    .filter((c) => c.pts.length > 0)
    .map((c) => even(even2(c), c.closed, step));
/** 長的直線先切開再扭，才會彎 */
function even2({ pts, closed }: { pts: XY[]; closed: boolean }): XY[] {
  if (!warp.amp) return pts;
  const r = even(pts, closed, Math.max(3, warp.size * 0.12));
  const keep: XY[] = [];
  for (let i = 0; i < r.p.length; i += 2) keep.push(bend([r.p[i]!, r.p[i + 1]!]));
  return keep;
}

/* ---------- 亂數與紙紋 ---------- */

/** 沿著長度慢慢變的 0～1 */
function wave(x: number, seed: number, salt: number): number {
  const i = Math.floor(x);
  const f = x - i;
  const s = f * f * (3 - 2 * f);
  return hashUnit(i, seed, salt) * (1 - s) + hashUnit(i + 1, seed, salt) * s;
}
const TILE = 256;
/** 可以接起來的二維雜訊；cell 是一格幾 px */
function field(cell: number, seed: number): Float32Array {
  const n = TILE / cell;
  const out = new Float32Array(TILE * TILE);
  const v = (x: number, y: number) => hashUnit(((x + n) % n) + 1, ((y + n) % n) + 1, seed);
  for (let y = 0; y < TILE; y++)
    for (let x = 0; x < TILE; x++) {
      const [i, j] = [Math.floor(x / cell), Math.floor(y / cell)];
      const [f, g] = [x / cell - i, y / cell - j];
      const [s, t] = [f * f * (3 - 2 * f), g * g * (3 - 2 * g)];
      out[y * TILE + x] =
        (v(i, j) * (1 - s) + v(i + 1, j) * s) * (1 - t) +
        (v(i, j + 1) * (1 - s) + v(i + 1, j + 1) * s) * t;
    }
  return out;
}
function tile(alpha: (i: number) => number, rgb: readonly [number, number, number]): Canvas {
  const c = newCanvas(TILE, TILE);
  const g = ctxOf(c);
  const img = g.createImageData(TILE, TILE);
  for (let i = 0; i < TILE * TILE; i++) {
    img.data[i * 4] = rgb[0];
    img.data[i * 4 + 1] = rgb[1];
    img.data[i * 4 + 2] = rgb[2];
    img.data[i * 4 + 3] = Math.max(0, Math.min(255, alpha(i) * 255));
  }
  g.putImageData(img, 0, 0);
  return c;
}
interface Tiles {
  /** 線上露出的紙紋（擦掉用） */
  tooth: Canvas;
  /** 水彩淡的地方 */
  light: Canvas;
  /** 水彩積色的地方 */
  deep: Canvas;
}
let tiles: Tiles | null = null;
function getTiles(): Tiles {
  if (tiles) return tiles;
  const fine = field(2, 11);
  const mid = field(8, 12);
  const big = field(64, 13);
  const small = field(4, 14);
  tiles = {
    tooth: tile((i) => (fine[i]! * 0.7 + mid[i]! * 0.3 - 0.56) * 4, [0, 0, 0]),
    light: tile(
      (i) => (big[i]! - 0.45) * 0.6 + (small[i]! * mid[i]! > 0.5 ? 0.16 : 0),
      [255, 252, 244],
    ),
    deep: tile(
      (i) => (0.5 - big[(i + 9000) % (TILE * TILE)]!) * 0.17 + (fine[i]! > 0.78 ? 0.07 : 0),
      [168, 74, 48],
    ),
  };
  return tiles;
}
function patternFill(g: Ctx, c: Canvas, scale: number, box: Box, seed: number) {
  const p = g.createPattern(c, 'repeat');
  if (!p) return;
  g.save();
  g.translate((seed * 37) % 199, (seed * 61) % 211);
  g.scale(scale, scale);
  g.fillStyle = p;
  g.fillRect(
    (box.x - 220) / scale - 2,
    (box.y - 220) / scale - 2,
    box.w / scale + 440 / scale + 4,
    box.h / scale + 440 / scale + 4,
  );
  g.restore();
}

/* ---------- 畫 ---------- */

/** 邊緣歪一點的色塊 */
function outline(runs: readonly Run[], amp: number, unit: number, seed: number): Path2D {
  const path = new Path2D();
  runs.forEach(({ p, way }, k) => {
    const n = p.length / 2;
    for (let i = 0; i < n; i++) {
      const [a, b] = [(i + n - 1) % n, (i + 1) % n];
      let nx = p[b * 2 + 1]! - p[a * 2 + 1]!;
      let ny = p[a * 2]! - p[b * 2]!;
      const len = Math.hypot(nx, ny) || 1;
      nx = (nx / len) * way;
      ny = (ny / len) * way;
      const o =
        amp *
        ((wave(i / (14 * unit), seed + k, 1) - 0.62) * 1.5 +
          (hashUnit(i, seed + k, 2) - 0.5) * 0.4);
      const x = p[i * 2]! + nx * o;
      const y = p[i * 2 + 1]! + ny * o;
      if (i) path.lineTo(x, y);
      else path.moveTo(x, y);
    }
    path.closePath();
  });
  return path;
}

interface Dabs {
  dark: Path2D;
  warm: Path2D;
}
/** 一條線的筆觸；only 只畫受光的那一側（留白用） */
function dabs(
  runs: readonly Run[],
  w: number,
  step: number,
  rough: number,
  seed: number,
  only = false,
  rim = false,
): Dabs {
  const dark = new Path2D();
  const warm = new Path2D();
  const wide = w / step;
  runs.forEach(({ p, closed, way }, k) => {
    const n = p.length / 2;
    const s = seed + k * 17;
    const ends = closed ? 0 : Math.min(n * 0.3, wide * 1.3);
    for (let i = 0; i < n; i++) {
      const [a, b] = closed
        ? [(i + n - 1) % n, (i + 1) % n]
        : [Math.max(0, i - 1), Math.min(n - 1, i + 1)];
      const tx = p[b * 2]! - p[a * 2]!;
      const ty = p[b * 2 + 1]! - p[a * 2 + 1]!;
      const len = Math.hypot(tx, ty) || 1;
      const [nx, ny] = [(ty / len) * way, (-tx / len) * way];
      /* 受光：外側朝左上 1、朝右下 −1；沒有封閉的線當成中間 */
      const lit = closed || rim ? nx * -0.6 + ny * -0.8 : -0.1;
      if (only && lit < 0.25) continue;
      const slow = wave(i / (wide * 3.2), s, 3);
      const gap = wave(i / (wide * 1.7), s, 4);
      if ((closed || rim) && gap < rough * (only ? 0.75 : 0.17 + lit * 0.13)) continue;
      const end = ends ? Math.min(1, 0.55 + (0.45 * Math.min(i, n - 1 - i)) / ends) : 1;
      const r =
        (w / 2) *
        end *
        (1 - lit * 0.2) *
        (1 + rough * ((slow - 0.5) * 0.7 + (hashUnit(i, s, 5) - 0.5) * 0.62));
      if (r < 0.2) continue;
      const j = w * 0.16 * rough;
      const x = p[i * 2]! + (hashUnit(i, s, 6) - 0.5) * j + nx * (slow - 0.5) * w * 0.35 * rough;
      const y =
        p[i * 2 + 1]! + (hashUnit(i, s, 7) - 0.5) * j + ny * (slow - 0.5) * w * 0.35 * rough;
      const to = wave(i / (wide * 2.4), s, 8) + lit * 0.42 > 0.62 ? warm : dark;
      to.moveTo(x + r, y);
      to.arc(x, y, r, 0, Math.PI * 2);
    }
  });
  return { dark, warm };
}

/** 只有深色的線會偏紅；彩色與白色的線保持原色 */
const warmOf = (c: string): string => (lightness(c) < 0.45 ? mix(c, '#d8664c', 0.42) : c);
/** 陰影：暖色偏紅、冷色偏紫，才不會變灰 */
const shadeOf = (c: string): string => {
  const [r, b] = [Number.parseInt(c.slice(1, 3), 16), Number.parseInt(c.slice(5, 7), 16)];
  return b > r + 8 ? mix(c, '#5b58a6', 0.34) : mix(c, '#cf5f45', 0.34);
};

/** 兩張暫存的畫布，跟著東西的大小 */
interface Pad {
  out: Ctx;
  layer: Ctx;
  w: number;
  h: number;
}
const boxOf = (runs: readonly Run[], grow: number, w: number, h: number): Box => {
  let [x0, y0, x1, y1] = [w, h, 0, 0];
  for (const { p } of runs)
    for (let i = 0; i < p.length; i += 2) {
      x0 = Math.min(x0, p[i]!);
      x1 = Math.max(x1, p[i]!);
      y0 = Math.min(y0, p[i + 1]!);
      y1 = Math.max(y1, p[i + 1]!);
    }
  x0 = Math.max(0, Math.floor(x0 - grow));
  y0 = Math.max(0, Math.floor(y0 - grow));
  return {
    x: x0,
    y: y0,
    w: Math.max(0, Math.min(w, Math.ceil(x1 + grow)) - x0),
    h: Math.max(0, Math.min(h, Math.ceil(y1 + grow)) - y0),
  };
};
function begin(pad: Pad, b: Box) {
  pad.layer.globalCompositeOperation = 'source-over';
  pad.layer.globalAlpha = 1;
  pad.layer.clearRect(b.x, b.y, b.w, b.h);
}
function stamp(pad: Pad, b: Box, alpha = 1) {
  if (!b.w || !b.h) return;
  pad.out.globalAlpha = alpha;
  pad.out.drawImage(pad.layer.canvas, b.x, b.y, b.w, b.h, b.x, b.y, b.w, b.h);
  pad.out.globalAlpha = 1;
}
const stepOf = (w: number): number => Math.max(0.6, w * 0.24);

export function strokeLine(
  pad: Pad,
  d: string,
  m: Mat,
  w: number,
  color: string,
  ink: Ink,
  seed: number,
  rim = false,
) {
  const step = stepOf(w);
  const runs = runsOf(d, m, step);
  const b = boxOf(runs, w * 1.6, pad.w, pad.h);
  if (!b.w || !b.h) return;
  begin(pad, b);
  const g = pad.layer;
  const { dark, warm } = dabs(runs, w, step, ink.rough, seed, false, rim);
  g.fillStyle = color;
  g.fill(dark);
  g.fillStyle = warmOf(color);
  g.fill(warm);
  tooth(g, b, ink, seed, 0.5);
  stamp(pad, b);
}
function tooth(g: Ctx, b: Box, ink: Ink, seed: number, k: number) {
  if (ink.rough <= 0) return;
  g.globalCompositeOperation = 'destination-out';
  g.globalAlpha = Math.min(1, ink.rough * k);
  patternFill(g, getTiles().tooth, ink.grain, b, seed);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
}
/** 邊緣暈開：把形狀畫在畫布外面，只留下它的影子（Safari 沒有 filter） */
function softFill(
  g: Ctx,
  path: Path2D,
  color: string,
  blur: number,
  rule: CanvasFillRule = 'nonzero',
) {
  const far = 6000;
  g.save();
  g.shadowColor = color;
  g.shadowBlur = blur;
  g.shadowOffsetX = far;
  g.fillStyle = color;
  g.translate(-far, 0);
  g.fill(path, rule);
  g.restore();
}
function drawPatch(g: Ctx, s: Extract<Mark, { t: 'patch' }>, m: Mat, seed: number, unit: number) {
  const runs = runsOf(s.d, m, 2.4 * unit);
  const path = outline(runs, 2 * unit, unit, seed);
  g.globalAlpha = s.alpha ?? 1;
  if (s.soft) softFill(g, path, s.fill, s.soft * scaleOf(m) * 2);
  else {
    g.fillStyle = s.fill;
    g.fill(path);
  }
  g.globalAlpha = 1;
}

/** 畫在色塊裡面的東西（layer 的 source-atop） */
function inside(pad: Pad, list: readonly Mark[], m: Mat, ink: Ink, seed: number, b: Box) {
  const g = pad.layer;
  list.forEach((s, i) => {
    const n = seed + i * 7 + 3;
    g.globalCompositeOperation = 'source-atop';
    if (s.t === 'group') {
      inside(
        pad,
        s.items,
        times(m, placed(s.x ?? 0, s.y ?? 0, s.rotate, s.scale, s.mirror)),
        ink,
        n,
        b,
      );
    } else if (s.t === 'line') {
      const w = ink.pen * (s.w ?? 1);
      const step = stepOf(w);
      const t = dabs(runsOf(s.d, m, step), w, step, ink.rough, n, false, s.rim);
      const color = !s.color || s.color === LINE ? ink.line : s.color;
      g.fillStyle = color;
      g.fill(t.dark);
      g.fillStyle = warmOf(color);
      g.fill(t.warm);
    } else if (s.t === 'patch') drawPatch(g, s, m, n, ink.grain);
    else if (s.t === 'area') drawPatch(g, { t: 'patch', d: s.d, fill: s.fill }, m, n, ink.grain);
  });
}

function drawArea(pad: Pad, s: Extract<Mark, { t: 'area' }>, m: Mat, ink: Ink, seed: number) {
  const unit = ink.grain;
  const w = ink.pen * (s.w ?? 1);
  const runs = runsOf(s.d, m, 2.4 * unit);
  const b = boxOf(runs, w * 1.6 + 3 * unit, pad.w, pad.h);
  if (!b.w || !b.h) return;
  /* 紙白的底：顏色沒塗到的地方 */
  pad.out.fillStyle = '#fffdf8';
  pad.out.fill(outline(runs, 0, unit, seed));
  begin(pad, b);
  const g = pad.layer;
  g.fillStyle = s.fill;
  g.fill(outline(runs, (s.line === null ? 2 : 3.2) * unit * ink.rough + 0.01, unit, seed));
  g.globalCompositeOperation = 'source-atop';
  const t = getTiles();
  if (s.inside) inside(pad, s.inside, m, ink, seed, b);
  g.globalCompositeOperation = 'source-atop';
  g.globalAlpha = ink.wash;
  patternFill(g, t.light, unit * 1.6, b, seed);
  patternFill(g, t.deep, unit * 1.6, b, seed + 5);
  const shade = (s.shade ?? 0.8) * ink.wash;
  if (shade > 0) {
    /* 下緣與右側的陰影：外面一大塊挖掉「往左上移」的自己 */
    const size = Math.min(b.w, b.h);
    const by = Math.min(size * 0.16, 30 * unit);
    const ring = new Path2D();
    ring.rect(b.x - 400, b.y - 400, b.w + 800, b.h + 800);
    ring.addPath(outline(runs, 2, unit, seed + 1), {
      a: 1,
      b: 0,
      c: 0,
      d: 1,
      e: -by * 0.3,
      f: -by * 0.95,
    });
    g.globalAlpha = Math.min(1, shade * 0.75);
    softFill(g, ring, shadeOf(s.tone ?? s.fill), by * 1.1, 'evenodd');
  }
  g.globalAlpha = 1;
  if (!s.flat && s.line !== null) {
    /* 左上沿著線留一點白 */
    const step = stepOf(w);
    const off = times([1, 0, 0, 1, w * 0.62, w * 0.72], m);
    const hi = dabs(
      runsOf(s.d, off, step),
      w * 0.62,
      step,
      Math.max(0.5, ink.rough),
      seed + 9,
      true,
    );
    g.globalAlpha = 0.72;
    g.fillStyle = '#fffdf6';
    g.fill(hi.dark);
    g.fill(hi.warm);
    g.globalAlpha = 1;
  }
  stamp(pad, b);
  if (s.line !== null)
    strokeLine(pad, s.d, m, w, !s.line || s.line === LINE ? ink.line : s.line, ink, seed + 2);
}
function drawBlush(pad: Pad, s: Extract<Mark, { t: 'blush' }>, m: Mat, ink: Ink, seed: number) {
  const unit = ink.grain;
  const r = s.r * scaleOf(m);
  const x = m[0] * s.x + m[2] * s.y + m[4];
  const y = m[1] * s.x + m[3] * s.y + m[5];
  const b = {
    x: Math.max(0, Math.floor(x - r * 1.4)),
    y: Math.max(0, Math.floor(y - r * 1.4)),
    w: Math.ceil(r * 2.8),
    h: Math.ceil(r * 2.8),
  };
  begin(pad, b);
  const g = pad.layer;
  const ring: XY[] = Array.from({ length: 40 }, (_, i) => {
    const a = (i / 40) * Math.PI * 2;
    return [x + Math.cos(a) * r * 1.06, y + Math.sin(a) * r];
  });
  g.fillStyle = s.fill;
  g.fill(outline([even(ring, true, 2 * unit)], r * 0.22, unit * 0.5, seed));
  /* 沒塗滿的斜線 */
  const rnd = createRandom(seed);
  g.globalCompositeOperation = 'destination-out';
  g.lineCap = 'round';
  g.strokeStyle = '#000';
  for (let i = 0; i < 5; i++) {
    const [px, py] = [x + rnd.signed() * r * 0.75, y + rnd.signed() * r * 0.7];
    const len = r * rnd.range(0.2, 0.5);
    g.globalAlpha = rnd.range(0.35, 0.8);
    g.lineWidth = r * rnd.range(0.05, 0.11);
    g.beginPath();
    g.moveTo(px - len * 0.6, py + len * 0.8);
    g.lineTo(px + len * 0.6, py - len * 0.8);
    g.stroke();
  }
  g.globalAlpha = 1;
  tooth(g, b, ink, seed, 0.8);
  stamp(pad, b, 0.88);
}
function drawAll(pad: Pad, list: readonly Mark[], m: Mat, ink: Ink, seed: number) {
  list.forEach((s, i) => {
    const n = (Math.imul(seed, 31) + i * 101 + 7) % 1_000_003;
    switch (s.t) {
      case 'group':
        drawAll(
          pad,
          s.items,
          times(m, placed(s.x ?? 0, s.y ?? 0, s.rotate, s.scale, s.mirror)),
          ink,
          n,
        );
        break;
      case 'area':
        drawArea(pad, s, m, ink, n);
        break;
      case 'line':
        strokeLine(
          pad,
          s.d,
          m,
          ink.pen * (s.w ?? 1),
          !s.color || s.color === LINE ? ink.line : s.color,
          ink,
          n,
          s.rim,
        );
        break;
      case 'patch':
        drawPatch(pad.out, s, m, n, ink.grain);
        break;
      case 'blush':
        drawBlush(pad, s, m, ink, n);
        break;
    }
  });
}
/** 東西的範圍（m 之後的座標，不含線的粗細） */
export function markBox(list: readonly Mark[], m: Mat = IDENTITY): Box {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  const add = (x: number, y: number) => {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  };
  const walk = (items: readonly Mark[], k: Mat) => {
    for (const s of items) {
      if (s.t === 'group')
        walk(s.items, times(k, placed(s.x ?? 0, s.y ?? 0, s.rotate, s.scale, s.mirror)));
      else if (s.t === 'blush') {
        const r = s.r * scaleOf(k);
        const [x, y] = [k[0] * s.x + k[2] * s.y + k[4], k[1] * s.x + k[3] * s.y + k[5]];
        add(x - r, y - r);
        add(x + r, y + r);
      } else for (const c of corners(s.d, k)) for (const [x, y] of c.pts) add(x, y);
    }
  };
  walk(list, m);
  return x1 < x0 ? { x: 0, y: 0, w: 0, h: 0 } : { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

export interface Sprite {
  canvas: Canvas;
  /** 畫布左上角在東西的座標（m 之後）的位置 */
  x: number;
  y: number;
}
/** 把一串 Mark 畫成一張圖 */
export function paintMarks(list: readonly Mark[], m: Mat, ink: Ink): Sprite {
  const pad = ink.pen * 2 + 6 * ink.grain;
  const b = markBox(list, m);
  const [x, y] = [Math.floor(b.x - pad), Math.floor(b.y - pad)];
  const [w, h] = [Math.ceil(b.w + pad * 2), Math.ceil(b.h + pad * 2)];
  const canvas = newCanvas(w, h);
  const layer = newCanvas(w, h);
  warp = { amp: 1.5 * ink.rough * ink.grain, size: 34 * ink.grain, seed: ink.seed };
  drawAll(
    { out: ctxOf(canvas), layer: ctxOf(layer), w, h },
    list,
    times([1, 0, 0, 1, -x, -y], m),
    ink,
    ink.seed,
  );
  return { canvas, x, y };
}

/* ---------- 自己畫的筆 ---------- */

export interface StrokePads {
  /** 顏色那一層（在線的下面） */
  color: Ctx;
  line: Ctx;
  layer: Ctx;
  w: number;
  h: number;
}
interface HandStroke {
  b: 'crayon' | 'shape' | 'wash' | 'blush' | 'chalk' | 'erase';
  c: string;
  w: number;
  p: readonly number[];
}
const pairs = (p: readonly number[]): Pt[] => {
  const out: Pt[] = [];
  for (let i = 0; i + 1 < p.length; i += 2) out.push([p[i]!, p[i + 1]!]);
  return out;
};
/** 粗的一筆：用圓頭的線鋪滿 */
function broad(g: Ctx, runs: readonly Run[], w: number) {
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.lineWidth = w;
  for (const { p } of runs) {
    g.beginPath();
    g.moveTo(p[0]!, p[1]!);
    if (p.length < 4) g.lineTo(p[0]! + 0.01, p[1]!);
    for (let i = 2; i < p.length; i += 2) g.lineTo(p[i]!, p[i + 1]!);
    g.stroke();
  }
}
export function paintStroke(
  pads: StrokePads,
  s: HandStroke,
  m: Mat,
  scale: number,
  ink: Ink,
): void {
  /* 自己畫的線不再扭，才會畫在手指的位置 */
  warp = { amp: 0, size: 1, seed: 1 };
  const pts = pairs(s.p);
  const one =
    pts.length < 3 && pts.every(([x, y]) => Math.hypot(x - pts[0]![0], y - pts[0]![1]) < 1);
  const d = one
    ? `M${pts[0]![0]} ${pts[0]![1]}L${pts[0]![0] + 0.5} ${pts[0]![1]}`
    : smooth(pts, s.b === 'shape' && pts.length > 2);
  const w = Math.max(0.8, s.w * scale);
  const line: Pad = { out: pads.line, layer: pads.layer, w: pads.w, h: pads.h };
  const color: Pad = { ...line, out: pads.color };
  if (s.b === 'crayon' || s.b === 'chalk') {
    const soft = s.b === 'chalk' ? { ...ink, rough: ink.rough * 0.6 } : ink;
    strokeLine(line, d, m, w, s.c, soft, ink.seed);
    return;
  }
  if (s.b === 'shape') {
    if (pts.length > 2)
      drawArea(color, { t: 'area', d, fill: s.c }, m, { ...ink, pen: w }, ink.seed);
    return;
  }
  const runs = runsOf(d, m, Math.max(1.5, w * 0.12));
  if (s.b === 'erase') {
    for (const g of [pads.color, pads.line]) {
      g.save();
      g.globalCompositeOperation = 'destination-out';
      g.strokeStyle = '#000';
      broad(g, runs, w);
      g.restore();
    }
    return;
  }
  const b = boxOf(runs, w * 0.7 + 4 * ink.grain, pads.w, pads.h);
  if (!b.w || !b.h) return;
  begin(color, b);
  const g = color.layer;
  g.strokeStyle = s.c;
  broad(g, runs, w * 0.94);
  /* 邊緣加一點凹凸，不像用尺畫的 */
  const rand = createRandom(ink.seed);
  g.fillStyle = s.c;
  g.beginPath();
  for (const { p } of runs)
    for (let i = 2; i < p.length; i += 2) {
      const [x, y] = [p[i]!, p[i + 1]!];
      const [tx, ty] = [x - p[i - 2]!, y - p[i - 1]!];
      const n = Math.hypot(tx, ty) || 1;
      const side = rand.next() < 0.5 ? -1 : 1;
      const r = w * (0.08 + rand.next() * 0.14);
      const off = side * (w * 0.5 - r * (0.75 + rand.next() * 0.35));
      const [cx, cy] = [x - (ty / n) * off, y + (tx / n) * off];
      g.moveTo(cx + r, cy);
      g.arc(cx, cy, r, 0, Math.PI * 2);
    }
  g.fill();
  if (s.b === 'wash') {
    g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = ink.wash;
    patternFill(g, getTiles().light, ink.grain * 1.6, b, ink.seed);
    patternFill(g, getTiles().deep, ink.grain * 1.6, b, ink.seed + 5);
    g.globalAlpha = 1;
    stamp(color, b, 0.92);
  } else {
    tooth(g, b, ink, ink.seed, 1.2);
    stamp(color, b, 0.7);
  }
}

/* ---------- 紙與字 ---------- */

/** 紙的深淺（畫在現在的合成方式上，座標是 px） */
export function paperTexture(g: Ctx, k: number, w: number, h: number, amount: number): void {
  if (amount <= 0) return;
  const box = { x: 0, y: 0, w, h };
  g.globalAlpha = Math.min(1, amount);
  patternFill(g, getTiles().light, k * 2, box, 3);
  g.globalAlpha = Math.min(1, amount) * 0.35;
  patternFill(g, getTiles().deep, k * 2, box, 9);
  g.globalAlpha = 1;
}
let grainField: Float32Array | null = null;
/** 把字的邊緣磨成蠟筆的樣子：先暈開一點，再用雜訊決定留不留 */
export function roughText(c: Canvas, ink: Ink): void {
  if (ink.rough <= 0) return;
  const [w, h] = [c.width, c.height];
  const soft = newCanvas(w, h);
  const s = ctxOf(soft);
  const far = w + 50;
  s.shadowColor = '#000';
  s.shadowBlur = 3.4 * ink.grain;
  s.shadowOffsetX = far;
  s.drawImage(c, -far, 0);
  const a = s.getImageData(0, 0, w, h).data;
  const g = ctxOf(c);
  const img = g.getImageData(0, 0, w, h);
  /* 顏色只有一種：從最實的一點拿 */
  let best = 0;
  for (let i = 3; i < img.data.length; i += 4) if (img.data[i]! > img.data[best + 3]!) best = i - 3;
  const [r, gr, b] = [img.data[best]!, img.data[best + 1]!, img.data[best + 2]!];
  grainField ??= field(4, 21);
  const q = 1 / Math.max(0.5, ink.grain);
  const amp = 0.75 * ink.rough;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (!a[i + 3]) {
        img.data[i + 3] = 0;
        continue;
      }
      const n =
        grainField[
          ((((y + ink.seed * 3) * q) | 0) % TILE) * TILE + ((((x + ink.seed * 5) * q) | 0) % TILE)
        ]!;
      const v = a[i + 3]! / 255 + (n - 0.5) * amp;
      img.data[i] = r;
      img.data[i + 1] = gr;
      img.data[i + 2] = b;
      img.data[i + 3] = Math.max(0, Math.min(1, (v - 0.42) * 5)) * 255;
    }
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.putImageData(img, 0, 0);
}
