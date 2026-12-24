/** 時間：關鍵點的曲線、一層接一層的先後、走動的路線 */
import { ease, unit } from './math';
import {
  type Channel,
  canFollow,
  isSteady,
  type Key,
  type Layer,
  type Travel,
  type Vec3,
} from './types';

function bezier(f: number, [x1, y1, x2, y2]: readonly number[]): number {
  if (f <= 0 || f >= 1) return f;
  const at = (u: number, a: number, b: number) =>
    3 * u * (1 - u) * ((1 - u) * a + u * b) * 0.01 + u * u * u;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 22; i++) {
    const u = (lo + hi) / 2;
    if (at(u, x1!, x2!) < f) lo = u;
    else hi = u;
  }
  return at((lo + hi) / 2, y1!, y2!);
}
/** 關鍵點之間的值；第一個之前、最後一個之後都停住 */
export function curve(keys: readonly Key[], channel: Channel, t: number, none: number): number {
  let a: Key | undefined;
  for (const k of keys) {
    if (k.channel !== channel) continue;
    if (k.at > t) {
      if (!a) return k.value;
      let f = (t - a.at) / Math.max(1e-6, k.at - a.at);
      if (a.ease === 'smooth') f = ease(f);
      else if (a.ease === 'bezier' && a.handles) f = bezier(f, a.handles);
      return a.value + (k.value - a.value) * f;
    }
    a = k;
  }
  return a?.value ?? none;
}

/** 算好開始時間的一層；obstacle＝煙要繞開的石頭有多大 */
export type Timed = Layer & { obstacle: number };
/** 把「接在哪一層的後面」換成真正的開始時間；接成一圈的、找不到的當成自己開始 */
export function schedule(layers: readonly Layer[]): Timed[] {
  const byId = new Map(layers.map((l) => [l.id, l]));
  const done = new Map<number, Timed>();
  const busy = new Set<number>();
  const solve = (l: Layer): Timed => {
    const old = done.get(l.id);
    if (old) return old;
    const parent = l.after ? byId.get(l.after) : undefined;
    let out: Timed = { ...l, obstacle: 0 };
    if (parent && !busy.has(parent.id) && parent.id !== l.id) {
      busy.add(l.id);
      const p = solve(parent);
      busy.delete(l.id);
      const follow = l.event === 'follow' && canFollow(l.motion) && canFollow(p.motion);
      const part = l.event === 'end' ? 1 : l.event === 'cue' ? l.cueAt : 0;
      out = { ...out, delay: p.delay + p.life * part + l.delay };
      if (follow)
        out = {
          ...out,
          radius: p.radius,
          height: p.height,
          offset: p.offset,
          gravity: p.gravity,
          life: p.life,
          pose: p.pose,
          obstacle: l.motion === 'volume' && p.motion === 'rock' ? p.size : 0,
          keys: [
            ...l.keys.filter((k) => k.channel !== 'progress'),
            ...p.keys.filter((k) => k.channel === 'progress'),
          ],
        };
    }
    done.set(l.id, out);
    return out;
  };
  return layers.map(solve);
}
/** 這樣接會不會繞成一圈 */
export function wouldLoop(layers: readonly Layer[], id: number, after: number): boolean {
  const seen = new Set([id]);
  for (let at = after; at; at = layers.find((l) => l.id === at)?.after ?? 0) {
    if (seen.has(at)) return true;
    seen.add(at);
  }
  return false;
}
/** 最後一層結束的時間（一直冒的只算一輪） */
export const endOf = (layers: readonly Layer[]): number =>
  Math.max(0.1, ...schedule(layers).map((l) => l.delay + l.life + l.linger));

/** 照關鍵點改過的這一刻 */
export interface Moment {
  /** 換算過快慢的時間（秒） */
  time: number;
  glow: number;
  size: number;
  radius: number;
  /** 大小的曲線本身（煙用） */
  scale: number;
  heat: number;
  /** 顏色走到哪裡；null＝照年紀 */
  color: number | null;
}
export function moment(l: Layer, time: number): Moment {
  const out: Moment = {
    time,
    glow: l.glow,
    size: l.size,
    radius: l.radius,
    scale: 1,
    heat: 1,
    color: null,
  };
  if (!l.keys.length || time < l.delay) return out;
  const raw = (time - l.delay) / l.life;
  const cycle = isSteady(l.motion) ? Math.floor(raw) : 0;
  const t = Math.min(1, raw - cycle);
  const pace = curve(l.keys, 'progress', t, -1);
  if (pace >= 0 && time < l.delay + (cycle + 1) * l.life)
    out.time = l.delay + (cycle + pace) * l.life;
  out.glow *= curve(l.keys, 'glow', t, 1);
  out.scale = curve(l.keys, 'scale', t, 1);
  if (
    l.motion === 'horizon' ||
    l.motion === 'wave' ||
    l.motion === 'ground' ||
    l.motion === 'shader'
  )
    out.radius *= out.scale;
  else if (l.motion !== 'volume') out.size *= out.scale;
  const color = curve(l.keys, 'color', t, -1);
  out.color = color >= 0 ? color : null;
  out.heat = curve(l.keys, 'heat', t, 1);
  return out;
}

/** 路線上的一點（u＝0～1） */
export function routeAt(r: Travel, u: number): Vec3 {
  const d = 1 - u;
  const a = 3 * d * d * u;
  const b = 3 * d * u * u;
  return [
    d * r.x + u * r.toX + a * r.outX + b * r.inX,
    d * r.y + u * r.toY + a * r.outY + b * r.inY,
    d * r.z + u * r.toZ + 4 * r.lift * u * d + a * r.outZ + b * r.inZ,
  ];
}
/** 路線在這一點往哪裡走（沒有變成長度 1） */
export function routeSlope(r: Travel, u: number): Vec3 {
  const d = 1 - u;
  const a = 3 * d * (1 - 3 * u);
  const b = 3 * u * (2 - 3 * u);
  return [
    r.toX - r.x + a * r.outX + b * r.inX,
    r.toY - r.y + a * r.outY + b * r.inY,
    r.toZ - r.z + 4 * r.lift * (1 - 2 * u) + a * r.outZ + b * r.inZ,
  ];
}
/** 整層這一刻移到哪裡（不受快慢曲線影響，命中的時間才不會跑掉） */
export const shiftAt = (l: Layer, time: number): Vec3 | null =>
  l.travel && l.motion !== 'beam' ? routeAt(l.travel, unit((time - l.delay) / l.life)) : null;
