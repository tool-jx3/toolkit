/**
 * 煙和火的流體：粒子帶著溫度，在 18×18×18 的格子上互相推擠（熱的往上、不可壓縮）。
 * 一生固定算 96 步，每一步的位置都留下來，所以拖時間軸不用重算。單位是「一顆的大小」。
 */
import type { Timed } from './clock';
import { ease, rand, TAU, unit } from './math';
import type { Vec3 } from './types';

export const GAS_STEPS = 96;
/** 熄掉的時候最多再走幾成 */
const LINGER = 0.44;
const N = 18;
const CELLS = N * N * N;
const LAYER = N * N;
const { sin, cos, sqrt, floor } = Math;

/** 煙的五種樣子 */
const modeOf = (l: Timed) => ({
  dust: l.shape === 'dust',
  blast: l.shape === 'star' || l.shape === 'dust',
  sparks: l.shape === 'spark',
  jet: l.shape === 'shard',
  cold: l.shape === 'mist' || l.shape === 'dust',
});
/** 噴口（或石頭）走到哪裡 */
export function gasOrigin(l: Timed, t: number): Vec3 {
  const u = unit(t);
  const d = 1 - u;
  return [d * l.radius, 0, d * l.height + l.offset - 0.5 * l.gravity * l.life * l.life * u * d];
}

const weight = new Float32Array(CELLS);
const heat = new Float32Array(CELLS);
const press = new Float32Array(CELLS);
const div = new Float32Array(CELLS);
const vx = new Float32Array(CELLS);
const vy = new Float32Array(CELLS);
const vz = new Float32Array(CELLS);
const basis = new Float32Array(8);
const NEAR = [0, 1, N, N + 1, LAYER, LAYER + 1, LAYER + N, LAYER + N + 1];

/** 這一點在哪一格、八個角各佔多少；在外面回傳 −1 */
function cellOf(x: number, y: number, z: number): number {
  if (!(x >= 1 && x < 16 && y >= 1 && y < 16 && z >= 1 && z < 16)) return -1;
  const i = floor(x);
  const j = floor(y);
  const k = floor(z);
  const u = x - i;
  const v = y - j;
  const w = z - k;
  for (let c = 0; c < 8; c++)
    basis[c] = (c & 1 ? u : 1 - u) * (c & 2 ? v : 1 - v) * (c & 4 ? w : 1 - w);
  return i + N * j + LAYER * k;
}
function solveGrid() {
  for (let k = 0; k < CELLS; k++) {
    const w = weight[k]!;
    if (w <= 1e-5) continue;
    vx[k]! /= w;
    vy[k]! /= w;
    vz[k] = (vz[k]! + 0.47 * heat[k]!) / w;
  }
  const inside = (each: (k: number) => void) => {
    for (let z = 1; z < N - 1; z++)
      for (let y = 1; y < N - 1; y++)
        for (let k = 1 + N * y + LAYER * z, end = k + N - 2; k < end; k++) each(k);
  };
  inside((k) => {
    div[k] =
      0.5 * (vx[k + 1]! - vx[k - 1]! + vy[k + N]! - vy[k - N]! + vz[k + LAYER]! - vz[k - LAYER]!);
  });
  for (let pass = 0; pass < 5; pass++)
    inside((k) => {
      press[k] =
        (press[k + 1]! +
          press[k - 1]! +
          press[k + N]! +
          press[k - N]! +
          press[k + LAYER]! +
          press[k - LAYER]! -
          div[k]!) /
        6;
    });
  inside((k) => {
    vx[k]! -= 0.5 * (press[k + 1]! - press[k - 1]!);
    vy[k]! -= 0.5 * (press[k + N]! - press[k - N]!);
    vz[k]! -= 0.5 * (press[k + LAYER]! - press[k - LAYER]!);
  });
}

/** 一層煙從頭到尾的每一步 */
export class GasRun {
  readonly count: number;
  /** 每一粒什麼時候出來（0～1） */
  readonly born: Float32Array;
  /** 每一步每一粒：位置 3、溫度 */
  readonly #frames: Float32Array[] = [];
  readonly #l: Timed;
  readonly #seed: number;
  #now: Float32Array;
  #speed: Float32Array;

  constructor(l: Timed, seed: number) {
    this.#l = l;
    this.#seed = seed;
    this.count = l.count;
    const m = modeOf(l);
    this.born = Float32Array.from(
      { length: l.count },
      (_, i) => rand(seed + 13 * i) * (m.dust ? 0.072 : m.blast ? 0.145 : 0.96),
    );
    this.#now = new Float32Array(l.count * 4);
    this.#speed = new Float32Array(l.count * 3);
  }
  /** 第 i 粒在 t（0～1.44）的位置與溫度（單位：一顆的大小） */
  at(t: number, i: number, out: Float32Array | number[]): void {
    const s = Math.max(0, Math.min(1 + LINGER, t)) * GAS_STEPS;
    const k = floor(s);
    this.#until(k + 1);
    const a = this.#frames[k - 1];
    const b = this.#frames[k]!;
    const f = s - k;
    const j = i * 4;
    /* 剛出來的那一步沒有上一步 */
    const fresh = !a || k / GAS_STEPS <= this.born[i]!;
    for (let c = 0; c < 4; c++) {
      const to = b[j + c]!;
      const from = fresh ? to : a![j + c]!;
      out[c] = from + (to - from) * f;
    }
  }
  #until(steps: number) {
    while (this.#frames.length < steps) this.#step();
  }
  #birth(i: number) {
    const l = this.#l;
    const m = modeOf(l);
    const id = this.#seed + 13 * i;
    const a = TAU * rand(id + 1);
    const h = rand(id + 2) * 2 - 1;
    const ring = sqrt(1 - h * h);
    let n: Vec3 = [ring * cos(a), ring * sin(a), h];
    let speed = (m.blast ? 15.5 : 2.85) * (0.4 + 1.4 * l.spread) * (0.35 + rand(id + 3));
    let warm = 0.73 + 0.45 * rand(id + 5);
    if (m.dust) {
      /* 貼著地面往外滾的一圈塵 */
      n = [cos(a), sin(a), 0.012 + 0.038 * h];
      speed =
        (31 + 38.5 * l.spread) *
        (0.62 + 0.4 * rand(id + 3)) *
        (0.89 + 0.13 * cos(6 * a) + 0.065 * sin(13 * a));
      warm = 0;
    } else if (m.blast) {
      /* 爆炸分成九團，有快有慢，才不會是一顆圓球 */
      const tag = this.#seed + 151 * (i % 9);
      const b = TAU * rand(tag + 17);
      const lift = rand(tag + 21);
      const z = 2.9 * lift * lift - 0.21;
      const d = sqrt(1 + z * z);
      const mix = 0.68 * (0.63 + 0.37 * l.spread);
      const dir: Vec3 = [cos(b) / d, sin(b) / d, z / d];
      const p = n.map((v, c) => v * (1 - mix) + dir[c]! * mix) as unknown as Vec3;
      const k = 1 / sqrt(p[0] * p[0] + p[1] * p[1] + p[2] * p[2] + 1e-8);
      n = [p[0] * k, p[1] * k, p[2] * k];
      speed *= 0.62 + 0.83 * rand(tag + 11);
      warm *= 0.67 + 0.49 * rand(tag + 12);
    }
    if (m.sparks && i % 5 === 0) speed *= 4.5;
    const o = gasOrigin(l, this.born[i]!);
    const far = (m.blast ? 0.46 : 1) * sqrt(rand(id + 4));
    const lift = m.dust ? 0.6 : m.blast ? 2.4 : m.jet ? 13 : 0.4;
    for (let c = 0; c < 3; c++) {
      this.#now[i * 4 + c] = o[c]! / l.size + n[c]! * far;
      this.#speed[i * 3 + c] = n[c]! * speed + (c === 2 ? lift : 0);
    }
    this.#now[i * 4 + 3] = warm;
  }
  #step() {
    const l = this.#l;
    const m = modeOf(l);
    const step = this.#frames.length;
    const t = (step + 1) / GAS_STEPS;
    const now = this.#now;
    const speed = this.#speed;
    const c = gasOrigin(l, t).map((v) => v / l.size) as unknown as Vec3;
    for (const a of [weight, heat, press, vx, vy, vz]) a.fill(0);
    const grid = (i: number, axis: 0 | 1 | 2) =>
      (now[i * 4 + axis]! - c[axis]) * 1.27 + (axis === 2 ? 5.4 : 8.5);
    for (let i = 0; i < this.count; i++) {
      if (t < this.born[i]!) continue;
      if (step / GAS_STEPS <= this.born[i]!) this.#birth(i);
      const k = cellOf(grid(i, 0), grid(i, 1), grid(i, 2));
      if (k < 0) continue;
      for (let j = 0; j < 8; j++) {
        const at = k + NEAR[j]!;
        const w = basis[j]!;
        weight[at]! += w;
        vx[at]! += speed[i * 3]! * w;
        vy[at]! += speed[i * 3 + 1]! * w;
        vz[at]! += speed[i * 3 + 2]! * w;
        heat[at]! += now[i * 4 + 3]! * w;
      }
    }
    solveGrid();
    const phase = t * 7;
    const curl = 0.04 + 0.11 * l.spread;
    const drag = m.blast ? 0.981 : 0.975;
    const before = gasOrigin(l, t - 1 / GAS_STEPS);
    for (let i = 0; i < this.count; i++) {
      if (t < this.born[i]!) continue;
      const p = i * 4;
      const v = i * 3;
      const age = t - this.born[i]!;
      const x = now[p]! - c[0];
      const y = now[p + 1]! - c[1];
      const z = now[p + 2]! - c[2];
      const k = cellOf(grid(i, 0), grid(i, 1), grid(i, 2));
      if (k >= 0) {
        let gx = 0;
        let gy = 0;
        let gz = 0;
        let warm = 0;
        for (let j = 0; j < 8; j++) {
          const at = k + NEAR[j]!;
          const w = basis[j]!;
          gx += vx[at]! * w;
          gy += vy[at]! * w;
          gz += vz[at]! * w;
          warm += (w * heat[at]!) / (weight[at]! + 1e-5);
        }
        let f = 0.26;
        if (m.dust) f = 0.025 + 0.19 * ease(age * 3.3);
        else if (m.blast) f = 0.065 + 0.35 * ease(age * 4);
        else if (m.sparks && i % 5 === 0) f = 0.042;
        speed[v]! += (gx - speed[v]!) * f;
        speed[v + 1]! += (gy - speed[v + 1]!) * f;
        speed[v + 2]! += (gz - speed[v + 2]!) * f;
        now[p + 3]! += (warm - now[p + 3]!) * 0.025;
      }
      const spin = (l.turns * 0.085) / (1 + 0.16 * (x * x + y * y + z * z));
      let sx = speed[v]! * drag + curl * (sin(1.95 * y + phase) + cos(2.1 * z - phase)) - y * spin;
      let sy =
        speed[v + 1]! * drag + curl * (sin(1.8 * z - phase) + cos(2.24 * x + phase)) + x * spin;
      let sz =
        speed[v + 2]! * drag + curl * (sin(2.1 * x - phase) + cos(1.87 * y)) + 0.14 * now[p + 3]!;
      if (m.dust) {
        const brake = 1 - 0.036 * ease(age * 4.5);
        sx *= brake;
        sy *= brake;
        sz = 0.92 * sz + 0.12 * ease(age * 7);
      }
      let px = now[p]! + sx / GAS_STEPS;
      let py = now[p + 1]! + sy / GAS_STEPS;
      let pz = now[p + 2]! + sz / GAS_STEPS;
      if (l.obstacle > 0 && t <= 1) {
        /* 不穿過石頭，貼著它繞過去 */
        const r = l.obstacle / l.size;
        const dx = px - c[0];
        const dy = py - c[1];
        const dz = pz - c[2];
        const d = sqrt(dx * dx + dy * dy + dz * dz) + 1e-6;
        if (d < r) {
          const n = [dx / d, dy / d, dz / d] as const;
          const go = c.map((q, a) => (q - before[a]! / l.size) * GAS_STEPS) as unknown as Vec3;
          const into = (sx - go[0]) * n[0] + (sy - go[1]) * n[1] + (sz - go[2]) * n[2];
          if (into < 0) {
            sx -= n[0] * into;
            sy -= n[1] * into;
            sz -= n[2] * into;
          }
          px = c[0] + n[0] * r;
          py = c[1] + n[1] * r;
          pz = c[2] + n[2] * r;
        }
      }
      if (m.blast && l.offset >= 0 && pz < 0) {
        /* 碰到地面往外攤開 */
        const d = sqrt(x * x + y * y) + 1e-6;
        pz *= -0.3;
        sx += (x / d) * Math.abs(sz) * 0.34;
        sy += (y / d) * Math.abs(sz) * 0.34;
        sz = Math.abs(sz) * 0.32;
      }
      now[p] = px;
      now[p + 1] = py;
      now[p + 2] = pz;
      now[p + 3]! *= m.blast ? 0.975 : 0.969;
      speed[v] = sx;
      speed[v + 1] = sy;
      speed[v + 2] = sz;
    }
    this.#frames.push(now.slice());
  }
  /** 這一刻往哪裡飛（火星拉長用）：拿前後兩步相減 */
  heading(t: number, i: number): Vec3 {
    const k = Math.max(1, Math.min(this.#frames.length - 1, floor(t * GAS_STEPS)));
    this.#until(k + 1);
    const a = this.#frames[k - 1]!;
    const b = this.#frames[k]!;
    const j = i * 4;
    return [b[j]! - a[j]!, b[j + 1]! - a[j + 1]!, b[j + 2]! - a[j + 2]!];
  }
}

const KEYS = [
  'count',
  'shape',
  'size',
  'radius',
  'height',
  'offset',
  'gravity',
  'life',
  'turns',
] as const;
const runs = new Map<string, GasRun>();
const KEEP = 24;
/** 同樣設定的煙只算一次 */
export function gasRun(l: Timed, seed: number): GasRun {
  const key = [seed, l.spread, l.obstacle, ...KEYS.map((k) => l[k])].join('|');
  let run = runs.get(key);
  if (run) runs.delete(key);
  else run = new GasRun(l, seed);
  runs.set(key, run);
  if (runs.size > KEEP) runs.delete(runs.keys().next().value!);
  return run;
}
