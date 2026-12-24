/**
 * 像素星球：一格一格算顏色。做法參考 Deep-Fold/PixelPlanets（MIT）的著色器（一層一層的雜訊、分成幾階的明暗、棋盤狀的抖色、
 * 環與吸積盤、會漂的雲），改寫成：先把表面烤成一張「經緯度」的圖，每一格只要查表，轉一圈的頭尾接得起來。純資料，Node 也能算。
 */

import { KIND, type Kind } from './kinds';
import { cells3, fbm3, hash, noise3, tile2 } from './noise';

export interface PlanetSpec {
  kind: Kind;
  seed: number;
  /** 直徑（格） */
  size: number;
  /** 0～100：海、裂縫、坑洞…多不多 */
  amount: number;
  /** 0～100；0＝沒有雲 */
  clouds: number;
  /** 往旁邊歪幾度 */
  tilt: number;
  /** 從上面看下去幾度（看得到環與北極） */
  pitch: number;
  /** 光從哪個方向來（度，0＝右、-90＝上） */
  light: number;
  /** 光偏多少（度；0＝正面、90＝半圓） */
  phase: number;
  dither: boolean;
  ring: boolean;
  moons: number;
  outline: boolean;
  /** 夜晚的燈火 */
  lamps: boolean;
  colors: readonly string[];
  shade: string;
  ringColor: string;
  back: 'clear' | 'stars' | 'nebula' | 'color';
  backColor: string;
  /** 四周留多少 */
  frame: 'fit' | 'square' | 'wide';
}
export interface Planet {
  width: number;
  height: number;
  /** 第 t 圈（0～1）的樣子，每一格 0xAABBGGRR；回傳的陣列會重複使用 */
  frame(t: number): Uint32Array;
}
const TAU = Math.PI * 2;
const rgb = (hex: string): [number, number, number] => [
  Number.parseInt(hex.slice(1, 3), 16),
  Number.parseInt(hex.slice(3, 5), 16),
  Number.parseInt(hex.slice(5, 7), 16),
];
const pack = ([r, g, b]: readonly number[], a = 255): number =>
  ((a << 24) | (Math.round(b!) << 16) | (Math.round(g!) << 8) | Math.round(r!)) >>> 0;
const blend = (a: readonly number[], b: readonly number[], t: number) =>
  a.map((v, i) => v + (b[i]! - v) * t);
/** 一個顏色的六階明暗：最亮 → 夜晚 */
const STEPS = 6;
export function ramp(color: string, shade: string): number[] {
  const [c, s] = [rgb(color), rgb(shade)];
  return [
    pack(blend(c, [255, 252, 238], 0.28)),
    pack(c),
    pack(blend(c, s, 0.26)),
    pack(blend(c, s, 0.52)),
    pack(blend(c, s, 0.75)),
    pack(blend(c, s, 0.92)),
  ];
}
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mod = (v: number, n: number) => ((v % n) + n) % n;

/** 圖的大小：環、衛星、火焰會超出星球 */
export function sceneSize(s: PlanetSpec): { width: number; height: number; reach: number } {
  const info = KIND[s.kind];
  const reach =
    s.kind === 'star'
      ? 1.5
      : info.ball
        ? Math.max(s.ring ? 2.3 : 1.06, s.moons ? (s.ring ? 2.9 : 2.3) : 0)
        : 1.04;
  /* 環只往左右伸：上下留得比較少（歪著的時候照轉過的範圍算） */
  const a = (Math.abs(s.tilt) * Math.PI) / 180;
  const q = Math.sin((s.pitch * Math.PI) / 180);
  const half = info.ball
    ? Math.max(1.06, Math.hypot(reach * Math.sin(a), (reach * q + 0.12) * Math.cos(a)))
    : s.kind === 'hole'
      ? 0.72
      : s.kind === 'galaxy'
        ? Math.max(0.6, Math.hypot(Math.sin(a), Math.max(0.5, q) * Math.cos(a)) + 0.06)
        : reach;
  const across =
    info.ball || s.kind === 'galaxy' || s.kind === 'hole'
      ? Math.max(1.06, Math.hypot(reach * Math.cos(a), (reach * q + 0.12) * Math.sin(a)))
      : reach;
  const even = (v: number) => 2 * Math.ceil(v / 2);
  const [w, h] = [even(s.size * across) + 2, even(s.size * half) + 2];
  if (s.frame === 'fit') return { width: w, height: h, reach };
  const big = even(Math.max(w, h, s.size * 1.7));
  return s.frame === 'square'
    ? { width: big, height: big, reach }
    : { width: Math.max(w, even((big * 16) / 9)), height: big, reach };
}

/* ---------- 表面 ---------- */
interface Skin {
  w: number;
  h: number;
  /** 第幾個顏色 */
  tone: Uint8Array;
  /** 高低（照出凹凸） */
  rise: Float32Array;
  /** 自己會亮的程度：0＝照光線、1＝一直亮 */
  glow: Uint8Array;
}
interface Crater {
  x: number;
  y: number;
  z: number;
  r: number;
}
const onBall = (seed: number, i: number): [number, number, number] => {
  const y = hash(i, 1, 0, seed) * 2 - 1;
  const a = hash(i, 2, 0, seed) * TAU;
  const k = Math.sqrt(1 - y * y);
  return [Math.cos(a) * k, y, Math.sin(a) * k];
};
function cratersOf(seed: number, amount: number, big: number): Crater[] {
  return Array.from({ length: Math.round(4 + amount * 0.55) }, (_, i) => {
    const [x, y, z] = onBall(seed + 91, i);
    return { x, y, z, r: big * (0.25 + 0.75 * hash(i, 3, 0, seed) ** 2.4) };
  });
}
/** 坑：裡面低、邊緣高。回傳 [高低, 在不在坑裡] */
function craterAt(list: readonly Crater[], x: number, y: number, z: number): [number, boolean] {
  let [rise, inside] = [0, false];
  for (const c of list) {
    const d = Math.acos(clamp(x * c.x + y * c.y + z * c.z, -1, 1)) / c.r;
    if (d > 1.25) continue;
    if (d < 0.82) {
      rise -= 0.16;
      inside = true;
    } else rise += 0.13 * (1 - Math.abs(d - 1) / 0.25);
  }
  return [rise, inside];
}
function bake(s: PlanetSpec): Skin {
  const w = Math.min(720, Math.max(160, Math.round(s.size * 4)));
  const h = Math.round(w / 2);
  const tone = new Uint8Array(w * h);
  const rise = new Float32Array(w * h);
  const glow = new Uint8Array(w * h);
  const { kind, seed } = s;
  const amount = s.amount / 100;
  const layers = Math.min(6, Math.max(3, Math.round(Math.log2(s.size)) - 1));
  const craters =
    kind === 'moon' || kind === 'asteroid'
      ? cratersOf(seed, s.amount, kind === 'moon' ? 0.36 : 0.5)
      : kind === 'dry'
        ? cratersOf(seed, 6, 0.2)
        : [];
  const storms = Array.from({ length: 1 + Math.floor(hash(5, 5, 5, seed) * 3) }, (_, i) => ({
    a: hash(i, 8, 1, seed) * TAU,
    y: (hash(i, 8, 2, seed) - 0.5) * 1.1,
    r: (i ? 0.1 : 0.2) + 0.1 * hash(i, 8, 3, seed),
  }));
  for (let j = 0; j < h; j++) {
    const lat = ((j + 0.5) / h - 0.5) * Math.PI;
    const [y, flat] = [Math.sin(lat), Math.cos(lat)];
    for (let i = 0; i < w; i++) {
      const lon = (i / w) * TAU;
      const [x, z] = [Math.cos(lon) * flat, Math.sin(lon) * flat];
      const at = j * w + i;
      if (kind === 'gas' || kind === 'ringed') {
        const n = 3 + amount * 7;
        const push = fbm3(x * 2.2, y * 5, z * 2.2, seed + 3, 4) - 0.5;
        const curl = fbm3(x * 5 + push * 3, y * 9, z * 5, seed + 4, 3) - 0.5;
        const band = y * n + push * 1.5 + curl * 0.7;
        let v = tile2(band, 0.5, 64, 1, seed + 7) * 0.75 + (curl + 0.5) * 0.25;
        let spot = false;
        for (const o of storms) {
          const da = mod(lon - o.a + Math.PI, TAU) - Math.PI;
          const d = Math.hypot((da * flat) / 1.9, y - o.y) / o.r;
          if (d < 1) spot = d < 0.62;
          if (d < 1.25) v = d < 1 && !spot ? 0.12 : v;
        }
        tone[at] = spot ? 4 : v < 0.36 ? 2 : v < 0.52 ? 1 : v < 0.7 ? 0 : 3;
        rise[at] = curl * 0.12;
        continue;
      }
      if (kind === 'star') continue;
      const f = kind === 'ocean' ? 2.6 : 1.7;
      const base = fbm3(x * f, y * f, z * f, seed, layers);
      const fine = fbm3(x * 5 + 9, y * 5, z * 5, seed + 11, 3);
      const pole = Math.abs(y) + (fine - 0.5) * 0.34;
      if (kind === 'terran' || kind === 'ocean') {
        const sea = (kind === 'ocean' ? 0.42 : 0.3) + amount * 0.36;
        const up = base - sea;
        if (pole > 0.93) {
          tone[at] = 5;
          rise[at] = 0.1 + fine * 0.2;
        } else if (up < 0) {
          tone[at] = up > -0.055 ? 1 : 0;
          rise[at] = 0;
        } else {
          const low = kind === 'ocean' ? up < 0.03 : up < 0.12 !== fine > 0.55;
          tone[at] = up > 0.21 ? 4 : low ? 2 : 3;
          rise[at] = 0.05 + up * 1.7;
        }
      } else if (kind === 'dry' || kind === 'ice' || kind === 'lava') {
        /* 山脊狀的雜訊：接近 0.5 的地方是一條一條的線 */
        const bend = (noise3(x * 3, y * 3, z * 3, seed + 21) - 0.5) * 0.9;
        const k = kind === 'lava' ? 2.7 : 2.1;
        const vein = Math.abs(fbm3(x * k + bend, y * k + bend, z * k, seed + 22, 4) - 0.5);
        const wide = kind === 'lava' ? 0.012 + amount * 0.075 : 0.004 + amount * 0.045;
        if (kind === 'lava') {
          if (vein < wide) {
            tone[at] = vein < wide * 0.4 ? 4 : 3;
            glow[at] = 1;
            rise[at] = -0.1;
          } else {
            tone[at] = base > 0.62 ? 2 : base > 0.47 ? 0 : 1;
            rise[at] = base * 1.2 - (vein < wide * 2 ? 0.08 : 0);
          }
        } else if (kind === 'ice') {
          tone[at] = base < 0.33 ? 3 : vein < wide ? 2 : pole > 0.9 ? 4 : base > 0.55 ? 0 : 1;
          rise[at] = base < 0.33 ? 0.2 : base * 0.9 - (vein < wide ? 0.1 : 0);
        } else {
          const [dent, inside] = craterAt(craters, x, y, z);
          tone[at] =
            pole > 0.95
              ? 4
              : vein < wide
                ? 3
                : inside
                  ? 1
                  : base > 0.58
                    ? 2
                    : fine + base > 1.02
                      ? 1
                      : 0;
          rise[at] = base * 1.1 + dent - (vein < wide ? 0.12 : 0);
        }
      } else {
        const [dent, inside] = craterAt(craters, x, y, z);
        const v = base * 0.7 + fine * 0.3;
        if (kind === 'moon') tone[at] = inside ? 3 : v > 0.57 ? 2 : v < 0.46 ? 1 : 0;
        else tone[at] = inside ? 1 : v > 0.55 ? 2 : v < 0.44 ? 1 : 0;
        rise[at] = v * 0.9 + dent;
      }
    }
  }
  return { w, h, tone, rise, glow };
}
/** 雲：繞一圈重複三次，所以可以比地面多轉三分之一圈還接得起來 */
function bakeClouds(s: PlanetSpec, w: number, h: number): Uint8Array {
  const out = new Uint8Array(w * h);
  const cover = 0.72 - (s.clouds / 100) * 0.34;
  for (let j = 0; j < h; j++) {
    const lat = ((j + 0.5) / h - 0.5) * Math.PI;
    const [y, flat] = [Math.sin(lat), Math.cos(lat)];
    for (let i = 0; i < w; i++) {
      const a = (i / w) * TAU * 3;
      const [x, z] = [Math.cos(a) * flat * 0.55, Math.sin(a) * flat * 0.55];
      const bend = fbm3(x * 4, y * 4, z * 4, s.seed + 41, 2) - 0.5;
      const v = fbm3(x * 2.6 + bend * 1.6, y * 5.2 + bend, z * 2.6, s.seed + 42, 5);
      out[j * w + i] = v > cover ? 1 : 0;
    }
  }
  return out;
}
/** 恆星的表面：兩層米粒，一層轉一圈、一層轉一又三分之一圈，疊起來像在翻滾 */
function bakeFire(s: PlanetSpec, w: number, h: number, folds: number, scale: number): Float32Array {
  const out = new Float32Array(w * h);
  for (let j = 0; j < h; j++) {
    const lat = ((j + 0.5) / h - 0.5) * Math.PI;
    const [y, flat] = [Math.sin(lat), Math.cos(lat)];
    for (let i = 0; i < w; i++) {
      const a = (i / w) * TAU * folds;
      const k = scale / folds ** 0.6;
      out[j * w + i] = cells3(
        Math.cos(a) * flat * k,
        y * scale,
        Math.sin(a) * flat * k,
        s.seed + folds * 5,
      );
    }
  }
  return out;
}

/* ---------- 一整張 ---------- */
export function createPlanet(s: PlanetSpec): Planet {
  const { width, height } = sceneSize(s);
  const { kind, seed } = s;
  const info = KIND[kind];
  const count = width * height;
  const out = new Uint32Array(count);
  const R = s.size / 2;
  const [cx, cy] = [width / 2, height / 2];
  const tilt = (s.tilt * Math.PI) / 180;
  const [ct, st] = [Math.cos(tilt), Math.sin(tilt)];
  const pitch = (s.pitch * Math.PI) / 180;
  const [cp, sp] = [Math.cos(pitch), Math.sin(pitch)];
  const la = (s.light * Math.PI) / 180;
  const ph = (s.phase * Math.PI) / 180;
  const sun = [Math.cos(la) * Math.sin(ph), Math.sin(la) * Math.sin(ph), Math.cos(ph)] as const;
  const ramps = s.colors.map((c) => ramp(c, s.shade));
  const flat = s.colors.map((c) => pack(rgb(c)));
  const wob = s.dither ? 0.055 : 0;
  const check = (x: number, y: number) => ((x + y) & 1 ? wob : -wob);
  const back = backdrop(s, width, height);
  /** 亮度（-1～1）→ 第幾階 */
  const step = (v: number) =>
    v > 0.82 ? 0 : v > 0.5 ? 1 : v > 0.24 ? 2 : v > 0.04 ? 3 : v > -0.14 ? 4 : 5;

  /* 螢幕上的一格 → 歪正之後的座標（單位：半徑） */
  const across = (x: number, y: number): [number, number] => {
    const [a, b] = [(x + 0.5 - cx) / R, (y + 0.5 - cy) / R];
    return [a * ct + b * st, -a * st + b * ct];
  };
  let paint: (t: number) => void;

  if (info.ball) {
    const skin = bake(s);
    const clouds = info.clouds && s.clouds > 0 ? bakeClouds(s, skin.w, skin.h) : null;
    const cloudTone = s.colors.length - 1;
    /* 球面上每一格：在表面圖的哪一列、經度，和亮度 */
    const dots: number[] = [];
    const slot = new Int32Array(count).fill(-1);
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        if (d > R - 0.05) continue;
        slot[y * width + x] = dots.length;
        dots.push(y * width + x);
      }
    const n = dots.length;
    const [row, col, bright, ahead, far] = [
      new Int32Array(n),
      new Float32Array(n),
      new Float32Array(n),
      new Int32Array(n),
      new Int32Array(n),
    ];
    const lean = Math.hypot(sun[0], sun[1]);
    const [lx, ly] = lean > 0.01 ? [sun[0] / lean, sun[1] / lean] : [0, 0];
    const near = (x: number, y: number, k: number, own: number) => {
      const [a, b] = [Math.round(x + lx * k), Math.round(y + ly * k)];
      const i = a >= 0 && b >= 0 && a < width && b < height ? slot[b * width + a]! : -1;
      return i < 0 ? own : i;
    };
    for (let i = 0; i < n; i++) {
      const [x, y] = [dots[i]! % width, Math.floor(dots[i]! / width)];
      const [a, b] = [(x + 0.5 - cx) / R, (y + 0.5 - cy) / R];
      const c = Math.sqrt(Math.max(0, 1 - a * a - b * b));
      bright[i] = a * sun[0] + b * sun[1] + c * sun[2];
      /* 先轉正，再把北極往前倒 pitch */
      const [u, v0] = [a * ct + b * st, -a * st + b * ct];
      const v = v0 * cp - c * sp;
      const z = v0 * sp + c * cp;
      row[i] =
        clamp(Math.floor((Math.asin(clamp(v, -1, 1)) / Math.PI + 0.5) * skin.h), 0, skin.h - 1) *
        skin.w;
      col[i] = (Math.atan2(u, z) / TAU) * skin.w;
      ahead[i] = near(x, y, Math.max(1, R / 34), i);
      far[i] = near(x, y, Math.max(1.6, R / 16), i);
    }
    const ups = new Float32Array(n);
    const spots = new Int32Array(n);
    const veil = new Uint8Array(n);
    const ring = s.ring ? ringLayer(s, width, height, across, sun, [ct, st, cp, sp], check) : null;
    const moons = moonsOf(s, R, [cx, cy], [ct, st, cp, sp], sun);
    const lit = s.lamps && (kind === 'terran' || kind === 'ocean');
    const gain = kind === 'gas' || kind === 'ringed' ? 0.9 : 2.1;
    paint = (t) => {
      ring?.(out, t, false);
      for (const m of moons) m(out, width, height, t, false, check, step);
      const shift = mod(-t, 1) * skin.w;
      const drift = mod((-t * 4) / 3, 1) * skin.w;
      for (let i = 0; i < n; i++) {
        const at = row[i]! + (Math.floor(col[i]! + shift + skin.w * 2) % skin.w);
        spots[i] = at;
        ups[i] = skin.rise[at]!;
        if (clouds)
          veil[i] = clouds[row[i]! + (Math.floor(col[i]! + drift + skin.w * 2) % skin.w)]!;
      }
      for (let i = 0; i < n; i++) {
        const p = dots[i]!;
        const [x, y] = [p % width, (p / width) | 0];
        const at = spots[i]!;
        const w = check(x, y);
        if (veil[i]) {
          const edge = veil[ahead[i]!] ? 0 : 0.2;
          out[p] = ramps[cloudTone]![step(bright[i]! + 0.06 + edge + w)]!;
          continue;
        }
        const tone = skin.tone[at]!;
        if (skin.glow[at]) {
          out[p] = flat[tone]!;
          continue;
        }
        let v = bright[i]! + (ups[i]! - ups[ahead[i]!]!) * gain + w;
        if (clouds && veil[far[i]!]) v -= 0.24;
        const k = step(v);
        out[p] = ramps[tone]![k]!;
        if (lit && k >= 4 && (tone === 2 || tone === 3) && hash(at >> 1, 5, 5, seed) > 0.86)
          out[p] = LAMP;
      }
      ring?.(out, t, true);
      for (const m of moons) m(out, width, height, t, true, check, step);
    };
  } else if (kind === 'star') {
    const w = Math.min(640, Math.max(160, s.size * 4));
    const h = w / 2;
    const [slow, fast] = [bakeFire(s, w, h, 1, 7), bakeFire(s, w, h, 3, 4)];
    const flames = s.amount / 100;
    paint = (t) => {
      for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) {
          const [u, v] = across(x, y);
          const d = Math.hypot(u, v);
          const at = y * width + x;
          if (d < 1 - 0.05 / R) {
            const c = Math.sqrt(1 - d * d);
            const [b, z] = [v * cp - c * sp, v * sp + c * cp];
            const r =
              clamp(Math.floor((Math.asin(clamp(b, -1, 1)) / Math.PI + 0.5) * h), 0, h - 1) * w;
            const a = Math.atan2(u, z) / TAU;
            const n1 = slow[r + (Math.floor(mod(a - t, 1) * w) % w)]!;
            const n2 = fast[r + (Math.floor(mod(a - (t * 4) / 3, 1) * w) % w)]!;
            const k = n1 * n2 * 2.1 + (1 - c) * 0.42 + check(x, y) * 1.6;
            out[at] = flat[k < 0.36 ? 0 : k < 0.68 ? 1 : k < 1.02 ? 2 : 3]!;
            continue;
          }
          if (!flames) continue;
          /* 往外噴的火焰：繞著圈的雜訊一直往外流 */
          const a = Math.atan2(v, u) / TAU;
          const n = tile2(a * 18, d * 7 - t * 24, 18, 24, seed + 61, 3);
          const loop = tile2(a * 7, d * 2 - t * 6, 7, 6, seed + 62, 2);
          const heat = (n + loop) * 0.8 - (d - 1) * (3 - flames * 2.2) + check(x, y);
          if (heat > 0.8) out[at] = flat[heat > 0.98 ? 1 : 4]!;
        }
    };
  } else if (kind === 'asteroid')
    paint = rock(s, out, width, height, across, sun, ramps, check, step);
  else if (kind === 'galaxy') paint = galaxy(s, out, width, height, across, flat);
  else paint = hole(s, out, width, height, across, flat);

  const edge = pack(rgb(s.shade));
  const body = new Uint8Array(count);
  return {
    width,
    height,
    frame(t) {
      out.fill(0);
      paint(mod(t, 1));
      if (s.outline) {
        for (let i = 0; i < count; i++) body[i] = out[i] ? 1 : 0;
        for (let y = 0; y < height; y++)
          for (let x = 0; x < width; x++) {
            const i = y * width + x;
            if (
              !body[i] &&
              ((x > 0 && body[i - 1]) ||
                (x < width - 1 && body[i + 1]) ||
                (y > 0 && body[i - width]) ||
                (y < height - 1 && body[i + width]))
            )
              out[i] = edge;
          }
      }
      back?.(out, t);
      return out;
    },
  };
}
const LAMP = pack([255, 214, 122]);

type Across = (x: number, y: number) => [number, number];
type Check = (x: number, y: number) => number;
type Turn = readonly [ct: number, st: number, cp: number, sp: number];

/** 環：先畫後面那一半，星球畫好再畫前面那一半 */
function ringLayer(
  s: PlanetSpec,
  width: number,
  height: number,
  across: Across,
  sun: readonly number[],
  [ct, st, cp, sp]: Turn,
  check: Check,
) {
  const colors = ramp(s.ringColor, s.shade);
  const q = Math.max(0.03, sp);
  const list: { i: number; r: number; a: number; dark: boolean; front: boolean; w: number }[] = [];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const [u, v] = across(x, y);
      const deep = v / q;
      const r = Math.hypot(u, deep);
      if (r < 1.28 || r > 2.24) continue;
      const front = v > 0;
      if (!front && Math.hypot(u, v) < 1) continue;
      /* 立體的位置：看星球的影子有沒有落在這裡 */
      const [vy, vz] = [v, deep * cp];
      const [px, py] = [u * ct - vy * st, u * st + vy * ct];
      const along = px * sun[0]! + py * sun[1]! + vz * sun[2]!;
      const off = Math.hypot(px - along * sun[0]!, py - along * sun[1]!, vz - along * sun[2]!);
      list.push({
        i: y * width + x,
        r,
        a: Math.atan2(deep, u) / TAU,
        dark: along < 0 && off < 1,
        front,
        w: check(x, y),
      });
    }
  return (out: Uint32Array, t: number, front: boolean) => {
    for (const p of list) {
      if (p.front !== front) continue;
      const lane = tile2(p.r * 16, 0.5, 64, 1, s.seed + 71, 2);
      const gap = p.r > 1.83 && p.r < 1.89;
      const grain = tile2(p.a * 40 - t * 40, p.r * 22, 40, 64, s.seed + 72);
      const v = lane * 0.75 + grain * 0.3 + p.w - (p.r > 2.1 ? (p.r - 2.1) * 2.4 : 0);
      if (gap || v < 0.36) continue;
      out[p.i] = colors[clamp((v > 0.66 ? 0 : v > 0.53 ? 1 : 2) + (p.dark ? 3 : 0), 0, STEPS - 1)]!;
    }
  };
}
/** 衛星：和環同一個平面，繞整數圈 */
function moonsOf(
  s: PlanetSpec,
  R: number,
  [cx, cy]: readonly [number, number],
  [ct, st, cp, sp]: Turn,
  sun: readonly number[],
) {
  const tones = [0, 1, 2].map((i) => {
    const c = [142, 138, 150].map((v) => v + (hash(i, 9, 9, s.seed) - 0.3) * 90);
    const hex = `#${c
      .map((v) =>
        Math.round(clamp(v, 60, 235))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')}`;
    return ramp(hex, s.shade);
  });
  return Array.from({ length: s.moons }, (_, i) => {
    const far = (s.ring ? 2.42 : 1.45) + i * (s.ring ? 0.17 : 0.33);
    const start = hash(i, 4, 4, s.seed);
    const turns = i === 0 ? 1 : i === 1 ? -1 : 2;
    const r = Math.max(1.6, R * (0.1 + 0.07 * hash(i, 5, 4, s.seed)) * (s.ring ? 0.7 : 1));
    return (
      out: Uint32Array,
      width: number,
      height: number,
      t: number,
      front: boolean,
      check: Check,
      step: (v: number) => number,
    ) => {
      const a = (start + t * turns) * TAU;
      const [u, deep] = [Math.cos(a) * far, Math.sin(a) * far];
      if (deep * cp > 0 !== front) return;
      const v = deep * sp;
      const [mx, my] = [cx + (u * ct - v * st) * R, cy + (u * st + v * ct) * R];
      for (let y = Math.floor(my - r); y <= my + r; y++)
        for (let x = Math.floor(mx - r); x <= mx + r; x++) {
          const [dx, dy] = [(x + 0.5 - mx) / r, (y + 0.5 - my) / r];
          const d = dx * dx + dy * dy;
          if (d > 1 || x < 0 || y < 0 || x >= width || y >= height) continue;
          const light = dx * sun[0]! + dy * sun[1]! + Math.sqrt(1 - d) * sun[2]!;
          const spot = hash(Math.round(dx * 2), Math.round(dy * 2), i, s.seed) > 0.72 ? 0.22 : 0;
          out[y * width + x] = tones[i % 3]![step(light - spot + check(x, y))]!;
        }
    };
  });
}
/** 小行星：凹凸不平的石頭，在空間裡翻滾 */
function rock(
  s: PlanetSpec,
  out: Uint32Array,
  width: number,
  height: number,
  across: Across,
  sun: readonly number[],
  ramps: number[][],
  check: Check,
  step: (v: number) => number,
) {
  const skin = bake(s);
  const { w, h } = skin;
  const shape = new Float32Array(w * h);
  let most = 0;
  for (let j = 0; j < h; j++) {
    const lat = ((j + 0.5) / h - 0.5) * Math.PI;
    for (let i = 0; i < w; i++) {
      const lon = (i / w) * TAU;
      const [x, y, z] = [
        Math.cos(lon) * Math.cos(lat),
        Math.sin(lat),
        Math.sin(lon) * Math.cos(lat),
      ];
      const lump = fbm3(x * 1.3 + 4, y * 1.3, z * 1.3, s.seed + 81, 3);
      const r = (0.55 + lump * 0.75) * (1 - 0.22 * Math.abs(y)) + skin.rise[j * w + i]! * 0.13;
      shape[j * w + i] = r;
      most = Math.max(most, r);
    }
  }
  const [deep, spot] = [new Float32Array(width * height), new Int32Array(width * height)];
  const spin = 0.5 + hash(1, 1, 1, s.seed) * 0.5;
  const [cb, sb] = [Math.cos(spin), Math.sin(spin)];
  const STEP = 1 / 22;
  return (t: number) => {
    const [ca, sa] = [Math.cos(t * TAU), Math.sin(t * TAU)];
    const texel = (u: number, v: number, z: number): number => {
      const [y1, z1] = [v * cb - z * sb, v * sb + z * cb];
      const [x2, z2] = [u * ca - z1 * sa, u * sa + z1 * ca];
      const d = Math.hypot(x2, y1, z2) || 1;
      const j = clamp(Math.floor((Math.asin(clamp(y1 / d, -1, 1)) / Math.PI + 0.5) * h), 0, h - 1);
      return j * w + (Math.floor(mod(Math.atan2(z2, x2) / TAU, 1) * w) % w);
    };
    deep.fill(-9);
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const [u, v] = across(x, y);
        const d2 = u * u + v * v;
        if (d2 > 1) continue;
        const top = Math.sqrt(1 - d2);
        for (let z = top; z > -top - STEP; z -= STEP) {
          const at = texel(u, v, z);
          if (Math.sqrt(d2 + z * z) > shape[at]! / most) continue;
          /* 再往回細找一次，斷面才平 */
          let hit = z;
          for (let b = STEP / 2; b > 0.004; b /= 2) {
            const k = texel(u, v, hit + b);
            if (Math.sqrt(d2 + (hit + b) ** 2) <= shape[k]! / most) hit += b;
          }
          deep[y * width + x] = hit;
          spot[y * width + x] = at;
          break;
        }
      }
    const g = (2 / s.size) * 2;
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const i = y * width + x;
        const z = deep[i]!;
        if (z < -5) continue;
        const get = (k: number, own: number) =>
          deep[k] !== undefined && deep[k]! > -5 ? deep[k]! : own;
        const dx = (get(i + 1, z - g / 2) - get(i - 1, z - g / 2)) / g;
        const dy = (get(i + width, z - g / 2) - get(i - width, z - g / 2)) / g;
        const len = Math.hypot(dx, dy, 1);
        const light = (-dx * sun[0]! - dy * sun[1]! + sun[2]!) / len;
        out[i] = ramps[skin.tone[spot[i]!]!]![step(light + check(x, y))]!;
      }
  };
}
/** 星系：斜著看的盤子，旋臂越外面繞越遠 */
function galaxy(
  s: PlanetSpec,
  out: Uint32Array,
  width: number,
  height: number,
  across: Across,
  colors: number[],
) {
  const q = Math.max(0.14, Math.sin((s.pitch * Math.PI) / 180));
  const arms = 2 + Math.floor(hash(1, 2, 3, s.seed) * 3);
  const swirl = 2.6 + hash(1, 2, 4, s.seed) * 2.6;
  const dust = 0.35 + (s.amount / 100) * 0.5;
  const w = s.dither ? 0.035 : 0;
  return (t: number) => {
    const turn = t * TAU;
    const [c, n] = [Math.cos(-turn), Math.sin(-turn)];
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const [u, v] = across(x, y);
        const deep = v / q;
        const r = Math.hypot(u, deep);
        /* 中間鼓起來的核心：不跟著壓扁 */
        const bulge = Math.exp(-((u * u + (v / Math.max(q, 0.62)) ** 2) / 0.022));
        if (r > 1 && bulge < 0.05) continue;
        const [px, py] = [u * c - deep * n, u * n + deep * c];
        const a = Math.atan2(py, px);
        const wave = 0.5 + 0.5 * Math.cos(arms * (a - swirl * Math.log(r + 0.12)));
        const cloud = fbm3(px * 4.2 + 20, py * 4.2, 3, s.seed + 5, 4);
        const fall = Math.max(0, 1 - r) ** 0.75;
        let e = (0.25 + wave * 0.75) * fall * (0.35 + cloud) * (0.6 + dust * 0.75) + bulge * 0.9;
        e += (x + y) & 1 ? w : -w;
        const star = hash(Math.floor(px * 46), Math.floor(py * 46), 8, s.seed);
        if (star > 0.985 - dust * 0.012 && r < 0.98) e = Math.max(e, 0.34 + ((star * 997) % 0.4));
        if (e < 0.24) continue;
        out[y * width + x] =
          colors[e < 0.32 ? 0 : e < 0.42 ? 1 : e < 0.54 ? 2 : e < 0.7 ? 3 : e < 0.92 ? 4 : 5]!;
      }
  };
}
/** 黑洞：前面橫過去的吸積盤，後面的盤被重力折到上面與下面 */
function hole(
  s: PlanetSpec,
  out: Uint32Array,
  width: number,
  height: number,
  across: Across,
  colors: number[],
) {
  const unit = 3.7;
  const q = clamp(Math.sin((s.pitch * Math.PI) / 180) * 0.55, 0.07, 0.4);
  const wide = 0.8 + (s.amount / 100) * 1.1;
  const w = s.dither ? 0.05 : 0;
  /** 盤上的一點有多亮：越裡面越亮，一條一條繞著跑 */
  const disk = (a: number, r: number, t: number): number => {
    if (r < 1.5 || r > 1.55 + wide * 1.95) return 0;
    const k = (r - 1.5) / (wide * 1.95);
    const streak = tile2(a * 9 - t * 18, r * 7, 9, 64, s.seed + 91, 3);
    const lane = tile2(0.5, r * 9, 1, 64, s.seed + 92);
    return (1 - k) ** 0.7 * (0.42 + streak * 0.62 + lane * 0.2);
  };
  return (t: number) => {
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const [u0, v0] = across(x, y);
        const [u, v] = [u0 * unit, v0 * unit];
        const r = Math.hypot(u, v);
        const i = y * width + x;
        const front = v > 0 ? disk(Math.atan2(v / q, u) / TAU, Math.hypot(u, v / q), t) : 0;
        /* 折上去的那一圈：上面寬、下面窄 */
        const up = -v / Math.max(r, 0.01);
        const thick = 0.34 + 0.62 * clamp(up * 0.6 + 0.4) ** 1.4;
        const bent =
          r > 1.1 ? disk(-Math.atan2(v, u) / TAU, 1.5 + ((r - 1.1) / thick) * 1.3, t) * 0.92 : 0;
        const behind =
          v <= 0 && r > 1.1 ? disk(Math.atan2(v / q, u) / TAU, Math.hypot(u, v / q), t) : 0;
        /* 轉過來的那一邊比較亮 */
        const side = 1 - clamp(u / 4, -0.22, 0.22);
        const e = Math.max(front, bent, behind) * side + ((x + y) & 1 ? w : -w);
        if (front * side > 0.2 || (r > 1.12 && e > 0.2))
          out[i] = colors[e > 0.86 ? 1 : e > 0.66 ? 2 : e > 0.46 ? 3 : e > 0.31 ? 4 : 5]!;
        else if (r <= 1) out[i] = colors[0]!;
        else if (r <= 1.12) out[i] = colors[1]!;
      }
  };
}
/** 背景：星星會眨眼，頭尾也接得起來 */
function backdrop(
  s: PlanetSpec,
  width: number,
  height: number,
): ((out: Uint32Array, t: number) => void) | null {
  if (s.back === 'clear') return null;
  const base = rgb(s.backColor);
  const count = width * height;
  const still = new Uint32Array(count).fill(pack(base));
  if (s.back === 'color')
    return (out) => {
      for (let i = 0; i < count; i++) if (!out[i]) out[i] = still[i]!;
    };
  if (s.back === 'nebula') {
    const [a, b] = [rgb(s.colors[Math.min(2, s.colors.length - 1)]!), rgb(s.shade)];
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const k = 3.4 / Math.max(width, height);
        const n = fbm3(x * k, y * k, 1, s.seed + 101, 5);
        const m = fbm3(x * k * 1.4 + 9, y * k * 1.4, 5, s.seed + 102, 4);
        const v = n + ((x + y) & 1 ? 0.018 : -0.018);
        const tint = v > 0.62 ? 0.3 : v > 0.55 ? 0.2 : v > 0.48 ? 0.1 : 0;
        const c = blend(blend(base, b, m > 0.52 ? 0.35 : 0), a, tint);
        still[y * width + x] = pack(c);
      }
  }
  const stars: { i: number; near: number[]; beat: number; at: number; c: number; dim: number }[] =
    [];
  const total = Math.round(count / 150);
  for (let n = 0; n < total; n++) {
    const [x, y] = [
      Math.floor(hash(n, 1, 1, s.seed + 111) * width),
      Math.floor(hash(n, 2, 1, s.seed + 111) * height),
    ];
    const kind = hash(n, 3, 1, s.seed + 111);
    const i = y * width + x;
    const tint = hash(n, 4, 1, s.seed + 111);
    const c = tint > 0.8 ? [255, 214, 170] : tint < 0.25 ? [170, 205, 255] : [255, 255, 255];
    const big = kind > 0.95 && x > 0 && y > 0 && x < width - 1 && y < height - 1;
    stars.push({
      i,
      near: big ? [i - 1, i + 1, i - width, i + width] : [],
      beat: 1 + Math.floor(hash(n, 5, 1, s.seed) * 3),
      at: hash(n, 6, 1, s.seed),
      c: pack(blend(base, c, kind > 0.7 ? 1 : 0.35 + kind * 0.5)),
      dim: pack(blend(base, c, 0.28)),
    });
  }
  const layer = new Uint32Array(count);
  return (out, t) => {
    layer.set(still);
    for (const o of stars) {
      const on = Math.sin((t * o.beat + o.at) * TAU) > -0.6;
      layer[o.i] = on ? o.c : o.dim;
      if (on) for (const k of o.near) layer[k] = o.dim;
    }
    for (let i = 0; i < count; i++) if (!out[i]) out[i] = layer[i]!;
  };
}
