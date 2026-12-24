/**
 * 把一格一格的地形畫成圖（純計算，回傳像素）：先決定每個像素是哪一種地形（自然的地形邊緣彎彎的），
 * 再照地形上質感、影子與描邊，最後蓋上樹、花、門。
 */
import { LOOK, type Look, type Terrain } from './terrain';

export const STYLES = ['map', 'pixel', 'ink', 'blueprint'] as const;
export type Style = (typeof STYLES)[number];
export interface Drawing {
  width: number;
  height: number;
  /** 每一格是第幾種地形；-1＝還沒長 */
  cells: ArrayLike<number>;
  palette: readonly Terrain[];
  /** 一格幾 px */
  cell: number;
  style: Style;
  /** 花樣的編號 */
  seed: number;
  /** 還沒長的格子的顏色；空字串＝透明 */
  blank: string;
}
type RGB = readonly [number, number, number];
const rgb = (hex: string): RGB => [
  Number.parseInt(hex.slice(1, 3), 16),
  Number.parseInt(hex.slice(3, 5), 16),
  Number.parseInt(hex.slice(5, 7), 16),
];
const blend = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const lum = (c: RGB) => (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255;
/** 0～1，同樣的位置永遠一樣 */
export function noiseAt(x: number, y: number, s: number): number {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function smoothNoise(x: number, y: number, s: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const u = x - x0;
  const v = y - y0;
  const a = u * u * (3 - 2 * u);
  const b = v * v * (3 - 2 * v);
  const top = noiseAt(x0, y0, s) * (1 - a) + noiseAt(x0 + 1, y0, s) * a;
  const low = noiseAt(x0, y0 + 1, s) * (1 - a) + noiseAt(x0 + 1, y0 + 1, s) * a;
  return top * (1 - b) + low * b;
}
/** 底下畫什麼：樹、花、橋、門底下是旁邊的地 */
const OVER: Partial<Record<Look, Look>> = { tree: 'grass', flower: 'grass' };
const PAPER: RGB = [238, 226, 198];
const INK: RGB = [58, 44, 34];
const BLUE: RGB = [28, 62, 110];
const LINE: RGB = [214, 232, 250];

/** 質感：u、v 是以格為單位的位置，回傳明暗的倍率差（-0.3～0.3） */
function grain(look: Look, u: number, v: number, s: number, fine: number): number {
  const fx = u - Math.floor(u);
  const fy = v - Math.floor(v);
  const cx = Math.floor(u);
  const cy = Math.floor(v);
  const speck = (fine - 0.5) * 0.06;
  switch (look) {
    case 'floor': {
      const seam = Math.min(fx, fy, 1 - fx, 1 - fy) < 0.035 ? -0.2 : 0;
      const crack =
        noiseAt(cx, cy, s + 5) > 0.82 &&
        Math.abs(fx - 0.5 + (smoothNoise(v * 5, cx, s) - 0.5)) < 0.03
          ? -0.14
          : 0;
      return speck + seam + crack + (noiseAt(cx, cy, s) - 0.5) * 0.12;
    }
    case 'planks': {
      const row = Math.floor(v * 4);
      const along = u + noiseAt(row, 3, s) * 3;
      const seam = v * 4 - row < 0.1 || (along * 0.5) % 1 < 0.025 ? -0.24 : 0;
      return (
        speck +
        seam +
        (noiseAt(row, Math.floor(along * 0.5), s) - 0.5) * 0.16 +
        (smoothNoise(u * 2, v * 22, s) - 0.5) * 0.12
      );
    }
    case 'bridge':
      return (
        ((u * 4) % 1 < 0.14 ? -0.28 : 0) + (noiseAt(Math.floor(u * 4), cy, s) - 0.5) * 0.14 + speck
      );
    case 'carpet': {
      const k = (Math.floor(u * 8) + Math.floor(v * 8)) % 2;
      return (k ? 0.035 : -0.035) + speck * 0.6;
    }
    case 'pave': {
      const row = Math.floor(v * 2.5);
      const x = u * 2 + (row % 2) * 0.5;
      const seam = v * 2.5 - row < 0.08 || x - Math.floor(x) < 0.06 ? -0.2 : 0;
      return seam + (noiseAt(Math.floor(x), row, s) - 0.5) * 0.18 + speck;
    }
    case 'roof': {
      const row = Math.floor(v * 4);
      const x = u * 4 + (row % 2) * 0.5;
      const down = v * 4 - row;
      return (
        down * 0.18 -
        0.1 +
        (x - Math.floor(x) < 0.12 ? -0.12 : 0) +
        (noiseAt(Math.floor(x), row, s) - 0.5) * 0.16
      );
    }
    case 'crop': {
      const down = (v * 3) % 1;
      return (
        (down < 0.45 ? -0.16 : 0.05) +
        (noiseAt(Math.floor(u * 9), Math.floor(v * 9), s) > 0.7 ? 0.2 : 0)
      );
    }
    case 'water':
    case 'deep': {
      const w = Math.sin((v + smoothNoise(u * 1.3, v * 1.3, s) * 1.6) * 9);
      return (w > 0.93 ? 0.24 : 0) + (smoothNoise(u, v, s + 1) - 0.5) * 0.1;
    }
    case 'lava': {
      const n = Math.abs(smoothNoise(u * 2.2, v * 2.2, s) - 0.5);
      return n < 0.05 ? 0.5 : n > 0.24 ? -0.32 : 0.08;
    }
    case 'ice':
      return Math.abs(smoothNoise(u * 1.4, v * 1.4, s) - 0.5) < 0.012
        ? 0.2
        : (smoothNoise(u, v, s) - 0.5) * 0.12;
    case 'grass':
    case 'tree':
    case 'flower':
      return (
        (smoothNoise(u * 0.7, v * 0.7, s) - 0.5) * 0.2 +
        (smoothNoise(u * 6, v * 6, s) - 0.5) * 0.14 +
        speck
      );
    case 'rock':
      return (
        (smoothNoise(u * 1.7, v * 1.7, s) - 0.5) * 0.34 +
        (smoothNoise(u * 6, v * 6, s) - 0.5) * 0.16
      );
    case 'wall':
      return (noiseAt(Math.floor(u * 3), Math.floor(v * 3), s) - 0.5) * 0.12 + speck;
    case 'snow':
      return (smoothNoise(u * 0.9, v * 0.9, s) - 0.5) * 0.08 + speck * 0.5;
    case 'plain':
    case 'void':
      return 0;
    default:
      return (smoothNoise(u * 1.2, v * 1.2, s) - 0.5) * 0.16 + speck * 1.5;
  }
}

export interface Pixels {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}
export function render(g: Drawing): Pixels {
  const C = Math.max(1, Math.round(g.cell));
  const W = g.width * C;
  const H = g.height * C;
  const data = new Uint8ClampedArray(W * H * 4);
  const looks = g.palette.map((t) => t.look);
  const at = (x: number, y: number) =>
    x < 0 || y < 0 || x >= g.width || y >= g.height ? -1 : g.cells[x + y * g.width]!;
  const put = (i: number, c: RGB, a = 255) => {
    data[i] = c[0];
    data[i + 1] = c[1];
    data[i + 2] = c[2];
    data[i + 3] = a;
  };
  const colors = g.palette.map((t) => rgb(t.color));
  const blank = g.blank ? rgb(g.blank) : null;
  if (g.style === 'pixel' || C < 4) {
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const c = at(Math.floor(x / C), Math.floor(y / C));
        if (c >= 0) put((x + y * W) * 4, colors[c]!);
        else if (blank) put((x + y * W) * 4, blank);
      }
    return { width: W, height: H, data };
  }
  /* 每個像素是哪一種地形（自然的地形：最近四格加權，加一點亂數讓邊彎彎的） */
  const ids = new Int8Array(W * H).fill(-1);
  const soft = looks.map((l) => !LOOK[l].hard);
  for (let y = 0; y < H; y++) {
    const v = (y + 0.5) / C;
    const cy = Math.floor(v);
    for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / C;
      const cx = Math.floor(u);
      const own = at(cx, cy);
      let id = own;
      if (own >= 0 && soft[own]) {
        const wu = u + (smoothNoise(u * 2.6, v * 2.6, g.seed + 11) - 0.5) * 0.55 - 0.5;
        const wv = v + (smoothNoise(u * 2.6, v * 2.6, g.seed + 23) - 0.5) * 0.55 - 0.5;
        const x0 = Math.floor(wu);
        const y0 = Math.floor(wv);
        const fu = wu - x0;
        const fv = wv - y0;
        let best = -1;
        for (let k = 0; k < 4; k++) {
          const a = at(x0 + (k & 1), y0 + (k >> 1));
          const near = a >= 0 && soft[a] ? a : own;
          let sum = 0;
          for (let j = 0; j < 4; j++) {
            const b = at(x0 + (j & 1), y0 + (j >> 1));
            if ((b >= 0 && soft[b] ? b : own) === near)
              sum += (j & 1 ? fu : 1 - fu) * (j >> 1 ? fv : 1 - fv);
          }
          if (sum > best + 1e-6) {
            best = sum;
            id = near;
          }
        }
      }
      ids[x + y * W] = id;
    }
  }
  const grassAt = looks.indexOf('grass');
  /** 樹、花底下的顏色 */
  const ground = g.palette.map((t, i) => {
    const under = OVER[t.look];
    if (!under) return colors[i]!;
    return t.look === 'flower' || grassAt < 0
      ? t.look === 'tree'
        ? blend(colors[i]!, [140, 170, 90], 0.45)
        : colors[i]!
      : colors[grassAt]!;
  });
  const idAt = (x: number, y: number) =>
    x < 0 || y < 0 || x >= W || y >= H ? -2 : ids[x + y * W]!;
  const tall = (id: number) => id >= 0 && LOOK[looks[id]!].tall;
  const wet = (id: number) =>
    id >= 0 && (looks[id] === 'water' || looks[id] === 'deep' || looks[id] === 'lava');
  const kin = (a: number, b: number) =>
    a === b || (a >= 0 && b >= 0 && ground[a] === ground[b] && !LOOK[looks[a]!].hard);
  const shade = Math.max(2, Math.round(C * 0.2));
  const rim = Math.max(1, Math.round(C * 0.06));
  const paper = g.style === 'ink' ? PAPER : BLUE;
  const ink = g.style === 'ink' ? INK : LINE;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const p = x + y * W;
      const id = ids[p]!;
      if (id < 0) {
        if (blank) put(p * 4, blank);
        continue;
      }
      const look = looks[id]!;
      const u = (x + 0.5) / C;
      const v = (y + 0.5) / C;
      const fine = noiseAt(x, y, g.seed);
      if (g.style !== 'map') {
        /* 墨線、藍圖：不同的地形之間畫線，牆與空的畫斜線 */
        let edge = false;
        for (let k = 1; k <= rim && !edge; k++)
          edge =
            !kin(id, idAt(x - k, y)) ||
            !kin(id, idAt(x, y - k)) ||
            (k === 1 && x === W - 1) ||
            (k === 1 && y === H - 1);
        let k = 0;
        if (look === 'void') k = 0.16;
        else if (look === 'wall') k = 0.82;
        else if (look === 'roof') k = (v * 4) % 1 < 0.16 ? 0.6 : 0.12;
        else if (look === 'rock') k = (u + v) % 0.25 < 0.06 ? 0.7 : 0.18;
        else if (wet(id))
          k =
            Math.sin((v + smoothNoise(u, v, g.seed) * 1.2) * 14) > 0.9
              ? 0.6
              : look === 'water'
                ? 0.08
                : 0.2;
        else if (look === 'planks' || look === 'bridge')
          k = ((look === 'planks' ? v : u) * 4) % 1 < 0.1 ? 0.35 : 0;
        else if (look === 'floor') k = Math.min(u % 1, v % 1) < 0.03 ? 0.22 : 0;
        else if (look === 'carpet') k = (u + v) % 0.5 < 0.25 ? 0.12 : 0.04;
        else if (look === 'crop') k = (v * 3) % 1 < 0.2 ? 0.45 : 0;
        else if (look === 'dirt' || look === 'sand') k = fine > 0.985 ? 0.5 : 0;
        else if (look === 'plain' || look === 'pave') k = 0.5 * (1 - lum(colors[id]!));
        if (edge) k = Math.max(k, 0.9);
        put(
          p * 4,
          blend(paper, ink, Math.min(1, k + (fine - 0.5) * (g.style === 'ink' ? 0.05 : 0.02))),
        );
        continue;
      }
      let k = grain(look, u, v, g.seed + id * 31, fine);
      let c = ground[id]!;
      if (tall(id)) {
        /* 上緣亮、下緣是側面 */
        const below = idAt(x, y + shade);
        if (!tall(below) && below !== -2) k -= 0.26;
        else if (idAt(x, y - rim) !== id && idAt(x, y - rim) !== -2) k += 0.2;
        else if (idAt(x - rim, y) !== id && idAt(x - rim, y) !== -2) k += 0.1;
      } else if (look !== 'void' && look !== 'plain') {
        /* 牆、岩石、屋頂投下來的影子 */
        let dark = 0;
        for (let j = 1; j <= 4; j++) {
          const s = Math.round((shade * j) / 3);
          if (tall(idAt(x, y - s)) || tall(idAt(x - s, y))) dark = Math.max(dark, 1 - (j - 1) / 4);
        }
        k -= dark * 0.3;
        if (wet(id)) {
          /* 岸邊一圈亮的 */
          const off = (n: number) =>
            [idAt(x - n, y), idAt(x + n, y), idAt(x, y - n), idAt(x, y + n)].some(
              (o) => o >= 0 && !wet(o),
            );
          if (look !== 'lava') {
            if (off(rim)) c = blend(c, [240, 250, 250], 0.55);
            else if (off(rim * 3)) c = blend(c, [220, 240, 240], 0.18);
          } else if (off(rim * 2)) c = blend(c, [40, 20, 20], 0.55);
        } else if (LOOK[look].hard === false) {
          const o = [idAt(x + 1, y), idAt(x, y + 1)];
          if (o.some((i) => i >= 0 && !kin(i, id) && !wet(i))) k -= 0.12;
        }
      }
      const m = 1 + k;
      const lift = k > 0 ? k * 26 : 0;
      put(p * 4, [c[0] * m + lift, c[1] * m + lift, c[2] * m + lift]);
    }
  stamps(g, C, W, H, data, colors, ids);
  return { width: W, height: H, data };
}

/** 蓋在上面的：樹、花、門、岩石的稜角 */
function stamps(
  g: Drawing,
  C: number,
  W: number,
  H: number,
  data: Uint8ClampedArray,
  colors: readonly RGB[],
  ids: Int8Array,
): void {
  const flat = g.style !== 'map';
  const paper = g.style === 'ink' ? PAPER : BLUE;
  const ink = g.style === 'ink' ? INK : LINE;
  const dot = (
    cx: number,
    cy: number,
    r: number,
    f: (d: number, dx: number, dy: number) => [RGB, number] | null,
  ) => {
    for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(H - 1, Math.ceil(cy + r)); y++)
      for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(W - 1, Math.ceil(cx + r)); x++) {
        const dx = (x + 0.5 - cx) / r;
        const dy = (y + 0.5 - cy) / r;
        const d = Math.hypot(dx, dy);
        if (d > 1) continue;
        const got = f(d, dx, dy);
        const i = (x + y * W) * 4;
        if (!got || !data[i + 3]) continue;
        for (let k = 0; k < 3; k++)
          data[i + k] = data[i + k]! + (got[0][k]! - data[i + k]!) * got[1];
      }
  };
  for (let y = 0; y < g.height; y++)
    for (let x = 0; x < g.width; x++) {
      const id = g.cells[x + y * g.width]!;
      if (id < 0) continue;
      const { look } = g.palette[id]!;
      const n = (k: number) => noiseAt(x, y, g.seed + 100 + k);
      const c = colors[id]!;
      if (look === 'tree') {
        const cx = (x + 0.5 + (n(1) - 0.5) * 0.35) * C;
        const cy = (y + 0.5 + (n(2) - 0.5) * 0.35) * C;
        const r = C * (0.52 + n(3) * 0.2);
        if (!flat)
          dot(cx + C * 0.12, cy + C * 0.16, r, (d) => [[20, 30, 24], d > 0.9 ? 0.2 : 0.38]);
        dot(cx, cy, r, (d, dx, dy) => {
          const wob = 0.84 + 0.16 * Math.sin(Math.atan2(dy, dx) * 7 + n(4) * 9);
          if (d > wob) return null;
          if (flat) return d > wob - 0.13 ? [ink, 0.95] : [paper, 1];
          const light =
            -(dx + dy) * 0.32 + (smoothNoise(dx * 4 + x * 9, dy * 4 + y * 9, g.seed) - 0.5) * 0.5;
          const m = 0.95 + light * 0.75 - (d > wob - 0.12 ? 0.32 : 0);
          return [[c[0] * m, c[1] * m + 6, c[2] * m], 1];
        });
      } else if (look === 'flower') {
        const petals: RGB[] = [
          [236, 120, 140],
          [248, 214, 96],
          [240, 240, 236],
          [170, 130, 214],
        ];
        for (let k = 0; k < 4; k++) {
          const cx = (x + 0.15 + n(10 + k) * 0.7) * C;
          const cy = (y + 0.15 + n(20 + k) * 0.7) * C;
          const p = petals[Math.floor(n(30 + k) * 4)]!;
          dot(cx, cy, Math.max(1.5, C * 0.1), (d) =>
            flat ? (d > 0.5 ? [ink, 0.9] : null) : [d < 0.4 ? [250, 236, 150] : p, 1],
          );
        }
      } else if (look === 'door') {
        /* 門扇：夾在左右的牆中間是橫的 */
        const side = (dx: number, dy: number) => {
          const i =
            ids[
              Math.min(W - 1, Math.max(0, Math.floor((x + 0.5 + dx) * C))) +
                Math.min(H - 1, Math.max(0, Math.floor((y + 0.5 + dy) * C))) * W
            ]!;
          return i >= 0 && LOOK[g.palette[i]!.look].tall;
        };
        const across = side(-1, 0) || side(1, 0) || !(side(0, -1) || side(0, 1));
        for (let py = 0; py < C; py++)
          for (let px = 0; px < C; px++) {
            const a = (across ? py : px) / C;
            const b = (across ? px : py) / C;
            const i = (x * C + px + (y * C + py) * W) * 4;
            const on = a > 0.3 && a < 0.7;
            const rimmed = on && (a < 0.36 || a > 0.64 || b < 0.05 || b > 0.95);
            const base: RGB = flat ? paper : on ? c : [c[0] * 0.55, c[1] * 0.55, c[2] * 0.55];
            const m = flat ? 1 : rimmed ? 0.55 : Math.floor(b * 5) % 2 ? 1.05 : 0.93;
            const v: RGB = flat && rimmed ? ink : [base[0] * m, base[1] * m, base[2] * m];
            for (let k = 0; k < 3; k++) data[i + k] = v[k]!;
          }
      } else if (look === 'rock' && !flat && n(5) > 0.6) {
        dot((x + 0.3 + n(6) * 0.4) * C, (y + 0.3 + n(7) * 0.4) * C, C * 0.26, (_, dx, dy) =>
          Math.abs(dx) + Math.abs(dy) > 1
            ? null
            : [
                dx + dy < -0.1
                  ? [c[0] * 1.35, c[1] * 1.35, c[2] * 1.35]
                  : [c[0] * 0.66, c[1] * 0.66, c[2] * 0.68],
                0.75,
              ],
        );
      }
    }
}
