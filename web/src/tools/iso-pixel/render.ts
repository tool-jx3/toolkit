/** 場景 → 每個像素打到什麼 → 上色、影子、描邊、燈光。會動的水另外記下來，由 frame.ts 每一格畫 */
import { Builder, type Fire, type Lamp, paint } from './build';
import type { Cell, Ground, Item } from './grid';
import { type Face, hash, type Paint, type Rgb, rampOf, rgbOf, texture, tone } from './paint';
import { castShadow, facing, inShadow, type Part, project, RISE, TILE, trace } from './ray';
import { type Season, THING } from './things';

export interface SceneInput {
  w: number;
  h: number;
  cells: readonly Cell[];
  items: readonly Item[];
  season: Season;
  time: 'day' | 'dusk' | 'night';
  outline: boolean;
  grid: boolean;
  base: number;
}
export interface WaterPixels {
  /** 第幾個像素 */
  at: Int32Array;
  /** 0 水面、1 往下流的 */
  kind: Uint8Array;
  /** 離岸多遠（格，最多 3） */
  shore: Float32Array;
  /** 瀑布：沿著寬的位置、離底下多高（格） */
  u: Float32Array;
  v: Float32Array;
  /** 這一點的光（0～255，128＝原本的顏色） */
  light: Uint8Array;
}
export interface Rendered {
  width: number;
  height: number;
  left: number;
  top: number;
  rgba: Uint8ClampedArray;
  /** 這個像素是哪一格（-1＝空的） */
  pick: Int16Array;
  depth: Float32Array;
  water: WaterPixels;
  fires: (Fire & { px: number; py: number })[];
}
const mod1 = (v: number) => v - Math.floor(v);
export const STEP = 0.5;
const DIP = 0.16;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bayer = (x: number, y: number): number => (BAYER[(y & 3) * 4 + (x & 3)]! + 0.5) / 16;

const GRASS: Record<Season, [string, string]> = {
  spring: ['#93b75c', '#f0c2d0'],
  summer: ['#7ba650', '#f2e6a0'],
  autumn: ['#b3a254', '#d0803c'],
  winter: ['#e6eef2', '#ffffff'],
};
export function groundPaint(g: Ground, season: Season): Paint {
  switch (g) {
    case 'grass':
      return season === 'winter'
        ? paint('#e6eef2', 'snow')
        : paint(GRASS[season][0], 'grass', GRASS[season][1]);
    case 'dirt':
      return paint('#a67c55', 'dirt');
    case 'path':
      return paint('#c7a676', 'dirt');
    case 'cobble':
      return paint('#a9a39c', 'cobble');
    case 'sand':
      return paint('#e6cb94', 'sand');
    case 'snow':
      return paint('#e6eef2', 'snow');
    case 'ice':
      return paint('#a9d3e2', 'ice');
    case 'stone':
      return paint('#a39d98', 'slab');
    case 'planks':
      return paint('#b07f50', 'planks');
    case 'tiles':
      return paint('#e6dcc6', 'tiles', '#8fb0a8');
    case 'marble':
      return paint('#dcd6cc', 'tiles', '#b8b2ae');
    case 'tatami':
      return paint('#c9bd7c', 'mat');
    case 'road':
      return paint('#6d6f7a', 'road');
    case 'lava':
      return paint('#4a3338', 'lava', '#ff8a2a');
    default:
      return paint('#4f93a8', 'water');
  }
}
const under = (g: Ground): Paint =>
  g === 'sand'
    ? paint('#d0ac74', 'dirt')
    : g === 'planks' || g === 'tatami' || g === 'tiles' || g === 'marble'
      ? paint('#7a5a44', 'stone')
      : g === 'lava' || g === 'stone' || g === 'cobble' || g === 'road'
        ? paint('#847c78', 'stone')
        : paint('#8f6848', 'dirt');
export const surface = (c: Cell): number =>
  c.z * STEP - (c.g === 'water' || c.g === 'lava' ? DIP : 0);
const BOOKS = ['#b0503f', '#4f7f9a', '#6a9a5c', '#c99a3a', '#8a5a9a', '#e0d3b0', '#3f5a6a'].map(
  rampOf,
);
const DAYGLASS = rampOf('#a5cad2');
const AMBIENT = { day: [1, 1, 1], dusk: [0.93, 0.7, 0.66], night: [0.44, 0.48, 0.72] } as const;

export function build(s: SceneInput): { parts: Part[]; lamps: Lamp[]; fires: Fire[]; top: number } {
  const parts: Part[] = [];
  const lamps: Lamp[] = [];
  const fires: Fire[] = [];
  let top = 1;
  const low = -s.base * STEP - 0.1;
  s.cells.forEach((c, i) => {
    if (c.g === 'none') return;
    const x = i % s.w;
    const y = Math.floor(i / s.w);
    const z = surface(c);
    top = Math.max(top, z);
    const p = groundPaint(c.g, s.season);
    const wet = c.g === 'water';
    const mid = wet ? low : Math.max(low, z - 0.2);
    parts.push({
      prim: { t: 'box', a: [x, y, mid, x + 1, y + 1, z] },
      paint: p,
      id: 0,
      cell: i,
      flat: wet,
    });
    if (mid > low)
      parts.push({
        prim: { t: 'box', a: [x, y, low, x + 1, y + 1, mid] },
        paint: under(c.g),
        id: 0,
        cell: i,
      });
    if (c.g === 'lava' && (x + y) % 2 === 0)
      lamps.push({ x: x + 0.5, y: y + 0.5, z: z + 0.2, r: 2, color: '#ff7a2a' });
  });
  s.items.forEach((it, k) => {
    const t = THING[it.k];
    const cell = it.y * s.w + it.x;
    const under1 = s.cells[cell];
    if (!under1) return;
    let z = 0;
    const [w, h] = it.r % 2 ? [t.h, t.w] : [t.w, t.h];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const c = s.cells[cell + x + y * s.w];
        if (c) z = Math.max(z, c.g === 'none' ? 0 : surface(c));
      }
    /* 橋和棧橋和岸一樣高 */
    if ((it.k === 'bridge' || it.k === 'pier') && under1.g === 'water') z += DIP - 0.06;
    const from = parts.length;
    const b = new Builder(
      parts,
      lamps,
      fires,
      k + 1,
      cell,
      it.x,
      it.y,
      z,
      t.w,
      t.h,
      it.r,
      it.c,
      (n) => hash(it.x * 31 + n * 7, it.y * 17 + n, 211),
    );
    t.build(b, t.colors?.[it.c] ?? t.colors?.[0] ?? '#ffffff', s.season);
    for (let j = from; j < parts.length; j++) top = Math.max(top, parts[j]!.prim.a[5]!);
  });
  return { parts, lamps, fires, top };
}

export function render(s: SceneInput): Rendered {
  const { parts, lamps, fires, top } = build(s);
  const low = -s.base * STEP - 0.1;
  /* 上面留到最高的東西，再多一點給煙；取整數，擺東西時圖不會一直變大小 */
  const rise =
    parts.reduce(
      (m, { prim: { a } }) => Math.max(m, a[5]! * RISE - (a[0]! + a[1]!) * (TILE / 4)),
      0,
    ) + (fires.some((q) => q.kind === 'smoke') ? 34 : 18);
  const f = trace(parts, s.w, s.h, Math.ceil(rise / 32) * 32, low, (part, px, py, edge, u, v) => {
    if (part.paint.tex !== 'leaf' && part.paint.tex !== 'needle') return false;
    texture(part.paint.tex, 3, u, v, px, py, edge);
    return tone.skip;
  });
  const shadow = castShadow(parts, s.w, s.h, top, low);
  const { width, height } = f;
  const n = width * height;
  const level = new Float32Array(n);
  const swap = new Uint8Array(n);
  const lit = new Uint8Array(n);
  const pick = new Int16Array(n).fill(-1);
  const wet: { at: number; kind: number; shore: number; u: number; v: number }[] = [];
  const cellAt = (x: number, y: number): Cell | undefined =>
    x < 0 || y < 0 || x >= s.w || y >= s.h ? undefined : s.cells[y * s.w + x];
  const posX = (px: number, py: number, t: number) =>
    ((py + 0.5 - f.top) / (TILE / 4) + (px + 0.5 - f.left) / (TILE / 2)) / 2 + 1.25 * t;
  const posY = (px: number, py: number, t: number) =>
    ((py + 0.5 - f.top) / (TILE / 4) - (px + 0.5 - f.left) / (TILE / 2)) / 2 + 1.25 * t;
  for (let py = 0, i = 0; py < height; py++)
    for (let px = 0; px < width; px++, i++) {
      const k = f.part[i]!;
      if (k < 0) continue;
      const part = parts[k]!;
      const z = f.depth[i]!;
      const x = posX(px, py, z);
      const y = posY(px, py, z);
      const face = f.face[i] as Face;
      const p = part.paint;
      pick[i] = part.cell;
      const face2 = facing(f.nx[i]!, f.ny[i]!, f.nz[i]!);
      const dark = inShadow(shadow, x + f.nx[i]! * 0.05, y + f.ny[i]! * 0.05, z + f.nz[i]! * 0.02);
      const u = face === 0 ? x : face === 1 ? y : face === 2 ? x : (x - y) / Math.SQRT2;
      const v = face === 0 ? y : z;
      texture(p.tex, face, u, v + 20, px, py, f.edge[i]!);
      let l = dark ? 1.55 + face2 * 0.75 : 1.7 + face2 * 2.05;
      l += tone.add * (dark ? 0.75 : 1);
      if (face === 3) l += (bayer(px, py) - 0.5) * 0.55;
      if (p.tex === 'water') {
        const cx = part.cell % s.w;
        const cy = Math.floor(part.cell / s.w);
        if (face === 0) {
          let shore = 3;
          const me = s.cells[part.cell]!;
          for (let j = -2; j <= 2; j++)
            for (let q = -2; q <= 2; q++) {
              const c = cellAt(cx + q, cy + j);
              if (!c || c.g === 'none' || (c.g === 'water' && c.z <= me.z)) continue;
              const ax = Math.max(cx + q - x, 0, x - cx - q - 1);
              const ay = Math.max(cy + j - y, 0, y - cy - j - 1);
              shore = Math.min(shore, Math.hypot(ax, ay));
            }
          wet.push({ at: i, kind: 0, shore, u: x, v: y });
        } else {
          const next = cellAt(cx + (face === 1 ? 1 : 0), cy + (face === 2 ? 1 : 0));
          if (next && next.g !== 'none')
            wet.push({ at: i, kind: 1, shore: 0, u, v: z - surface(next) });
        }
        l = dark ? 2.2 : 3;
        if (face !== 0) l = face === 2 ? 2.1 : 1.3;
      }
      const line =
        s.grid &&
        part.id === 0 &&
        face === 0 &&
        Math.min(mod1(x), 1 - mod1(x), mod1(y), 1 - mod1(y)) < 0.036;
      if (line) l -= 1;
      swap[i] = tone.swap ? 1 : 0;
      lit[i] = p.glow || tone.lit ? 1 : 0;
      if (lit[i]) l = Math.max(l, p.tex === 'window' ? 3.2 + tone.add : 3.4 + tone.add * 0.8);
      level[i] = l;
    }
  const idOf = (i: number) => (f.part[i]! < 0 ? -1 : parts[f.part[i]!]!.id);
  const rgba = new Uint8ClampedArray(n * 4);
  const col = new Float32Array(n * 3);
  const wetAt = new Int32Array(n).fill(-1);
  wet.forEach((w, k) => {
    wetAt[w.at] = k;
  });
  for (let py = 0, i = 0; py < height; py++)
    for (let px = 0; px < width; px++, i++) {
      const k = f.part[i]!;
      if (k < 0) continue;
      const p = parts[k]!.paint;
      const id = parts[k]!.id;
      const z = f.depth[i]!;
      let l = level[i]!;
      let edge = 0;
      const look = (j: number, inside: boolean, below: boolean) => {
        const other = inside ? idOf(j) : -1;
        const gap = inside && f.part[j]! >= 0 ? z - f.depth[j]! : 9;
        if (other !== id) {
          if (gap > 0.1 && (id > 0 || other < 0)) edge = Math.max(edge, id > 0 ? 2 : 1);
        } else if (id > 0 && gap > 0.32) edge = Math.max(edge, 1);
        else if (below && f.face[i] === 0 && f.face[j] !== 0 && gap < 0.3 && gap > -0.3) edge = -1;
        else if (id === 0 && below && f.face[i] === 0 && gap > 0.3) edge = -1;
      };
      look(i - 1, px > 0, false);
      look(i + 1, px < width - 1, false);
      look(i - width, py > 0, false);
      look(i + width, py < height - 1, true);
      if (wetAt[i]! < 0) {
        if (edge < 0) l += 0.9;
        else if (edge && s.outline && !lit[i])
          l = p.bare ? l - 1.3 : edge === 2 ? 0 : Math.min(l - 1, 1);
      }
      const step = Math.max(0, Math.min(6, Math.round(l)));
      let ramp = swap[i] ? p.other : p.ramp;
      if (p.tex === 'books' && swap[i])
        ramp =
          BOOKS[
            Math.floor(
              hash(
                Math.floor((f.face[i] === 1 ? posY(px, py, z) : posX(px, py, z)) * 11),
                Math.floor((z + 20) * 3),
                223,
              ) * BOOKS.length,
            )
          ]!;
      if (p.tex === 'window' && s.time === 'day') ramp = DAYGLASS;
      const c = ramp[step]!;
      col[i * 3] = c[0];
      col[i * 3 + 1] = c[1];
      col[i * 3 + 2] = c[2];
      rgba[i * 4 + 3] = 255;
    }
  /* 一天的時間：整片變暗，燈照到的地方亮回來 */
  const amb = AMBIENT[s.time];
  const light = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    light[i * 3] = amb[0];
    light[i * 3 + 1] = amb[1];
    light[i * 3 + 2] = amb[2];
  }
  if (s.time !== 'day') {
    const strong = s.time === 'night' ? 1 : 0.45;
    for (const q of lamps) {
      const c = rgbOf(q.color).map((v) => v / 255) as unknown as Rgb;
      const at = project(f, q.x, q.y, q.z);
      const rx = q.r * TILE;
      const ry = q.r * (TILE / 2 + 12);
      for (let py = Math.max(0, Math.floor(at.y - ry)); py < Math.min(height, at.y + ry); py++)
        for (let px = Math.max(0, Math.floor(at.x - rx)); px < Math.min(width, at.x + rx); px++) {
          const i = py * width + px;
          if (f.part[i]! < 0) continue;
          const z = f.depth[i]!;
          const dx = posX(px, py, z) - q.x;
          const dy = posY(px, py, z) - q.y;
          const dz = z - q.z;
          const d = Math.sqrt(dx * dx + dy * dy + dz * dz) / q.r;
          if (d >= 1) continue;
          /* 背對燈的那面比較暗 */
          const turn = (-dx * f.nx[i]! - dy * f.ny[i]! - dz * f.nz[i]!) / (d * q.r + 0.001);
          const raw = (1 - d) ** 1.25 * (0.62 + 0.38 * Math.max(-0.7, turn));
          const g = (Math.floor(raw * 6 + bayer(px, py)) / 6) * strong * 1.15;
          for (let k = 0; k < 3; k++) light[i * 3 + k]! += c[k]! * g;
        }
    }
  }
  for (let i = 0; i < n; i++) {
    if (f.part[i]! < 0) continue;
    for (let k = 0; k < 3; k++) {
      const raw = lit[i] && s.time !== 'day' ? 1.06 : Math.min(1.22, light[i * 3 + k]!);
      rgba[i * 4 + k] = col[i * 3 + k]! * raw;
    }
  }
  const water: WaterPixels = {
    at: Int32Array.from(wet, (w) => w.at),
    kind: Uint8Array.from(wet, (w) => w.kind),
    shore: Float32Array.from(wet, (w) => w.shore),
    u: Float32Array.from(wet, (w) => w.u),
    v: Float32Array.from(wet, (w) => w.v),
    light: new Uint8Array(wet.length * 3),
  };
  wet.forEach((w, j) => {
    const shade =
      level[w.at]! < 2.6 && w.kind === 0 ? 0.8 : w.kind === 1 && f.face[w.at] === 1 ? 0.86 : 1;
    for (let k = 0; k < 3; k++)
      water.light[j * 3 + k] = Math.min(255, Math.min(1.25, light[w.at * 3 + k]!) * shade * 128);
  });
  return {
    width,
    height,
    left: f.left,
    top: f.top,
    rgba,
    pick,
    depth: f.depth,
    water,
    fires: fires.map((q) => {
      const p = project(f, q.x, q.y, q.z);
      return { ...q, px: Math.round(p.x), py: Math.round(p.y) };
    }),
  };
}
