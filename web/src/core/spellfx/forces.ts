/** 風、漩渦、吸力、阻力、地面和球：從出生開始一小步一小步走，走過的路和鏡頭、播放方式無關 */
import type { Timed } from './clock';
import { type Flow, type Grain, pathAt, petalSlip } from './paths';
import type { Forces } from './types';

/** 拖尾分成幾段 */
export const TAIL = 8;
const { sin, cos, sqrt } = Math;
type Three = [number, number, number];

/** 留在球外面、地板上面 */
function outside(p: Three, f: Forces) {
  const R2 = f.sphere * f.sphere;
  const dx = p[0] - f.x;
  const dy = p[1] - f.y;
  let dz = p[2] - f.z;
  const d2 = dx * dx + dy * dy + dz * dz;
  if (f.sphere > 0 && d2 < R2) {
    const k = f.sphere / Math.max(1e-4, sqrt(d2));
    p[0] = f.x + dx * k;
    p[1] = f.y + dy * k;
    p[2] = f.z + (d2 > 1e-8 ? dz * k : f.sphere);
  }
  if (!f.ground || p[2] >= f.floorZ) return;
  p[2] = f.floorZ;
  dz = p[2] - f.z;
  const ax = p[0] - f.x;
  const ay = p[1] - f.y;
  const flat = ax * ax + ay * ay;
  const limit = R2 - dz * dz;
  if (flat >= limit) return;
  const k = sqrt(limit) / Math.max(1e-3, sqrt(flat));
  p[0] = f.x + (flat > 1e-6 ? ax * k : sqrt(limit));
  p[1] = f.y + ay * k;
}
/** 撞到面以後的速度：垂直的部分彈回來，貼著面的部分被磨掉一些 */
function bounce(v: Three, n: Three, f: Forces) {
  const into = v[0] * n[0] + v[1] * n[1] + v[2] * n[2];
  if (into >= 0) return;
  const back = into < -6 ? f.bounce : 0;
  for (let i = 0; i < 3; i++)
    v[i] = (v[i]! - n[i]! * into) * (1 - f.friction) - n[i]! * (into * back);
}

/**
 * 粒子在 age（一生的幾成）和往回 length 為止的 TAIL＋1 個位置，寫進 out（每個 3 個數字，第一個是頭）。
 * 沒有拖尾時只寫第一個。
 */
export function trace(
  l: Timed,
  f: Forces,
  g: Grain,
  age: number,
  length: number,
  flow: Flow,
  out: Float64Array,
): void {
  const steps = Math.min(72, 24 + Math.floor(l.life * 14));
  const dt = l.life / steps;
  const slow = 1 / (1 + f.drag * dt);
  const plan = (t: number, to: Three) => {
    pathAt(l, g, t, flow, to);
    if (l.shape === 'petal') petalSlip(l, g, t, to);
  };
  const at: Three = [0, 0, 0];
  const goal: Three = [0, 0, 0];
  const v: Three = [0, 0, 0];
  const drift: Three = [0, 0, 0];
  const n: Three = [0, 0, 1];
  plan(0, at);
  const pos: Three = [at[0], at[1], at[2]];
  outside(pos, f);
  let mark = l.trail > 0 ? TAIL : 0;
  for (let s = 1; s <= steps; s++) {
    const t = s / steps;
    plan(t, goal);
    const rx = pos[0] - f.x;
    const ry = pos[1] - f.y;
    const rz = pos[2] - f.z;
    const d2 = rx * rx + ry * ry + rz * rz;
    let ax = f.windX;
    let ay = f.windY;
    let az = f.windZ;
    if (d2 < f.range * f.range) {
      const q = 1 - sqrt(d2) / f.range;
      const k = (q * q * (3 - 2 * q)) / sqrt(d2 + 0.0064 * f.range * f.range);
      ax += (-ry * f.spin - rx * f.pull) * k;
      ay += (rx * f.spin - ry * f.pull) * k;
      az -= rz * f.pull * k;
    }
    if (f.gust > 0) {
      /* 平順、不會把粒子擠在一起的風：每個方向只看另外兩個軸 */
      const u = t * l.life * 2.5 + g.phase * 0.35;
      ax += f.gust * sin(pos[1] * 0.031 + pos[2] * 0.012 + u);
      ay += f.gust * cos(pos[0] * 0.024 - pos[2] * 0.019 - u * 1.3);
      az += f.gust * sin(pos[0] * 0.016 + pos[1] * 0.028 + u * 0.8);
    }
    const force: Three = [ax, ay, az];
    for (let i = 0; i < 3; i++)
      v[i] = ((goal[i]! - at[i]!) / dt + drift[i]! + force[i]! * dt) * slow;
    const step: Three = [v[0] * dt, v[1] * dt, v[2] * dt];
    /* 這一步裡什麼時候碰到地板或球 */
    let hit = 1;
    n[0] = 0;
    n[1] = 0;
    n[2] = 1;
    if (f.ground && step[2] < 0 && pos[2] + step[2] < f.floorZ) hit = (f.floorZ - pos[2]) / step[2];
    const a = step[0] * step[0] + step[1] * step[1] + step[2] * step[2];
    const b = rx * step[0] + ry * step[1] + rz * step[2];
    if (f.sphere > 0 && a > 1e-6 && b < 0) {
      const disc = b * b - a * (d2 - f.sphere * f.sphere);
      const entry = disc > 0 ? Math.max(0, (-b - sqrt(disc)) / a) : 1;
      if (entry < hit) {
        hit = entry;
        n[0] = (rx + step[0] * hit) / f.sphere;
        n[1] = (ry + step[1] * hit) / f.sphere;
        n[2] = (rz + step[2] * hit) / f.sphere;
      }
    }
    if (hit < 1) bounce(v, n, f);
    while (mark >= 0) {
      const target = (age - length * (mark / TAIL)) * steps;
      if (target > s && s < steps) break;
      const part = Math.max(0, target - (s - 1));
      const before = Math.min(part, hit);
      const after = part - before;
      const p: Three = [
        pos[0] + step[0] * before + v[0] * dt * after,
        pos[1] + step[1] * before + v[1] * dt * after,
        pos[2] + step[2] * before + v[2] * dt * after,
      ];
      outside(p, f);
      out.set(p, mark * 3);
      mark--;
    }
    if (mark < 0) return;
    for (let i = 0; i < 3; i++) {
      pos[i] = pos[i]! + step[i]! * hit + v[i]! * dt * (1 - hit);
      drift[i] = v[i]! - (goal[i]! - at[i]!) / dt;
      at[i] = goal[i]!;
    }
    outside(pos, f);
  }
}
