/**
 * 地形的高度（規格 3.1、3.2）：照種類產生、流水侵蝕、照順序套上每一筆雕刻。純函式與型別陣列，不碰畫面。
 *
 * 座標：x、z 都是 0～1（左到右、後到前），高度 0～1。格點 SIDE × SIDE。
 */
import { createRandom } from '@/core/timeline';
import { gradientNoise, layered, mix, ridged, smooth } from './noise';

/** 每邊幾格 */
export const CELLS = 176;
/** 每邊幾個格點 */
export const SIDE = CELLS + 1;

export const FORMS = [
  'valley',
  'coast',
  'island',
  'isles',
  'canyon',
  'alpine',
  'dunes',
  'volcano',
  'lake',
  'delta',
  'mesa',
  'crater',
  'plain',
  'flat',
] as const;
export type Form = (typeof FORMS)[number];

/** 換地形時一起換的水面高度（%） */
export const FORM_SEA: Record<Form, number> = {
  valley: 22,
  coast: 30,
  island: 26,
  isles: 34,
  canyon: 14,
  alpine: 12,
  dunes: 0,
  volcano: 22,
  lake: 30,
  delta: 27,
  mesa: 10,
  crater: 20,
  plain: 14,
  flat: 0,
};

export interface LandSettings {
  form: Form;
  seed: number;
  /** 起伏（%）：100 是原本的高度 */
  relief: number;
  /** 粗糙（%） */
  rough: number;
  /** 侵蝕（%） */
  erosion: number;
}

export const BRUSHES = ['up', 'down', 'flat', 'soft', 'rugged', 'road', 'forest', 'clear'] as const;
export type Brush = (typeof BRUSHES)[number];
/** 會改到高度的筆（其他的只改路、樹林） */
export const SHAPES_LAND: ReadonlySet<Brush> = new Set(['up', 'down', 'flat', 'soft', 'rugged']);

export interface Stroke {
  brush: Brush;
  /** 半徑（千分之幾的邊長） */
  size: number;
  /** 力道（%） */
  power: number;
  /** 邊緣柔和（%） */
  soft: number;
  /** x, z, x, z…（0～1000 的整數） */
  path: number[];
}

export interface Land {
  height: Float32Array;
  /** 路 0～1 */
  road: Float32Array;
  /** 樹林：＞0 種樹、＜0 清空 */
  grove: Float32Array;
}

const index = (ix: number, iz: number) => iz * SIDE + ix;

/** 雙線性取樣；超出邊界時取邊上的值 */
export function sampleGrid(grid: Float32Array, x: number, z: number): number {
  const gx = Math.min(CELLS - 1e-4, Math.max(0, x * CELLS));
  const gz = Math.min(CELLS - 1e-4, Math.max(0, z * CELLS));
  const ix = Math.floor(gx);
  const iz = Math.floor(gz);
  const fx = gx - ix;
  const fz = gz - iz;
  const i = index(ix, iz);
  const a = grid[i] + (grid[i + 1] - grid[i]) * fx;
  const b = grid[i + SIDE] + (grid[i + SIDE + 1] - grid[i + SIDE]) * fx;
  return a + (b - a) * fz;
}

/* ---------- 產生 ---------- */

/** 各種地形在 (x, z) 的高度，還沒加起伏與細節 */
function shapeOf(form: Form, seed: number): (x: number, z: number) => number {
  const noise = gradientNoise(seed);
  const warp = gradientNoise(seed + 71);
  const random = createRandom(seed + 5).next;
  const turn = random() * Math.PI * 2;
  const flip = random() < 0.5 ? -1 : 1;
  const px = random() * 40;
  const pz = random() * 40;
  const n = (x: number, z: number, f: number, o = 4) => layered(noise, x * f + px, z * f + pz, o);
  const ridge = (x: number, z: number, f: number, o = 4) =>
    ridged(noise, x * f + pz, z * f + px, o);
  /** 彎來彎去的河：離河道中線的距離 */
  const river = (x: number, z: number, sway: number) => {
    const u = flip > 0 ? x : z;
    const v = flip > 0 ? z : x;
    const line =
      0.5 +
      Math.sin(v * 5.2 + turn) * sway +
      Math.sin(v * 11 + turn * 2.3) * sway * 0.32 +
      warp(v * 2.4, seed * 0.13) * sway * 0.5;
    return Math.abs(u - line);
  };
  const away = (x: number, z: number, cx = 0.5, cz = 0.5) => Math.hypot(x - cx, z - cz);
  /** 朝某個方向慢慢變高 0～1 */
  const slope = (x: number, z: number) =>
    0.5 + (x - 0.5) * Math.cos(turn) * 0.8 + (z - 0.5) * Math.sin(turn) * 0.8;

  switch (form) {
    case 'valley':
      return (x, z) => {
        const d = river(x, z, 0.15);
        const wall = smooth(0.05, 0.36, d + n(x, z, 5, 3) * 0.05);
        return 0.12 + wall * (0.4 + n(x, z, 2.2) * 0.22 + ridge(x, z, 2.6) * 0.22);
      };
    case 'coast':
      return (x, z) => {
        const s = slope(x, z) + n(x, z, 2.4) * 0.17;
        const cliff = smooth(0.42, 0.52, s);
        return (
          0.08 +
          smooth(0.1, 0.45, s) * 0.13 +
          cliff * (0.26 + n(x, z, 2.8) * 0.12) +
          smooth(0.5, 1, s) * 0.3
        );
      };
    case 'island':
      return (x, z) => {
        const d = away(x, z) + n(x, z, 2.6) * 0.12;
        const land = 1 - smooth(0.16, 0.44, d);
        return (
          0.06 +
          land * (0.34 + ridge(x, z, 3) * 0.34) +
          (1 - smooth(0, 0.2, d)) * (0.18 + n(x, z, 4) * 0.08)
        );
      };
    case 'isles':
      return (x, z) => {
        const v = n(x, z, 3.4, 5) * 0.5 + 0.5;
        const edge = 1 - smooth(0.4, 0.62, away(x, z));
        return 0.1 + smooth(0.42, 0.85, v * (0.7 + edge * 0.35)) * 0.72;
      };
    case 'canyon':
      return (x, z) => {
        const d = river(x, z, 0.17);
        const side = Math.abs(warp(x * 3 + 9, z * 3)) * 0.4;
        const cut = Math.min(d, side + 0.05) + n(x, z, 6, 3) * 0.022;
        const steps = smooth(0.035, 0.09, cut) * 0.32 + smooth(0.11, 0.17, cut) * 0.26;
        return 0.09 + steps + smooth(0.2, 0.34, cut) * 0.16 + n(x, z, 2.5) * 0.06;
      };
    case 'alpine':
      return (x, z) => {
        const r = ridge(x, z, 2.1, 5);
        const dome = 1 - smooth(0.15, 0.7, away(x, z));
        return 0.1 + r * (0.38 + dome * 0.52) + dome * 0.1;
      };
    case 'dunes':
      return (x, z) => {
        const c = Math.cos(turn);
        const s = Math.sin(turn);
        const u = x * c + z * s + warp(x * 2.2, z * 2.2) * 0.12;
        const v = (u * 5.5 + warp(x * 1.7 + 4, z * 1.7) * 0.6) % 1;
        const t = v < 0 ? v + 1 : v;
        const wave = t < 0.72 ? smooth(0, 0.72, t) : 1 - smooth(0.72, 1, t);
        return 0.16 + wave * (0.16 + n(x, z, 2) * 0.09) + n(x, z, 1.6, 2) * 0.1;
      };
    case 'volcano':
      return (x, z) => {
        const d = away(x, z) * (1 + n(x, z, 3) * 0.16);
        const cone = Math.max(0, 1 - d / 0.52) ** 1.55;
        const hole = 1 - smooth(0.045, 0.115, d);
        return 0.08 + cone * 0.98 - hole * 0.44 + ridge(x, z, 5, 3) * 0.1 * smooth(0.08, 0.3, d);
      };
    case 'lake':
      return (x, z) => {
        const d = away(x, z) + n(x, z, 2.7) * 0.13;
        const isle = 1 - smooth(0.02, 0.075, away(x, z, 0.5 + 0.09 * flip, 0.46));
        return (
          0.1 +
          smooth(0.16, 0.36, d) * 0.3 +
          smooth(0.32, 0.66, d) * (0.24 + ridge(x, z, 2.8) * 0.3) +
          isle * 0.32
        );
      };
    case 'delta':
      return (x, z) => {
        const web = Math.abs(n(x + n(x, z, 2, 2) * 0.12, z, 2.7, 3));
        const land = smooth(0.03, 0.12, web);
        return 0.19 + land * (0.13 + n(x, z, 3) * 0.05) + smooth(0.55, 1.05, slope(x, z)) * 0.22;
      };
    case 'mesa':
      return (x, z) => {
        const v = n(x, z, 2.5, 4) * 0.5 + 0.5 + n(x, z, 8, 2) * 0.02;
        return (
          0.14 +
          smooth(0.5, 0.535, v) * 0.27 +
          smooth(0.6, 0.63, v) * 0.21 +
          smooth(0.71, 0.735, v) * 0.13 +
          n(x, z, 3) * 0.05
        );
      };
    case 'crater':
      return (x, z) => {
        const d = away(x, z) + n(x, z, 3) * 0.045;
        const rim = Math.exp(-(((d - 0.27) / 0.06) ** 2));
        const peak = Math.exp(-((d / 0.05) ** 2)) * 0.22;
        return 0.34 - (1 - smooth(0.08, 0.25, d)) * 0.22 + rim * 0.34 + peak + n(x, z, 4) * 0.06;
      };
    case 'plain':
      return (x, z) =>
        0.24 + n(x, z, 1.9) * 0.1 - (1 - smooth(0.012, 0.05, river(x, z, 0.2))) * 0.14;
    default:
      return () => 0.25;
  }
}

/** 水滴往低處流，帶走土、在平緩處放下（一滴一滴照固定的順序，結果固定） */
function erode(height: Float32Array, amount: number, seed: number): void {
  const drops = Math.round(CELLS * CELLS * 0.55 * amount);
  const random = createRandom(seed + 991).next;
  const inertia = 0.25;
  for (let n = 0; n < drops; n++) {
    let x = random() * (CELLS - 1);
    let z = random() * (CELLS - 1);
    let dx = 0;
    let dz = 0;
    let speed = 1;
    let water = 1;
    let soil = 0;
    for (let life = 0; life < 34; life++) {
      const ix = Math.floor(x);
      const iz = Math.floor(z);
      const fx = x - ix;
      const fz = z - iz;
      const i = index(ix, iz);
      const a = height[i];
      const b = height[i + 1];
      const c = height[i + SIDE];
      const d = height[i + SIDE + 1];
      const gx = (b - a) * (1 - fz) + (d - c) * fz;
      const gz = (c - a) * (1 - fx) + (d - b) * fx;
      dx = dx * inertia - gx * (1 - inertia);
      dz = dz * inertia - gz * (1 - inertia);
      const len = Math.hypot(dx, dz);
      if (len < 1e-7) break;
      dx /= len;
      dz /= len;
      const nx = x + dx;
      const nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= CELLS || nz >= CELLS) break;
      const here = mix(mix(a, b, fx), mix(c, d, fx), fz);
      const j = index(Math.floor(nx), Math.floor(nz));
      const ux = nx - Math.floor(nx);
      const uz = nz - Math.floor(nz);
      const next = mix(
        mix(height[j], height[j + 1], ux),
        mix(height[j + SIDE], height[j + SIDE + 1], ux),
        uz,
      );
      const fall = here - next;
      const carry = Math.max(fall, 0.0006) * speed * water * 7;
      const w = [(1 - fx) * (1 - fz), fx * (1 - fz), (1 - fx) * fz, fx * fz];
      if (soil > carry || fall < 0) {
        const drop = fall < 0 ? Math.min(soil, -fall) : (soil - carry) * 0.25;
        soil -= drop;
        height[i] += drop * w[0];
        height[i + 1] += drop * w[1];
        height[i + SIDE] += drop * w[2];
        height[i + SIDE + 1] += drop * w[3];
      } else {
        const dig = Math.min((carry - soil) * 0.3, fall);
        soil += dig;
        height[i] -= dig * w[0];
        height[i + 1] -= dig * w[1];
        height[i + SIDE] -= dig * w[2];
        height[i + SIDE + 1] -= dig * w[3];
      }
      speed = Math.sqrt(Math.max(0.01, speed * speed + fall * 9));
      water *= 0.965;
      x = nx;
      z = nz;
    }
  }
}

/** 照設定產生的高度（還沒有雕刻） */
export function generateHeight(s: LandSettings): Float32Array {
  const out = new Float32Array(SIDE * SIDE);
  const shape = shapeOf(s.form, s.seed);
  const detail = gradientNoise(s.seed + 303);
  const relief = s.relief / 100;
  const rough = s.form === 'flat' ? 0 : (s.rough / 100) * 0.11;
  /* 起伏是以低處為準放大：水邊的高度不太動 */
  const pivot = 0.2;
  for (let iz = 0; iz < SIDE; iz++)
    for (let ix = 0; ix < SIDE; ix++) {
      const x = ix / CELLS;
      const z = iz / CELLS;
      let h = pivot + (shape(x, z) - pivot) * relief;
      h += layered(detail, x * 9, z * 9, 4, 0.55) * rough * (0.35 + h);
      out[index(ix, iz)] = h;
    }
  if (s.erosion > 0 && s.form !== 'flat') erode(out, s.erosion / 100, s.seed);
  for (let i = 0; i < out.length; i++) out[i] = Math.min(1, Math.max(0, out[i]));
  return out;
}

export const freshLand = (height: Float32Array): Land => ({
  height: height.slice(),
  road: new Float32Array(height.length),
  grove: new Float32Array(height.length),
});

/* ---------- 雕刻 ---------- */

/** 改到的範圍（格點，含頭尾） */
export interface Dirty {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
}
export const joinDirty = (a: Dirty | null, b: Dirty | null): Dirty | null =>
  a && b
    ? {
        x0: Math.min(a.x0, b.x0),
        z0: Math.min(a.z0, b.z0),
        x1: Math.max(a.x1, b.x1),
        z1: Math.max(a.z1, b.z1),
      }
    : (a ?? b);

/** 這一筆固定不變的東西：整平的高度（下筆那一點）、崎嶇的雜訊 */
export interface BrushState {
  level: number;
}
const ruggedNoise = gradientNoise(4242);

/** 蓋一下筆刷（(x, z) 是 0～1）。同樣的順序蓋，結果一定一樣 */
export function dab(land: Land, s: Stroke, x: number, z: number, state: BrushState): Dirty | null {
  const radius = Math.max(0.8, (s.size / 1000) * CELLS);
  const cx = x * CELLS;
  const cz = z * CELLS;
  const box: Dirty = {
    x0: Math.max(0, Math.ceil(cx - radius)),
    z0: Math.max(0, Math.ceil(cz - radius)),
    x1: Math.min(CELLS, Math.floor(cx + radius)),
    z1: Math.min(CELLS, Math.floor(cz + radius)),
  };
  if (box.x0 > box.x1 || box.z0 > box.z1) return null;
  const { height, road, grove } = land;
  const core = 1 - s.soft / 100;
  const power = s.power / 100;
  const before = s.brush === 'soft' ? height.slice() : height;
  for (let iz = box.z0; iz <= box.z1; iz++)
    for (let ix = box.x0; ix <= box.x1; ix++) {
      const d = Math.hypot(ix - cx, iz - cz) / radius;
      if (d >= 1) continue;
      const w = 1 - smooth(core * 0.92, 1, d);
      const i = index(ix, iz);
      let h = height[i];
      switch (s.brush) {
        case 'up':
          h += w * power * 0.035;
          break;
        case 'down':
          h -= w * power * 0.035;
          break;
        case 'flat':
          h += (state.level - h) * Math.min(1, w * power * 0.5);
          break;
        case 'soft': {
          let sum = 0;
          let count = 0;
          for (let b = -2; b <= 2; b++)
            for (let a = -2; a <= 2; a++) {
              const jx = ix + a;
              const jz = iz + b;
              if (jx < 0 || jz < 0 || jx > CELLS || jz > CELLS) continue;
              sum += before[index(jx, jz)];
              count++;
            }
          h += (sum / count - h) * Math.min(1, w * power * 0.8);
          break;
        }
        case 'rugged':
          h += layered(ruggedNoise, ix * 0.11, iz * 0.11, 3, 0.6) * w * power * 0.03;
          break;
        case 'road':
          road[i] = Math.min(1, road[i] + w * (0.35 + power * 0.65));
          grove[i] = Math.min(grove[i], -w);
          break;
        case 'forest':
          grove[i] = Math.min(1, Math.max(0, grove[i]) + w * power * 0.5);
          break;
        default:
          grove[i] = Math.min(grove[i], w > 0.35 ? -1 : 0);
          road[i] *= 1 - w;
      }
      height[i] = Math.min(1, Math.max(0, h));
    }
  return box;
}

/** 從頭到尾蓋完一筆 */
export function applyStroke(land: Land, s: Stroke): Dirty | null {
  if (s.path.length < 2) return null;
  const state = brushState(land, s.path[0] / 1000, s.path[1] / 1000);
  let dirty: Dirty | null = null;
  for (let i = 0; i + 1 < s.path.length; i += 2)
    dirty = joinDirty(dirty, dab(land, s, s.path[i] / 1000, s.path[i + 1] / 1000, state));
  return dirty;
}
export const brushState = (land: Land, x: number, z: number): BrushState => ({
  level: sampleGrid(land.height, x, z),
});

/** 從 (x0, z0) 到 (x1, z1) 要蓋在哪些點（不含起點；單位千分之一） */
export function dabsBetween(
  from: readonly [number, number],
  to: readonly [number, number],
  size: number,
): [number, number][] {
  const step = Math.max(3, size * 0.28);
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const n = Math.floor(len / step);
  return Array.from({ length: n }, (_, i) => {
    const t = ((i + 1) * step) / len;
    return [
      Math.round(from[0] + (to[0] - from[0]) * t),
      Math.round(from[1] + (to[1] - from[1]) * t),
    ];
  });
}

/* ---------- 外形 ---------- */

export const OUTLINES = ['square', 'circle', 'hexagon', 'floating'] as const;
export type Outline = (typeof OUTLINES)[number];

/** 外形裡面是正的、邊緣是 0；方塊不用切（null） */
export function outlineMask(outline: Outline, seed: number): Float32Array | null {
  if (outline === 'square') return null;
  const out = new Float32Array(SIDE * SIDE);
  const noise = gradientNoise(seed + 17);
  for (let iz = 0; iz < SIDE; iz++)
    for (let ix = 0; ix < SIDE; ix++) {
      const x = (ix / CELLS) * 2 - 1;
      const z = (iz / CELLS) * 2 - 1;
      const r = Math.hypot(x, z);
      let v: number;
      if (outline === 'circle') v = 0.985 - r;
      else if (outline === 'hexagon') {
        const a = Math.abs(x);
        const b = Math.abs(z);
        v = 0.855 - Math.max(b, a * 0.8660254 + b * 0.5);
      } else {
        const t = Math.atan2(z, x);
        v = 0.86 + layered(noise, Math.cos(t) * 1.7 + 3, Math.sin(t) * 1.7 + 3, 4) * 0.2 - r;
      }
      /* 剛好是 0 的格點會切出沒有面積的三角形 */
      out[index(ix, iz)] = Math.abs(v) < 1e-5 ? 1e-5 : v;
    }
  return out;
}
export const insideMask = (mask: Float32Array | null, x: number, z: number): number =>
  mask ? sampleGrid(mask, x, z) : Math.min(x, 1 - x, z, 1 - z) * 2;
