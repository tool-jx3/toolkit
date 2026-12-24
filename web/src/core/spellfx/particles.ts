/** 把一層的粒子、冰柱、火球、碎片變成四邊形 */
import type { Moment, Timed } from './clock';
import { TAIL, trace } from './forces';
import { add, dot, ease, mixRgb, rand, rgbOf, TAU, times, unit } from './math';
import { boltLight, type Flow, grainOf, pathAt, petalAxes, petalSlip } from './paths';
import type { Quads } from './quads';
import type { Rgb, Vec3 } from './types';

/** 一層要畫的時候需要知道的 */
export interface Shot {
  l: Timed;
  m: Moment;
  seed: number;
  /** 這一層自己方向的鏡頭 */
  right: Vec3;
  up: Vec3;
  /** 一個像素等於這一層的幾公分（太細的線加寬到看得見） */
  pixel: number;
  aim: Flow['aim'];
}
/** 顏色有沒有被關鍵點固定住 */
export const tints = (s: Shot): [Rgb, Rgb] => {
  const a = rgbOf(s.l.color);
  const b = rgbOf(s.l.endColor);
  if (s.m.color === null) return [a, b];
  const c = mixRgb(a, b, s.m.color);
  return [c, c];
};
/** 和鏡頭平行、垂直於這個方向 */
export function sideOf(x: number, y: number, z: number, right: Vec3, up: Vec3, out: number[]) {
  const a = x * right[0] + y * right[1] + z * right[2];
  const b = x * up[0] + y * up[1] + z * up[2];
  const k = 1 / Math.sqrt(a * a + b * b + 1e-10);
  for (let i = 0; i < 3; i++) out[i] = (up[i]! * a - right[i]! * b) * k;
}

const SPARK = { spark: 0, star: 1, mist: 2, shard: 3, dust: 2, petal: 0 } as const;
/** 粒子的畫法編號：0～3 是一點，4～7 是拖尾，8 花瓣，9 閃電 */
export const PETAL = 8;
export const BOLT = 9;
const trail = new Float64Array((TAIL + 1) * 3);
const next = [0, 0, 0];

export function emitParticles(q: Quads, s: Shot): void {
  const { l, m, right, up } = s;
  const local = (m.time - l.delay) / l.life;
  const clock = unit(local);
  const bolt = l.motion === 'bolt';
  const flight = l.motion === 'arc' || l.motion === 'surge';
  const once = l.motion === 'burst' || l.motion === 'nova';
  const inward = l.motion === 'infall' || l.motion === 'gather';
  if (local < 0 || (clock >= 1 && (inward || bolt || flight))) return;
  const mass = ease(clock * 6) * (1 - ease((clock - 0.745) / 0.255));
  const flow: Flow = { right, up, mass, clock, aim: s.aim };
  const [from, to] = tints(s);
  const layer: Timed = { ...l, radius: m.radius, size: m.size };
  const tailed = l.trail > 0;
  const petal = l.shape === 'petal';
  const spread = l.spread * 0.46;
  for (let i = 0; i < l.count; i++) {
    const g = grainOf(s.seed, i);
    let age: number;
    if (bolt) age = 1;
    else if (flight) age = unit((clock - g.phase * spread) / (1 - spread));
    else if (once) age = unit(local - 0.085 * g.phase * l.spread);
    else {
      age = inward ? g.phase + clock * (1.3 + 0.46 * g.reach) + 0.7 * clock ** 4 : local + g.phase;
      age -= Math.floor(age);
    }
    let fade: number;
    if (bolt) fade = boltLight(clock, g.phase);
    else {
      fade = ease(age * (once ? 80 : 9)) * ease((1 - age) * (inward || flight ? 14 : 4));
      if (inward) fade *= ease(mass * 3);
    }
    if (fade <= 0) continue;
    const grow = inward ? Math.sqrt(mass) : 1;
    const half =
      (bolt ? m.size + 6 : m.size) * (0.55 + 0.75 * g.bright) * (0.65 + 0.35 * fade) * grow;
    const energy = m.glow * fade * (0.35 + 0.85 * g.bright);
    const r = from[0] + (to[0] - from[0]) * age;
    const gr = from[1] + (to[1] - from[1]) * age;
    const b = from[2] + (to[2] - from[2]) * age;
    const length = bolt ? 1 : Math.min(age, l.trail / l.life);
    if (l.forces) trace(layer, l.forces, g, age, length, flow, trail);
    else {
      pathAt(layer, g, age, flow, trail);
      if (petal) petalSlip(layer, g, age, trail);
    }
    const [x, y, z] = [trail[0]!, trail[1]!, trail[2]!];
    if (!tailed) {
      if (petal) {
        q.paint(r, gr, b, energy, PETAL, 0);
        const [a, c] = petalAxes(g, age, half);
        q.card([x, y, z], a, c);
        continue;
      }
      const w = Math.hypot(half, 1.6 * s.pixel);
      const k = half / w;
      q.paint(r, gr, b, energy * k * k, SPARK[l.shape], 0);
      for (const [u, v] of CORNERS)
        q.corner(
          x + (right[0] * u + up[0] * v) * w,
          y + (right[1] * u + up[1] * v) * w,
          z + (right[2] * u + up[2] * v) * w,
          u,
          v,
        );
      continue;
    }
    if (!l.forces)
      for (let j = 1; j <= TAIL; j++) {
        pathAt(layer, g, age - length * (j / TAIL), flow, next);
        trail.set(next, j * 3);
      }
    const kind = bolt ? BOLT : 4 + SPARK[l.shape];
    for (let j = 0; j <= TAIL; j++) {
      const v = j / TAIL;
      const p = Math.min(j, TAIL - 1) * 3;
      sideOf(
        trail[p]! - trail[p + 3]!,
        trail[p + 1]! - trail[p + 4]!,
        trail[p + 2]! - trail[p + 5]!,
        right,
        up,
        next,
      );
      const thin = half * (1 - 0.68 * v);
      const w = bolt ? thin : Math.hypot(thin, 1.6 * s.pixel);
      const k = j * 3;
      if (j > 0) {
        /* 這一段的後兩個角 */
        q.corner(
          trail[k]! + next[0]! * w,
          trail[k + 1]! + next[1]! * w,
          trail[k + 2]! + next[2]! * w,
          1,
          v,
        );
        q.corner(
          trail[k]! - next[0]! * w,
          trail[k + 1]! - next[1]! * w,
          trail[k + 2]! - next[2]! * w,
          -1,
          v,
        );
      }
      if (j < TAIL) {
        q.paint(r, gr, b, energy * (thin / w), kind, bolt ? g.heading : 0);
        q.corner(
          trail[k]! - next[0]! * w,
          trail[k + 1]! - next[1]! * w,
          trail[k + 2]! - next[2]! * w,
          -1,
          v,
        );
        q.corner(
          trail[k]! + next[0]! * w,
          trail[k + 1]! + next[1]! * w,
          trail[k + 2]! + next[2]! * w,
          1,
          v,
        );
      }
    }
  }
}
const CORNERS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const;

/** 畫法：0 立體冰柱、1 平的冰、2 火球 */
export const CRYSTAL = 0;
export const ICE = 1;
export const FIRE = 2;
/** 一根根長出來的冰，或滾上去的火球 */
export function emitGrowth(q: Quads, s: Shot): void {
  const { l, m, right, up } = s;
  const ice = l.motion === 'ice';
  const clock = (m.time - l.delay) / l.life;
  if (clock < 0 || clock >= 1) return;
  const [from, to] = tints(s);
  for (let i = 0; i < l.count; i++) {
    const g = grainOf(s.seed, i);
    const late = 0.18 * g.phase * l.spread;
    const t = unit((clock - late) / (1 - late));
    const a = TAU * g.heading;
    const far = m.radius * Math.sqrt(g.reach) * (0.34 + 0.66 * l.spread);
    const growth = ease(t * (ice ? 4.5 : 3.5));
    const h = l.height * (1 - 0.54 * g.reach + 0.28 * g.sway);
    const w = m.size * (0.55 + 0.65 * g.bright);
    const axis: Vec3 = [Math.cos(a), Math.sin(a), 0];
    const energy = m.glow * (0.65 + 0.55 * g.bright);
    const tint = mixRgb(from, to, t).map((c) => c * (0.78 + 0.22 * g.bright)) as Rgb;
    if (!ice) {
      const c = add(times(axis, far * growth), [0, 0, l.offset + h * (0.24 * growth + t * t)]);
      const k = w * Math.sqrt(growth);
      q.paint(...tint, energy, FIRE, t);
      q.card(c, times(right, k * (0.82 + 0.55 * t)), times(up, k * (0.87 + 0.64 * t)));
      continue;
    }
    const alive = growth * ease((1 - t) * 5);
    if (alive <= 0.001) continue;
    const root = add(times(axis, far), [0, 0, l.offset]);
    const rise = times(add(times(axis, far * 0.45), [0, 0, h * 0.5]), alive);
    if (l.shape === 'shard') {
      crystal(q, s, root, rise, axis, w * Math.sqrt(alive), g.phase, tint, energy * alive);
      continue;
    }
    sideOf(rise[0], rise[1], rise[2], right, up, next);
    q.paint(...tint, energy, ICE, t);
    q.card(add(root, rise), times(next as unknown as Vec3, w), rise);
  }
}
/** 四面的柱子加上削尖的頭 */
function crystal(
  q: Quads,
  s: Shot,
  root: Vec3,
  rise: Vec3,
  axis: Vec3,
  width: number,
  phase: number,
  tint: Rgb,
  energy: number,
) {
  const across: Vec3 = [-axis[1], axis[0], 0];
  const length = Math.sqrt(dot(rise, rise) + 1e-6);
  const lean = dot(rise, axis) / length;
  const along: Vec3 = [(axis[0] * rise[2]) / length, (axis[1] * rise[2]) / length, -lean];
  const shoulder = 0.52 + 0.16 * Math.sin(11 * phase);
  const neck = add(root, rise, 1 + shoulder);
  const tip = add(root, rise, 2);
  for (let i = 0; i < 4; i++) {
    const a = TAU * (phase + i / 4);
    const p = add(times(across, Math.cos(a)), along, Math.sin(a));
    const o = add(times(along, Math.cos(a)), across, -Math.sin(a));
    const n = times(add(p, o), Math.SQRT1_2);
    const lit = n[0] * -0.46 + n[1] * 0.41 + n[2] * 0.79;
    const graze = ease(2.3 * (dot(n, s.right) ** 2 + dot(n, s.up) ** 2 - 0.55));
    const face = (v: Vec3, x: number, y: number) => q.corner(v[0], v[1], v[2], x, y);
    q.paint(...tint, energy * (0.48 + 0.31 * lit + 0.28 * graze), CRYSTAL, 0);
    face(add(root, p, 0.58 * width), -1, -1);
    face(add(root, o, 0.58 * width), 1, -1);
    face(add(neck, o, width), 1, shoulder);
    face(add(neck, p, width), -1, shoulder);
    q.paint(...tint, energy * (0.87 - 0.33 * lit + 0.26 * graze), CRYSTAL, 0);
    face(add(neck, p, width), -1, shoulder);
    face(add(neck, o, width), 1, shoulder);
    face(tip, 0, 1);
    face(tip, 0, 1);
  }
}

/** 八面的碎塊：拋出去、落地、彈幾下、滾 */
export function emitDebris(q: Quads, s: Shot): void {
  const { l, m } = s;
  const t = (m.time - l.delay) / l.life;
  if (t < 0 || t >= 1) return;
  const [from, to] = tints(s);
  const fall = l.gravity < 0;
  const g = Math.abs(l.gravity) + 0.01;
  for (let i = 0; i < l.count; i++) {
    const id = s.seed + i * 23;
    const late = 0.095 * l.spread * rand(id);
    const age = unit((t - late) / (1 - late));
    const big = rand(id + 2);
    const size = m.size * (0.31 + 1.07 * big * big) * ease(age * 37) * ease((1 - age) * 4.3);
    if (size <= 0) continue;
    /* 一段一段的拋物線，任何時間都能直接算 */
    let left = age * l.life;
    let speed = (m.radius * (1 + l.spread * (1.4 * rand(id + 3) - 0.87))) / l.life;
    let base = Math.max(0, l.offset);
    const peak = Math.abs(l.height) * (1 - l.spread * 0.91 * rand(id + 4));
    let vz = fall ? Math.sqrt(2 * g * peak) : peak / l.life;
    let far = 0;
    let rolled = 0;
    let z = base;
    for (let k = 0; k < 4; k++) {
      const hit = fall ? (vz + Math.sqrt(vz * vz + 2 * g * base)) / g : l.life;
      const dt = Math.min(hit, left);
      z = base + vz * dt + 0.5 * l.gravity * dt * dt;
      far += dt * speed;
      rolled += dt / (1 + k * 0.59);
      if (left <= hit) break;
      left -= hit;
      speed *= 0.64;
      vz = Math.abs(vz - g * hit) * (0.27 + 0.14 * rand(id + 5));
      base = 0;
      z = 0;
    }
    const a = TAU * rand(id + 1);
    const out: Vec3 = [Math.cos(a), Math.sin(a), 0];
    const side: Vec3 = [-out[1], out[0], 0];
    const c: Vec3 = [far * out[0], far * out[1], z + size * 0.62];
    const turn = TAU * (rand(id + 6) + (l.turns * rolled * (0.55 + 1.42 * rand(id + 7))) / l.life);
    const long = add(times(out, Math.cos(turn)), [0, 0, 1], Math.sin(turn));
    const top = add([0, 0, Math.cos(turn)], out, -Math.sin(turn));
    const roll = 0.68 * turn;
    const x = times(long, size * (0.52 + rand(id + 8)));
    const y = times(
      add(times(side, Math.cos(roll)), top, Math.sin(roll)),
      size * (0.42 + 0.53 * rand(id + 9)),
    );
    const w = times(
      add(times(top, Math.cos(roll)), side, -Math.sin(roll)),
      size * (0.57 + 0.88 * rand(id + 10)),
    );
    const cool = (1 - age) * (1 - age);
    q.paint(...mixRgb(from, to, age), 0.003 + m.glow * (0.37 + 0.9 * rand(id + 11)) * cool, 0, 0);
    for (let face = 0; face < 8; face++) {
      const [i1, i2, i3] = [face & 1 ? -1 : 1, face & 2 ? -1 : 1, face & 4 ? -1 : 1];
      const A = add(c, x, i1);
      const B = add(c, y, i2);
      const C = add(c, w, i3);
      q.corner(A[0], A[1], A[2], 0.23 + 0.025 * i1, 0.44);
      q.corner(B[0], B[1], B[2], 0.61 + 0.12 * i2, 0.23);
      q.corner(C[0], C[1], C[2], 0.69 + 0.08 * i3, 0.79);
      q.corner(C[0], C[1], C[2], 0.69 + 0.08 * i3, 0.79);
    }
  }
}
