/** 光束與刀光：一整條連續的面 */
import { routeAt, routeSlope } from './clock';
import { add, cross, dot, ease, mixRgb, normal, rand, TAU, times } from './math';
import { type Shot, sideOf, tints } from './particles';
import type { Quads } from './quads';
import { NO_TRAVEL, type Shape, type Travel, type Vec3 } from './types';

const SECTIONS = 32;
const SIDES = 16;
const RINGS = 3;
const SPARKS = 24;
/** 光束的四種樣子 */
const styleOf = (s: Shape) => (s === 'star' ? 1 : s === 'mist' ? 2 : s === 'shard' ? 3 : 0);
/** 畫法：0～3 中間的芯、4～7 外面纏的、8 兩頭的光、9 光環、10 火花、11 刀面 */
const SHEATH = 4;
const FLARE = 8;
const RING = 9;
const SPRAY = 10;
const BLADE = 11;

/** 光束的兩個端點：沒有指定時照半徑（橫）與高度（直） */
export const beamRoute = (l: { travel: Travel | null; radius: number; height: number }): Travel =>
  l.travel ?? {
    ...NO_TRAVEL,
    x: -l.radius / 2,
    z: -l.height / 2,
    toX: l.radius / 2,
    toZ: l.height / 2,
  };
const flat = (d: Vec3, s: Shot): Vec3 => {
  const out = [0, 0, 0];
  sideOf(d[0], d[1], d[2], s.right, s.up, out);
  return dot(out as unknown as Vec3, out as unknown as Vec3) > 1e-6
    ? (out as unknown as Vec3)
    : s.right;
};
const put = (q: Quads, p: Vec3, u: number, v: number) => q.corner(p[0], p[1], p[2], u, v);
/** 把上一段的橫向帶到這一段，彎的時候管子才不會扭在一起 */
function carry(axis: Vec3, old: Vec3): Vec3 {
  const world: Vec3 = Math.abs(axis[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1];
  return normal(add(old, axis, -dot(old, axis)), normal(cross(axis, world), old));
}

export function emitBeam(q: Quads, s: Shot): void {
  const { l, m } = s;
  const clock = (m.time - l.delay) / l.life;
  if (clock < 0 || clock >= 1) return;
  const route = beamRoute(l);
  const span: Vec3 = [route.toX - route.x, route.toY - route.y, route.toZ - route.z];
  const energy = m.glow * ease(32 * clock) * ease(9 * (1 - clock));
  if (dot(span, span) < 1e-6 || energy <= 0 || m.size <= 0) return;
  const mode = styleOf(l.shape);
  const point = (u: number) => add(routeAt(route, u), [0, 0, l.offset]);
  const heading = (u: number) => normal(routeSlope(route, u), normal(span));
  /* 開頭那一小段時間光束往前伸 */
  const run = l.trail > 0 ? Math.min(l.trail, l.life * 0.75) : 0;
  const reach = run > 0 ? ease((clock * l.life) / run) : 1;
  const power = energy * (0.97 + 0.03 * Math.sin(clock * TAU * 11));
  const size = m.size * (0.76 + 0.24 * ease(clock * 18));
  const [from, to] = tints(s);
  const first = carry(heading(0), normal([-span[1], span[0], 0]));
  let p = point(0);
  let x = first;
  let dir = heading(0);
  let y = cross(dir, x);
  let edge = times(flat(dir, s), size * 4);
  let r0 = 0;
  for (let i = 0; i < SECTIONS; i++) {
    const s0 = i / SECTIONS;
    const s1 = (i + 1) / SECTIONS;
    const t0 = s0 * reach;
    const t1 = s1 * reach;
    const end = point(t1);
    const forward = heading(t1);
    const wide = times(flat(forward, s), size * 4);
    const nx = carry(forward, x);
    const ny = cross(forward, nx);
    const tint = mixRgb(from, to, (t0 + t1) / 2);
    q.paint(...tint, power, mode, clock);
    put(q, add(p, edge, -1), -1, s0);
    put(q, add(p, edge), 1, s0);
    put(q, add(end, wide), 1, s1);
    put(q, add(end, wide, -1), -1, s1);
    const taper = Math.sqrt(4 * s1 * (1 - s1));
    const ripple = Math.sin(TAU * (2 * t1 - 3 * clock));
    const r1 = size * taper * (0.45 + l.spread * (mode === 0 ? 0.7 : 2.1) + 0.14 * ripple);
    q.paint(...tint, power * l.spread * (mode === 0 ? 0.4 : 1), SHEATH + mode, clock);
    const rim = (c: Vec3, a: Vec3, b: Vec3, r: number, u: number) =>
      add(add(c, a, Math.cos(TAU * u) * r), b, Math.sin(TAU * u) * r);
    for (let j = 0; j < SIDES; j++) {
      const u = j / SIDES;
      const v = (j + 1) / SIDES;
      put(q, rim(p, x, y, r0, u), u + t0 * l.turns, t0);
      put(q, rim(p, x, y, r0, v % 1), v + t0 * l.turns, t0);
      put(q, rim(end, nx, ny, r1, v % 1), v + t1 * l.turns, t1);
      put(q, rim(end, nx, ny, r1, u), u + t1 * l.turns, t1);
    }
    p = end;
    dir = forward;
    edge = wide;
    x = nx;
    y = ny;
    r0 = r1;
  }
  /* 兩頭的光：正對著看也看得出是光束 */
  for (const [at, big, gain] of [
    [0, 6.2, 0.74],
    [1, 8, 1],
  ] as const) {
    q.paint(...mixRgb(from, to, at * reach), power * gain, FLARE, clock);
    q.card(point(at * reach), times(s.right, size * big), times(s.up, size * big));
  }
  for (let i = 0; i < RINGS; i++) {
    const t = (i / RINGS + clock * 2) % 1;
    const at = t * reach;
    const axis = heading(at);
    const a = carry(axis, first);
    const r = size * (1.8 + l.spread * 3.4) * (0.7 + t * 0.47);
    const e = ease(t * 6) * ease((1 - t) * 4) * (mode === 0 ? 0.14 : mode === 3 ? 1.25 : 0.58);
    q.paint(...mixRgb(from, to, at), power * l.spread * e, RING, clock);
    q.card(point(at), times(a, r), times(cross(axis, a), r));
  }
  /* 打到的地方噴出來的火花 */
  const start = rand(s.seed);
  for (let i = 0; i < SPARKS; i++) {
    const age = (clock * (3 + (i % 5) * 0.37) + start + 0.618034 * i) % 1;
    const a = i * 2.399963 + start * TAU + clock * 1.7;
    const out = add(times(x, Math.cos(a)), y, Math.sin(a));
    const v = times(
      add(out, dir, -(0.3 + 0.24 * (i % 6))),
      size * l.spread * (4.5 + 1.4 * (i % 7)),
    );
    const head = add(p, v, age * (1 - 0.36 * age));
    const tail = add(head, v, -0.12 * ease(age * 9));
    const w = times(flat(v, s), size * 0.24);
    const e = ease(age * 14) * ease(1 - age) * ease((reach - 0.93) * 15);
    q.paint(...to, power * l.spread * e, SPRAY, clock);
    put(q, add(head, w, -1), -1, 0);
    put(q, add(head, w), 1, 0);
    put(q, add(tail, w), 1, 1);
    put(q, add(tail, w, -1), -1, 1);
  }
}

const STEPS = 48;
/** 刀面上的一點：radial＝0 握柄、1 刀尖 */
function swing(s: Shot, age: number, radial: number): Vec3 {
  const { l, m } = s;
  const t = ease(age / l.life);
  const a = TAU * l.turns * (t - 0.5);
  const x = Math.sin(a);
  const y = Math.cos(a);
  const arm = m.radius * radial;
  return [
    arm * x,
    arm * y * 0.95 - m.radius * 0.31,
    l.offset +
      l.height * (t - 0.5) +
      0.5 * l.gravity * age * (age - l.life) +
      arm * (0.31 * y + 0.13 * Math.sin(a * 2)),
  ];
}
export function emitBlade(q: Quads, s: Shot): void {
  const { l, m } = s;
  const clock = (m.time - l.delay) / l.life;
  if (clock < 0 || clock >= 1) return;
  const mode = styleOf(l.shape);
  const head = clock * l.life;
  const span = l.trail > 0 ? l.trail : 0.25 * l.life;
  const strength = m.glow * ease(clock * 14) * ease(6 * (1 - clock));
  const inner = 0.92 - l.spread * 0.84;
  const [from, to] = tints(s);
  let root = swing(s, head, inner);
  let tip = swing(s, head, 1);
  let side: Vec3 | null = null;
  for (let i = 0; i < STEPS; i++) {
    const v = i / STEPS;
    const w = (i + 1) / STEPS;
    const age = Math.max(0, head - span * w);
    const root2 = swing(s, age, inner);
    const tip2 = swing(s, age, 1);
    const move = add(tip, tip2, -1);
    let side2 = flat(move, s);
    side ??= side2;
    if (dot(side, side2) < 0) side2 = times(side2, -1);
    const fade = 1 - ease(v);
    const tint = mixRgb(to, from, fade);
    if (dot(move, move) > 1e-7) {
      q.paint(...tint, strength * (mode === 0 ? 0.75 : mode === 2 ? 1.28 : 1), BLADE, clock);
      put(q, root, 0, v);
      put(q, tip, 1, v);
      put(q, tip2, 1, w);
      put(q, root2, 0, w);
      /* 刀尖與刀身中間各一條光，側著看也不會消失 */
      for (const strip of [0, 1]) {
        const wave = (k: number) =>
          strip ? 0.29 + (mode === 1 ? 0.15 * Math.sin(TAU * (3 * k - clock)) : 0) : 0;
        const big = m.size * (strip ? 1.8 : 3.6);
        const a = add(tip, add(root, tip, -1), wave(v));
        const b = add(tip2, add(root2, tip2, -1), wave(w));
        const gain = strip ? (mode === 0 ? 0.16 : 0.65) : 1.16;
        q.paint(...tint, strength * fade * gain, mode, clock);
        put(q, add(a, side, -big * (1 - v)), -1, v);
        put(q, add(a, side, big * (1 - v)), 1, v);
        put(q, add(b, side2, big * (1 - w)), 1, w);
        put(q, add(b, side2, -big * (1 - w)), -1, w);
      }
    }
    side = side2;
    root = root2;
    tip = tip2;
  }
}
