/**
 * 體積煙：把流體的每一顆潑進立體格子，算出哪裡濃、哪裡熱、光照得到多少，
 * 結果是一塊 RGBA 的立體貼圖（顏色與濃度開根號存），交給 fogShader 一路穿過去累加。
 */
import { GAS_STEPS, type GasRun, gasRun } from './gas';
import { add, cross, dot, ease, mix, mixRgb, normal, rand, times, unit } from './math';
import { type Shot, tints } from './particles';
import { type Placed, placed, type Quads, turned } from './quads';
import type { Look, Rig, Vec3 } from './types';

/** 一團：中心 3、半徑、顏色 3、濃度、速度 3、溫度 */
const PUFF = 12;
export class Puffs {
  data = new Float32Array(PUFF * 1024);
  #at = 0;
  get count() {
    return this.#at / PUFF;
  }
  reset() {
    this.#at = 0;
  }
  add(...values: number[]) {
    if (this.#at + PUFF > this.data.length) {
      const next = new Float32Array(this.data.length * 2);
      next.set(this.data);
      this.data = next;
    }
    this.data.set(values, this.#at);
    this.#at += PUFF;
  }
}

/** 一層煙在這一刻的每一團；火花是另外的亮線，直接畫成四邊形 */
export function emitGas(puffs: Puffs, q: Quads, s: Shot, place: Placed): void {
  const { l, m, seed } = s;
  let t = (m.time - l.delay) / l.life;
  if (t < 0 || m.time >= l.delay + l.life + l.linger) return;
  if (t > 1) t = 1 + 0.44 * unit((m.time - l.delay - l.life) / Math.max(0.01, l.linger));
  const run: GasRun = gasRun(l, seed);
  const cold = l.shape === 'mist' || l.shape === 'dust';
  const blast = l.shape === 'star' || l.shape === 'dust';
  const sparks = l.shape === 'spark';
  const crowd = Math.sqrt(1000 / l.count);
  const [hot, cool] = tints(s);
  const p = [0, 0, 0, 0];
  const last = l.linger > 0 ? 1.44 : 1;
  for (let i = 0; i < l.count; i++) {
    const age = t - run.born[i]!;
    if (age <= 0) continue;
    run.at(t, i, p);
    const heat = cold ? 0 : unit(m.heat * p[3]!);
    const fade =
      ease(age * 55) *
      ease((last - t) * (sparks ? 14 : 5)) *
      (blast ? 1 : ease((0.56 - age) * 3.5));
    if (fade <= 0) continue;
    const tint = mixRgb(cool, hot, heat);
    const c: Vec3 = [p[0]! * l.size, p[1]! * l.size, p[2]! * l.size];
    const step = run.heading(t, i);
    if (sparks && i % 5 === 0) {
      const half = m.scale * l.size * (0.022 + 0.035 * rand(seed + i + 548));
      const go = add(times(s.right, dot(step, s.right)), s.up, dot(step, s.up));
      const long = normal(go, s.up);
      const wide = Math.hypot(half, 1.6 * s.pixel);
      q.paint(...tint, (m.glow * 1.65 * fade * half) / wide, 0, 0);
      q.card(
        c,
        times(cross(cross(s.right, s.up), long), wide),
        times(long, half * (1.7 + 4.8 * heat)),
      );
      continue;
    }
    const w =
      (blast ? 0.29 + 0.86 * age : 0.3 + 0.82 * age) *
      (0.8 + 0.5 * rand(seed + 13 * i + 7)) *
      (0.74 + 0.26 * crowd);
    const thick = unit((fade * (blast ? 0.49 : 0.54) * crowd) / (0.55 + w * w)) * m.glow;
    const radius = m.scale * l.size * w * place.scale;
    if (thick < 5e-5 || radius < 0.01) continue;
    const at = placed(place, c);
    const v = turned(place, times(step, (l.size * GAS_STEPS) / l.life));
    puffs.add(
      at[0],
      at[1],
      at[2],
      radius,
      tint[0],
      tint[1],
      tint[2],
      thick,
      v[0],
      v[1],
      v[2],
      heat,
    );
  }
}
export interface Fog {
  /** 每邊幾格 */
  size: number;
  data: Uint8Array;
  lower: Vec3;
  /** 一格幾公分 */
  cell: number;
  /** 細節紋路有多大 */
  detail: number;
}
/** 光從哪裡來（單位向量，Z 朝上） */
export function sunOf(rig: Rig): Vec3 {
  const a = (rig.azimuth * Math.PI) / 180;
  const b = (rig.elevation * Math.PI) / 180;
  return [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)];
}
/** 點光源這一刻多亮 */
export const lampOf = (rig: Rig, time: number) =>
  rig.point * (0.68 + 0.32 * Math.cos(2 * Math.PI * time * rig.pulse));

/** 32³ 的雜訊，頭尾相接；貼圖和 CPU 用同一份 */
export const NOISE = 32;
let noise: Uint8Array | null = null;
export function noiseCube(): Uint8Array {
  noise ??= Uint8Array.from({ length: NOISE ** 3 }, (_, i) => Math.round(rand(i + 151) * 255));
  return noise;
}
function cloud(lut: Uint8Array, x: number, y: number, z: number): number {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const k = Math.floor(z);
  const a = x - i;
  const b = y - j;
  const c = z - k;
  const x0 = i & 31;
  const x1 = (i + 1) & 31;
  const y0 = (j & 31) * 32;
  const y1 = ((j + 1) & 31) * 32;
  const z0 = (k & 31) * 1024;
  const z1 = ((k + 1) & 31) * 1024;
  const row = (r: number) => lut[x0 + r]! + (lut[x1 + r]! - lut[x0 + r]!) * a;
  const lo = row(y0 + z0);
  const hi = row(y0 + z1);
  const p = lo + (row(y1 + z0) - lo) * b;
  const n = hi + (row(y1 + z1) - hi) * b;
  return (p + (n - p) * c) / 255;
}
/** 光穿過這麼厚還剩多少 */
const pass = (a: number) => {
  let k = 1 / (1 + 0.0625 * a);
  k *= k;
  k *= k;
  k *= k;
  return k * k;
};
const pack = (v: number) => (v >= 1 ? 255 : Math.round(255 * Math.sqrt(Math.max(0, v))));

export interface FogOptions {
  size: number;
  time: number;
  seed: number;
  look: Look;
  /** 第一層煙的顆粒大小，決定細節多細 */
  grain: number;
}
/** 立體格子的暫存，換大小才重開 */
let work: { size: number; a: Float32Array[]; b: Float32Array[] } | null = null;

export function buildFog(puffs: Puffs, o: FogOptions): Fog | null {
  const n = o.size;
  const total = n * n * n;
  const s = puffs.data;
  const end = puffs.count * PUFF;
  if (!end) return null;
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  const lamp = [0, 0, 0];
  let hot = 0;
  let sum = 0;
  let cubic = 0;
  for (let i = 0; i < end; i += PUFF) {
    const r = s[i + 3]!;
    const w = s[i + 11]! ** 4 * s[i + 7]! * r * r;
    hot += w;
    sum += s[i + 7]! * r * r;
    cubic += r * r * r;
    for (let c = 0; c < 3; c++) {
      lo[c] = Math.min(lo[c]!, s[i + c]! - r);
      hi[c] = Math.max(hi[c]!, s[i + c]! + r);
      lamp[c]! += s[i + c]! * w;
    }
  }
  const span =
    Math.max(
      1,
      hi[0]! - lo[0]!,
      hi[1]! - lo[1]!,
      hi[2]! - lo[2]!,
      2 * (n - 3) * Math.cbrt(cubic / 3.2e7),
    ) *
    (n / (n - 3));
  const lower = lo.map((v, c) => (hi[c]! + v - span) / 2) as unknown as Vec3;
  const cell = span / n;
  const flame = lamp.map((v, c) => (hot > 0 ? v / hot : lower[c]! + span / 2)) as unknown as Vec3;
  const power = Math.min(2.2, (4.3 * hot) / Math.max(1e-4, sum));
  const detail = 1 / Math.max(1.5, o.grain * 0.7);
  if (work?.size !== n) {
    const fields = () => Array.from({ length: 8 }, () => new Float32Array(total));
    work = { size: n, a: fields(), b: fields().slice(0, 4) };
  }
  const [D, R, G, B, U, V, W, H] = work.a as [
    Float32Array,
    Float32Array,
    Float32Array,
    Float32Array,
    Float32Array,
    Float32Array,
    Float32Array,
    Float32Array,
  ];
  const [cr, cg, cb, ca] = work.b as [Float32Array, Float32Array, Float32Array, Float32Array];
  for (const f of work.a) f.fill(0);
  for (const f of work.b) f.fill(0);
  const clip = (v: number) => (v < 0 ? 0 : v > n - 1 ? n - 1 : v);
  /* 1. 潑進格子 */
  for (let i = 0; i < end; i += PUFF) {
    const cx = (s[i]! - lower[0]) / cell - 0.5;
    const cy = (s[i + 1]! - lower[1]) / cell - 0.5;
    const cz = (s[i + 2]! - lower[2]) / cell - 0.5;
    const r = Math.max(1.55, s[i + 3]! / cell);
    const gain = Math.min(3, (s[i + 7]! * 0.89) / r);
    const k = 0.012 / cell;
    const hold = (v: number) => Math.max(-2, Math.min(2, v * k));
    const ux = hold(s[i + 8]!);
    const uy = hold(s[i + 9]!);
    const uz = hold(s[i + 10]!);
    const x0 = clip(Math.floor(cx - r));
    const x1 = clip(Math.ceil(cx + r));
    const y1 = clip(Math.ceil(cy + r));
    const z1 = clip(Math.ceil(cz + r));
    for (let z = clip(Math.floor(cz - r)); z <= z1; z++) {
      const dz = (z - cz) / r;
      for (let y = clip(Math.floor(cy - r)); y <= y1; y++) {
        const dy = (y - cy) / r;
        const rest = 1 - dz * dz - dy * dy;
        if (rest <= 0) continue;
        for (let x = x0, j = x0 + n * (y + n * z); x <= x1; x++, j++) {
          const dx = (x - cx) / r;
          const d = rest - dx * dx;
          if (d <= 0) continue;
          const w = gain * d * d * d;
          D[j]! += w;
          R[j]! += s[i + 4]! * w;
          G[j]! += s[i + 5]! * w;
          B[j]! += s[i + 6]! * w;
          U[j]! += ux * w;
          V[j]! += uy * w;
          W[j]! += uz * w;
          H[j]! += s[i + 11]! * w;
        }
      }
    }
  }
  const { turbulence, light, shadow, rig } = o.look;
  const t = o.time;
  const lut = noiseCube();
  const wind = 0.13 * turbulence;
  const scale = n / 32;
  const drift = (o.seed % 413) * 0.034;
  const { sin, cos } = Math;
  /* 2. 順著氣流往回找，加上捲起來的雜訊，決定濃度與溫度 */
  for (let z = 1; z < n - 1; z++)
    for (let y = 1; y < n - 1; y++)
      for (let x = 1; x < n - 1; x++) {
        const j = x + n * (y + n * z);
        const d0 = D[j]!;
        if (d0 < 1e-4) continue;
        const px = (lower[0] + (x + 0.5) * cell) * detail;
        const py = (lower[1] + (y + 0.5) * cell) * detail;
        const pz = (lower[2] + (z + 0.5) * cell) * detail;
        const vx =
          U[j]! / d0 + scale * wind * (sin(py * 1.31 - t * 2.3) + cos(pz * 1.81 + t * 1.3));
        const vy =
          V[j]! / d0 + scale * wind * (sin(pz * 1.31 + t * 1.7) + cos(px * 1.81 - t * 2.7));
        const vz =
          W[j]! / d0 +
          scale *
            (wind * (sin(px * 1.31 + t * 2.1) + cos(py * 1.81 - t * 1.1)) +
              (0.235 * H[j]!) / d0 -
              0.0325);
        const fx = x - vx;
        const fy = y - vy;
        const fz = z - vz;
        const i0 = Math.floor(fx);
        const j0 = Math.floor(fy);
        const k0 = Math.floor(fz);
        let d = 0.22 * d0;
        let r = 0.22 * R[j]!;
        let g = 0.22 * G[j]!;
        let b = 0.22 * B[j]!;
        let h = 0.22 * H[j]!;
        for (let c = 0; c < 8; c++) {
          const a1 = c & 1;
          const b1 = (c >> 1) & 1;
          const c1 = (c >> 2) & 1;
          const at = clip(i0 + a1) + n * (clip(j0 + b1) + n * clip(k0 + c1));
          const w =
            0.78 *
            (a1 ? fx - i0 : 1 - fx + i0) *
            (b1 ? fy - j0 : 1 - fy + j0) *
            (c1 ? fz - k0 : 1 - fz + k0);
          d += D[at]! * w;
          r += R[at]! * w;
          g += G[at]! * w;
          b += B[at]! * w;
          h += H[at]! * w;
        }
        const back = 0.7 * cell * detail;
        const qx = px - vx * back + drift;
        const qy = py - vy * back - t * 0.25;
        const qz = pz - vz * back - t * 1.32;
        const fold = cloud(lut, qx * 0.67 + 3.2, qy * 0.67 + 3.2, qz * 0.67 + 3.2) * 1.67;
        const n1 = cloud(lut, qx + fold, qy + fold, qz + fold);
        const k = 2.77 - n1 * 1.23;
        const n2 = cloud(lut, qx * 2.18 + k, qy * 2.18 + k, qz * 2.18 + k);
        const rough =
          (0.51 * n1 + 0.31 * n2 + 0.18 * cloud(lut, qx * 4.74, qy * 4.74, qz * 4.74) - 0.5) *
          turbulence;
        const heat = unit((h / d) * (0.985 + 1.39 * rough));
        const ember = ease((heat - 0.155) / 0.625);
        const fire = ember * ember;
        const white = ease((heat - 0.61) / 0.39);
        const soot = (0.81 + 0.48 * n2) * (1 - 0.8 * fire);
        const [ir, ig, ib] = [r / d, g / d, b / d];
        cr[j] = ir * (0.26 * ember + fire * 2.67) + soot * (0.063 + 0.065 * ir);
        cg[j] = ig * fire * (0.52 + 1.66 * white) + soot * (0.068 + 0.065 * ig);
        cb[j] = ib * fire * (0.13 + 1.23 * white * white) + soot * (0.079 + 0.065 * ib);
        ca[j] = Math.max(0, d * (1 + 3.48 * rough));
      }
  /* 3. 光：太陽、火自己、點光源各走六步看前面有多厚 */
  const data = new Uint8Array(total * 4);
  const soft = rig.softness;
  const read = (f: Float32Array, x: number, y: number, z: number) =>
    f[clip(x) + n * (clip(y) + n * clip(z))]!;
  const thick = (x: number, y: number, z: number) => {
    const near = read(ca, Math.round(x), Math.round(y), Math.round(z));
    if (soft <= 0) return near;
    const i = Math.floor(x);
    const j = Math.floor(y);
    const k = Math.floor(z);
    const [a, b, c] = [x - i, y - j, z - k];
    let v = 0;
    for (let m = 0; m < 8; m++)
      v +=
        read(ca, i + (m & 1), j + ((m >> 1) & 1), k + ((m >> 2) & 1)) *
        (m & 1 ? a : 1 - a) *
        (m & 2 ? b : 1 - b) *
        (m & 4 ? c : 1 - c);
    return mix(near, v, soft);
  };
  const sun = times(sunOf(rig), 1.68);
  const bulb = lampOf(rig, t);
  for (let z = 1; z < n - 1; z++)
    for (let y = 1; y < n - 1; y++)
      for (let x = 1; x < n - 1; x++) {
        const j = x + n * (y + n * z);
        const a = ca[j]!;
        if (a < 5e-5) continue;
        const wx = lower[0] + (x + 0.5) * cell;
        const wy = lower[1] + (y + 0.5) * cell;
        const wz = lower[2] + (z + 0.5) * cell;
        const lx = flame[0] - wx;
        const ly = flame[1] - wy;
        const lz = flame[2] - wz;
        const far = Math.sqrt(lx * lx + ly * ly + lz * lz) + 1e-3;
        const stride = Math.min(2.7, far / (6 * cell));
        const k = stride / far;
        let tau = 0;
        let shade = 0;
        let hr = 0;
        let hg = 0;
        let hb = 0;
        for (let i = 1; i <= 6; i++) {
          shade += thick(x + sun[0] * i, y + sun[1] * i, z + sun[2] * i) * 1.68;
          const qx = x + lx * k * i;
          const qy = y + ly * k * i;
          const qz = z + lz * k * i;
          const g = thick(qx, qy, qz);
          tau += g * stride;
          if (g <= 0) continue;
          const at = clip(Math.round(qx)) + n * (clip(Math.round(qy)) + n * clip(Math.round(qz)));
          const w = (g / (1 + g)) * pass(tau * 0.55 * shadow);
          hr += cr[at]! * w;
          hg += cg[at]! * w;
          hb += cb[at]! * w;
        }
        const e = far * detail * 0.48;
        const near = ((power * light) / (1 + e * e)) * pass(tau * 0.53 * shadow);
        const through = pass(shade * 0.78 * shadow);
        const self = ease((cr[j]! - 0.05) / 0.67);
        const dark = 1 - self;
        const lit =
          0.29 * rig.fill +
          0.93 * rig.key * through +
          soft * 0.25 * rig.key * (1 - through) * Math.sqrt(through);
        const gain = mix(lit, 1, self);
        const halo = 0.32 * light * dark;
        let r = cr[j]! * gain + near * dark + hr * halo;
        let g = cg[j]! * gain + 0.39 * near * dark + hg * halo;
        let b = cb[j]! * gain + 0.134 * near * dark + hb * halo;
        if (bulb > 0) {
          const to: Vec3 = [rig.x - wx, rig.y - wy, rig.z - wz];
          const d = Math.sqrt(dot(to, to)) + 1e-3;
          const q = unit(1 - (d * d) / (rig.reach * rig.reach));
          if (q > 0) {
            const step = Math.min(3, d / (6 * cell));
            let deep = 0;
            for (let i = 1; i <= 6; i++) {
              const m = (step / d) * i;
              deep += thick(x + to[0] * m, y + to[1] * m, z + to[2] * m) * step;
            }
            const w = bulb * q * q * pass(deep * 0.53 * shadow) * dark;
            r += 0.98 * w;
            g += 0.72 * w;
            b += 0.48 * w;
          }
        }
        const cool = Math.max(0, -rig.warmth) * dark;
        const warm = Math.max(0, rig.warmth) * dark;
        const o4 = j * 4;
        data[o4] = pack(r * (1 - 0.69 * cool + 0.62 * warm) * 0.25);
        data[o4 + 1] = pack(g * (1 - 0.18 * cool - 0.31 * warm) * 0.25);
        data[o4 + 2] = pack(b * (1 + 1.52 * cool - 0.75 * warm) * 0.25);
        data[o4 + 3] = pack(1 - pass(a));
      }
  return { size: n, data, lower, cell, detail };
}
