/**
 * 軌道與鏡頭的計算：誰在哪裡、轉了多少、鏡頭放哪裡。數字用雙精度算，真實比例也不會抖。
 *
 * `orbitKit` 是自給自足的函式（匯出時用 toString() 放進玩家的 HTML），裡面不可以用到函式外面的東西；型別除外。
 * 座標：y 朝上，從上面看逆時針公轉。地表的經度 0 在 +x、東經 90 度在 −z。
 */
import type { Aim, Cam, Scale, Shot, SkyBody, SkySystem } from './sky';

export type V3 = [number, number, number];
/** 三個軸（世界座標）：經度 0、北極、西經 90 度 */
export type M3 = [V3, V3, V3];
export interface Placed {
  /** 畫面用的半徑、半長軸、離心率 */
  r: number;
  a: number;
  e: number;
  /** 連同星環與衛星多大 */
  extent: number;
}
export interface Eye {
  pos: V3;
  /** 看著的點 */
  target: V3;
  right: V3;
  up: V3;
  fwd: V3;
  /** 垂直視角（度） */
  fov: number;
}
export interface OrbitKit {
  place(sys: SkySystem, scale: Scale): Placed[];
  /** 全部的位置 */
  where(sys: SkySystem, placed: Placed[], day: number): V3[];
  /** 相對於繞著的那一顆，軌道上的一點；ea 是偏近點角（弧度） */
  onOrbit(b: SkyBody, p: Placed, ea: number): V3;
  /** 這一天的偏近點角 */
  anomaly(b: SkyBody, p: Placed, day: number): number;
  /** 自轉的方向 */
  facing(sys: SkySystem, i: number, at: V3[], shot: Pick<Shot, 'day' | 'turn'>): M3;
  /** 整個恆星系多大 */
  extent(sys: SkySystem, placed: Placed[]): number;
  /** 照亮它的那一顆恆星（最亮的；沒有是 −1） */
  sunOf(sys: SkySystem, i: number): number;
  eye(sys: SkySystem, placed: Placed[], at: V3[], shot: Shot): Eye;
  /** 緯度、經度 → 方向 */
  spot(lat: number, lon: number): V3;
  turnBy(m: M3, v: V3): V3;
  /** 方向換回地表的座標 */
  turnBack(m: M3, v: V3): V3;
}

export function orbitKit(): OrbitKit {
  const RAD = Math.PI / 180;
  const TAU = Math.PI * 2;
  const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a: V3, b: V3): V3 => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
  const unit = (a: V3): V3 => {
    const l = len(a);
    return l > 0 ? mul(a, 1 / l) : [0, 1, 0];
  };
  const mix = (a: number, b: number, k: number) => a + (b - a) * k;
  const indexOf = (sys: SkySystem, id: string) =>
    id ? sys.bodies.findIndex((b) => b.id === id) : -1;

  function place(sys: SkySystem, scale: Scale): Placed[] {
    const list = sys.bodies;
    const parent = list.map((b) => indexOf(sys, b.parent));
    const kids = (i: number) =>
      list
        .map((_, k) => k)
        .filter((k) => parent[k] === i && !(i < 0 && list[k].type === 'star'))
        .sort((x, y) => list[x].a - list[y].a);
    const out: Placed[] = list.map((b) => ({ r: b.re, a: b.a, e: b.e, extent: b.re }));
    if (scale === 'real') {
      const grow = (i: number): number => {
        const p = out[i];
        p.extent = p.r * (list[i].ring?.outer ?? 1);
        for (const k of kids(i)) p.extent = Math.max(p.extent, out[k].a * (1 + out[k].e) + grow(k));
        return p.extent;
      };
      for (const i of list.keys()) if (parent[i] < 0) grow(i);
      return out;
    }
    for (const [i, b] of list.entries()) {
      out[i].r =
        b.type === 'star'
          ? b.star?.kind === 'hole'
            ? 0.75
            : Math.max(0.36, Math.min(5.5, 1.9 * (b.re / 109) ** 0.32))
          : b.type === 'comet'
            ? 0.06
            : Math.max(0.12, Math.min(2.4, 0.6 * b.re ** 0.4));
    }
    for (const [i] of list.entries()) {
      const up = parent[i];
      if (up >= 0 && list[up].type === 'world') out[i].r = Math.min(out[i].r, out[up].r * 0.38);
    }
    /* 一圈一圈往外排，誰都不會撞到誰 */
    const spread = (i: number, start: number, unitGap: number): number => {
      let edge = start;
      let last = 0;
      const ring = kids(i).filter((k) => list[k].type !== 'comet');
      for (const k of ring) {
        const b = list[k];
        const p = out[k];
        p.e = b.e * 0.7;
        const ratio = last > 0 ? Math.log(Math.max(1, b.a / last)) : 0.8;
        const gap = unitGap * (0.5 + Math.min(1.3, ratio));
        if (b.type === 'belt') {
          const w = (b.belt?.width ?? 20) / 200;
          p.a = (edge + gap) / Math.max(0.3, 1 - w);
          p.extent = p.a * w;
        } else {
          p.extent = spread(k, p.r * Math.max(1.25, (b.ring?.outer ?? 1) * 1.08), p.r * 0.55);
          p.a = (edge + gap + p.extent) / (1 - p.e);
        }
        edge = p.a * (1 + p.e) + p.extent;
        last = b.a;
      }
      /* 彗星：頭尾照旁邊的行星換算 */
      const known = ring.map((k) => [Math.log(Math.max(1e-6, list[k].a)), out[k].a] as const);
      const convert = (v: number) => {
        const x = Math.log(Math.max(1e-6, v));
        if (!known.length) return start + unitGap * 3 + x * 0.2;
        const [x0, y0] = known[0];
        const [xn, yn] = known[known.length - 1];
        if (x <= x0) return Math.max(start * 1.15, y0 * Math.exp((x - x0) * 0.6));
        if (x >= xn) return yn * (1 + (x - xn) * 0.25);
        for (let j = 1; j < known.length; j++) {
          const [a, ya] = known[j - 1];
          const [c, yc] = known[j];
          if (x <= c) return mix(ya, yc, (x - a) / Math.max(1e-9, c - a));
        }
        return yn;
      };
      for (const k of kids(i))
        if (list[k].type === 'comet') {
          const near = convert(list[k].a * (1 - list[k].e));
          const far = Math.max(near * 1.05, convert(list[k].a * (1 + list[k].e)));
          out[k].a = (near + far) / 2;
          out[k].e = (far - near) / (far + near);
          out[k].extent = out[k].r;
        }
      return edge;
    };
    const suns = list.map((_, i) => i).filter((i) => parent[i] < 0 && list[i].type === 'star');
    const big = Math.max(0.5, ...suns.map((i) => out[i].r));
    const closest = Math.min(...suns.map((i) => list[i].a).filter((a) => a > 0), Infinity);
    let core = 0.6;
    for (const i of suns) {
      if (list[i].a > 0) out[i].a = big * 1.7 * Math.min(3.2, (list[i].a / closest) ** 0.5);
      out[i].e = list[i].e * 0.5;
      out[i].extent = out[i].r;
      core = Math.max(core, out[i].a * (1 + out[i].e) + out[i].r);
    }
    for (const i of suns) out[i].extent = Math.max(out[i].r, spread(i, out[i].r * 1.5, 1.1));
    spread(-1, core * 1.3, 1.25);
    return out;
  }

  function anomaly(b: SkyBody, p: Placed, day: number): number {
    if (!(p.a > 0)) return 0;
    let m = ((b.phase / 360 + (b.period ? day / b.period : 0)) % 1) * TAU;
    if (m > Math.PI) m -= TAU;
    if (m < -Math.PI) m += TAU;
    let e = p.e > 0.8 ? Math.PI * Math.sign(m || 1) : m;
    for (let i = 0; i < 12; i++) {
      const d = (e - p.e * Math.sin(e) - m) / (1 - p.e * Math.cos(e));
      e -= d;
      if (Math.abs(d) < 1e-12) break;
    }
    return e;
  }
  function onOrbit(b: SkyBody, p: Placed, ea: number): V3 {
    const x = p.a * (Math.cos(ea) - p.e);
    const y = p.a * Math.sqrt(1 - p.e * p.e) * Math.sin(ea);
    const cw = Math.cos(b.peri * RAD);
    const sw = Math.sin(b.peri * RAD);
    const u = x * cw - y * sw;
    const v = x * sw + y * cw;
    const ci = Math.cos(b.inc * RAD);
    const si = Math.sin(b.inc * RAD);
    const cn = Math.cos(b.node * RAD);
    const sn = Math.sin(b.node * RAD);
    /* 平面是 xz，逆時針＝往 −z */
    const px = u * cn - v * ci * sn;
    const pz = u * sn + v * ci * cn;
    return [px, v * si, -pz];
  }
  function where(sys: SkySystem, placed: Placed[], day: number): V3[] {
    const out: (V3 | null)[] = sys.bodies.map(() => null);
    const get = (i: number, depth: number): V3 => {
      const had = out[i];
      if (had) return had;
      const b = sys.bodies[i];
      const p = placed[i];
      const up = depth > 4 ? -1 : indexOf(sys, b.parent);
      const base: V3 = up >= 0 && up !== i ? get(up, depth + 1) : [0, 0, 0];
      const at = p.a > 0 ? add(base, onOrbit(b, p, anomaly(b, p, day))) : base;
      out[i] = at;
      return at;
    };
    return sys.bodies.map((_, i) => get(i, 0));
  }
  function facing(sys: SkySystem, i: number, at: V3[], { turn }: Pick<Shot, 'day' | 'turn'>): M3 {
    const b = sys.bodies[i];
    const dir = i * 137.5 * RAD;
    const t = b.tilt * RAD;
    const y: V3 = [Math.sin(t) * Math.cos(dir), Math.cos(t), Math.sin(t) * Math.sin(dir)];
    let x: V3;
    if (b.spin === 0) {
      const up = indexOf(sys, b.parent);
      const to = sub(up >= 0 ? at[up] : [0, 0, 0], at[i]);
      const flat = sub(to, mul(y, dot(to, y)));
      x = len(flat) > 1e-9 ? unit(flat) : unit(cross(y, [0, 0, 1]));
    } else {
      const s = unit(cross(y, [0, 0, 1]));
      const q = cross(y, s);
      const w = ((turn / b.spin) % 1) * TAU;
      x = add(mul(s, Math.cos(w)), mul(q, Math.sin(w)));
    }
    return [x, y, cross(x, y)];
  }
  const extent = (sys: SkySystem, placed: Placed[]) =>
    Math.max(
      1,
      ...sys.bodies.map((b, i) =>
        b.type === 'comet' ? 0 : placed[i].a * (1 + placed[i].e) + placed[i].extent * 0.6,
      ),
    );
  function sunOf(sys: SkySystem, i: number): number {
    let best = -1;
    for (const [k, b] of sys.bodies.entries())
      if (
        k !== i &&
        b.type === 'star' &&
        (best < 0 || (b.star?.power ?? 0) > (sys.bodies[best].star?.power ?? 0))
      )
        best = k;
    return best;
  }
  const spot = (lat: number, lon: number): V3 => {
    const c = Math.cos(lat * RAD);
    return [c * Math.cos(lon * RAD), Math.sin(lat * RAD), -c * Math.sin(lon * RAD)];
  };
  const turnBy = (m: M3, v: V3): V3 => add(add(mul(m[0], v[0]), mul(m[1], v[1])), mul(m[2], v[2]));
  const turnBack = (m: M3, v: V3): V3 => [dot(m[0], v), dot(m[1], v), dot(m[2], v)];

  function eye(sys: SkySystem, placed: Placed[], at: V3[], shot: Shot): Eye {
    const { cam } = shot;
    const g = cam.ground;
    const here = indexOf(sys, cam.at);
    if (g && here >= 0) {
      const m = facing(sys, here, at, shot);
      const up = turnBy(m, spot(g.lat, g.lon));
      const north = unit(turnBy(m, spot(g.lat + (g.lat > 89 ? -0.5 : 0.5), g.lon)));
      const n = unit(mul(sub(north, mul(up, dot(north, up))), g.lat > 89 ? -1 : 1));
      const e = cross(n, up);
      const flat = add(mul(n, Math.cos(g.az * RAD)), mul(e, Math.sin(g.az * RAD)));
      const fwd = add(mul(flat, Math.cos(g.alt * RAD)), mul(up, Math.sin(g.alt * RAD)));
      const top = add(mul(flat, -Math.sin(g.alt * RAD)), mul(up, Math.cos(g.alt * RAD)));
      const pos = add(at[here], mul(up, placed[here].r * 1.0003));
      return { pos, target: add(pos, fwd), fwd, up: top, right: cross(fwd, top), fov: g.fov };
    }
    /* 每一種看法換成：中心、方向、距離 */
    const plan = (a: Aim) => {
      const i = indexOf(sys, a.at);
      const c: V3 = i < 0 ? [0, 0, 0] : at[i];
      let r = i < 0 ? extent(sys, placed) : placed[i].r;
      let turn = a.yaw * RAD;
      if (i >= 0) {
        const b = sys.bodies[i];
        if (b.type === 'belt') {
          /* 小行星帶：跟著帶子上的一個點 */
          r = placed[i].a * ((b.belt?.width ?? 20) / 200) * 0.3;
        }
        const s = b.type === 'star' ? -1 : sunOf(sys, i);
        if (s >= 0) {
          const d = sub(at[s], at[i]);
          turn += Math.atan2(d[0], d[2]);
        }
      }
      return { center: c, turn, tip: a.pitch * RAD, far: Math.log(Math.max(1e-9, r * a.dist)) };
    };
    let now = plan(cam);
    let hop = 0;
    const k0 = cam.k ?? 1;
    if (cam.from && k0 < 1) {
      const old = plan(cam.from);
      const k = k0 * k0 * k0 * (k0 * (k0 * 6 - 15) + 10);
      let swing = (now.turn - old.turn) % TAU;
      if (swing > Math.PI) swing -= TAU;
      if (swing < -Math.PI) swing += TAU;
      const gap = len(sub(now.center, old.center));
      hop = gap * 0.35 * Math.sin(Math.PI * k) ** 2;
      now = {
        center: add(old.center, mul(sub(now.center, old.center), k)),
        turn: old.turn + swing * k,
        tip: mix(old.tip, now.tip, k),
        far: mix(old.far, now.far, k),
      };
    }
    const far = Math.exp(now.far) + hop;
    const c = Math.cos(now.tip);
    const back: V3 = [c * Math.sin(now.turn), Math.sin(now.tip), c * Math.cos(now.turn)];
    const fwd = mul(back, -1);
    const right: V3 = [Math.cos(now.turn), 0, -Math.sin(now.turn)];
    return {
      pos: add(now.center, mul(back, far)),
      target: now.center,
      fwd,
      right,
      up: cross(right, fwd),
      fov: 40,
    };
  }

  return { place, where, onOrbit, anomaly, facing, extent, sunOf, eye, spot, turnBy, turnBack };
}
export type { Aim, Cam };
