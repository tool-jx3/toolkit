/** 一粒粒子在它的一生裡走到哪裡。每一種動作一條公式，任何時間都可以直接算，不用從頭播。 */

import type { Timed } from './clock';
import { ease, rand, TAU } from './math';
import type { Vec3 } from './types';

/** 每一粒自己的幾個亂數 */
export interface Grain {
  phase: number;
  heading: number;
  reach: number;
  /** −1～1 */
  sway: number;
  bright: number;
  /** 分成三股的第幾股 */
  band: number;
}
export const grainOf = (seed: number, i: number): Grain => {
  const id = seed + i * 13;
  return {
    phase: rand(id),
    heading: rand(id + 1),
    reach: rand(id + 2),
    sway: rand(id + 3) * 2 - 1,
    bright: rand(id + 4),
    band: (i % 3) / 3,
  };
};
/** 這一刻整層的狀況 */
export interface Flow {
  right: Vec3;
  up: Vec3;
  /** 黑洞的吸力長到幾成 */
  mass: number;
  /** 這一層走到幾成 */
  clock: number;
  /** 試放時：拖尾從哪裡飛到原點、往哪邊散開 */
  aim: { from: Vec3; side: Vec3 } | null;
}
export type Point = Float64Array | number[];
const { sin, cos, sqrt } = Math;

/** 閃電：同一條主幹，往外分岔 */
function bolt(l: Timed, g: Grain, t: number, clock: number, out: Point) {
  const drift = 0.49 * sin(5.6 * clock) + 0.11 * sin(14.7 * clock);
  const bend = t * (1 - t);
  const fork = ease((t - 0.09 - 0.32 * g.phase) * 1.95);
  const arc = TAU * g.heading + 0.12 * sin(7.1 * clock + g.phase * TAU);
  const branch = l.spread * (0.22 + 0.68 * g.reach) * fork;
  const jag = fork * (0.025 + 0.093 * l.spread) * sin(41 * t + 17 * g.phase + drift);
  const x = bend * (0.64 * sin(10.7 * t + drift) + 0.27 * sin(29.6 * t - drift));
  const y = bend * (0.54 * cos(12.5 * t - drift) + 0.25 * sin(23.8 * t + drift));
  out[0] = l.radius * (x + branch * cos(arc) + jag);
  out[1] = l.radius * (y + branch * sin(arc) - 0.58 * jag);
  out[2] = l.offset + l.height * t * (1 - 0.43 * l.spread * fork * (g.sway + 1));
}
/** 閃電亮的程度：閃一下、留一點、再閃 */
export function boltLight(clock: number, phase: number): number {
  const flare = 0.5 + 0.5 * cos(27 * clock + 0.9 * phase + 0.6 * sin(13 * clock));
  const rest = 0.31 + 0.13 * sin(12 * clock + TAU * phase);
  return ease(clock * 45) * ease((1 - clock) * 2.6) * (rest + 0.67 * flare * flare);
}
/** 往中心聚 */
function gather(l: Timed, g: Grain, t: number, out: Point) {
  const range = (0.64 + 0.36 * g.reach) * (1 - t * t);
  const angle =
    TAU * (g.heading + l.turns * t * (0.29 + 0.71 * t)) +
    0.17 * l.spread * sin(TAU * (g.phase + t));
  const latitude = g.sway * l.spread;
  const far = l.radius * range * sqrt(1 - latitude * latitude);
  out[0] = cos(angle) * far;
  out[1] = sin(angle) * far;
  out[2] =
    l.offset +
    l.height * range * (latitude + 0.24 * sin(2 * angle + g.phase * TAU)) +
    0.5 * l.gravity * l.life * l.life * t * (1 - t);
}
/** 被黑洞吸進去：盤面是斜的，光線在它旁邊會彎（跟著鏡頭算） */
function infall(l: Timed, g: Grain, t: number, f: Flow, out: Point) {
  const phi = TAU * (g.heading + l.turns * t * (0.42 + 0.58 * t));
  const far = l.radius * (1 - 0.985 * t * t) * (0.69 + 0.31 * g.reach);
  const a = cos(phi) * far;
  const b = (l.spread * sin(phi) + 0.021 * g.sway) * far;
  const c = sin(phi) * sqrt(1 - l.spread * l.spread) * far;
  const px = 0.894 * a - 0.134 * b - 0.428 * c;
  const py = 0.36 * a - 0.352 * b + 0.863 * c;
  const pz = 0.268 * a + 0.926 * b + 0.267 * c;
  const { right: r, up: u } = f;
  const x = px * r[0] + py * r[1] + pz * r[2];
  const y = px * u[0] + py * u[1] + pz * u[2];
  const h = l.height * (1 + 0.024 * g.sway);
  const m = f.mass * 0.5 * (1 + sqrt(1 + (4 * h * h) / (x * x + y * y + 0.001)));
  const tilt = 0.025 * g.sway;
  const sx = (x * cos(tilt) - y * sin(tilt)) * m;
  const sy = (x * sin(tilt) + y * cos(tilt)) * m;
  for (let i = 0; i < 3; i++) out[i] = r[i]! * sx + u[i]! * sy;
  out[2]! += l.offset;
}

export function pathAt(l: Timed, g: Grain, t: number, f: Flow, out: Point): void {
  const s = l.spread;
  let a = TAU * (g.heading + t * l.turns);
  let r = l.radius * (1 - s * g.reach);
  let z = l.height * t;
  const slow = 1 - (1 - t) * (1 - t) * (1 - t);
  switch (l.motion) {
    case 'bolt':
      bolt(l, g, t, f.clock, out);
      return;
    case 'gather':
      gather(l, g, t, out);
      return;
    case 'infall':
      infall(l, g, t, f, out);
      return;
    case 'arc': {
      const up = l.offset + 4 * t * (1 - t) * l.height * (1 + 0.26 * g.sway * s);
      const wide = l.radius * s * g.sway * 0.17;
      if (f.aim)
        for (let i = 0; i < 3; i++) out[i] = f.aim.from[i]! * (1 - t) + f.aim.side[i]! * wide;
      else {
        out[0] = l.radius * (t - 1);
        out[1] = wide;
        out[2] = 0;
      }
      out[2]! += up;
      return;
    }
    case 'vortex':
      a =
        TAU * (g.band + (g.heading - 0.5) * s + l.turns * t) + s * 0.52 * sin(11 * t + g.sway * 4);
      r *= 0.22 + 0.92 * sin(2.3 * t) + s * 0.16 * sin(14 * t + g.phase * TAU);
      z += s * l.height * 0.09 * g.sway;
      break;
    case 'orbit':
      z = g.sway * l.height + s * l.height * sin(a * 2);
      break;
    case 'burst':
      r *= slow;
      z = l.height * g.sway * (2 * t - t * t);
      break;
    case 'surge':
      a = TAU * (g.band + 0.08 * s * g.sway + t * l.turns);
      r *= 1 - 0.94 * t * t;
      z =
        l.height *
        (0.072 * sin(t * 12 + g.heading * 2) + t * t * t + 0.22 * sin(3.14 * t) * g.reach);
      break;
    case 'nova': {
      const range = (1 - s * g.reach) * slow;
      r = l.radius * range * sqrt(1 - g.sway * g.sway);
      a += s * range * (0.18 * sin(7 * t + TAU * g.phase) + 0.28 * t * g.sway);
      z = l.height * range * (g.sway + 0.085 * s * sin(t * 12 + g.heading * TAU));
      break;
    }
    case 'fountain':
      r *= t;
      z *= 1 + s * 0.6 * g.sway;
      break;
    case 'rain':
      r = l.radius * sqrt(g.reach);
      z = l.height * (1 - t);
      break;
    default:
      r = l.radius * (sqrt(g.reach) + s * 0.14 * sin(t * 9 + g.sway * 4));
      z += g.sway * l.height * s * 0.2;
  }
  const d = l.life * t;
  z += l.offset + 0.5 * l.gravity * d * d;
  /* 從地面炸開、有重力的：碰到地就小小彈一下 */
  if (l.motion === 'nova' && !l.forces && l.gravity < 0 && l.offset >= 0 && z < 0)
    z = -z * 0.14 * (1 - t);
  out[0] = r * cos(a);
  out[1] = r * sin(a);
  out[2] = z;
}

/** 花瓣往旁邊滑 */
export function petalSlip(l: Timed, g: Grain, t: number, out: Point) {
  const sway = TAU * (t * (1.7 + 0.42 * g.sway) + g.phase);
  const a = TAU * g.phase + 0.37 * sin(0.72 * sway);
  const wide = l.size * l.spread;
  const slip = wide * (2.45 * sin(sway) + 0.63 * sin(2.1 * sway));
  out[0]! += slip * cos(a);
  out[1]! += slip * sin(a);
  out[2]! += wide * 0.48 * cos(2 * sway);
}
/** 花瓣翻到哪個方向：兩個互相垂直的半軸 */
export function petalAxes(g: Grain, t: number, width: number): [Vec3, Vec3] {
  const flutter = TAU * (g.phase + t * (1.55 + 0.52 * g.sway));
  const yaw = TAU * g.heading + 1.76 * t * g.sway + 0.54 * sin(flutter);
  const tilt = 0.71 + 0.87 * sin(flutter + 0.53) + 0.28 * sin(2.63 * flutter);
  return [
    [-sin(yaw) * width, cos(yaw) * width, 0],
    [cos(yaw) * cos(tilt) * width, sin(yaw) * cos(tilt) * width, sin(tilt) * width],
  ];
}
