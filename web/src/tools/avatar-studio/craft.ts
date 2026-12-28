/** 做髮型的手藝：貼著頭梳過去、垂下來、捲起來、編起來、綁起來。髮型（strands.ts）和自己綁的（salon.ts）共用。 */
import { add, cross, dot, type Lock, len, mix3, resample, sub, unit, type V3 } from './hair';
import type { HeadModel } from './head';
import type { HairStyle } from './strands';

export function rng(seed: number): () => number {
  let a = (seed * 2654435761) >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** 頭髮不可以穿過身體：把這一點推到身體外面（頭的座標） */
export type Clear = (p: V3, gap: number) => V3;

export interface HairScene {
  head: HeadModel;
  clear: Clear;
  /** 嘴在哪裡：鬍子長在它上面、下面 */
  mouth?: { y: number; w: number };
}
/** 第幾股用什麼顏色；空白＝整頭的顏色 */
type Tint = (i: number) => string | undefined;
export interface Plait {
  base?: V3[];
  loose?: number;
  fish?: boolean;
  /** 每一節往下垂多少 */
  pull?: number;
  color?: Tint;
}
export interface Bunch {
  /** 散開多少 */
  spread?: number;
  /** 要不要髮圈；tint＝髮圈自己的顏色 */
  ring?: boolean;
  tint?: string;
  color?: Tint;
}
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function crafter(h: HairStyle, { head, clear }: HairScene) {
  const C = [...head.center] as V3;
  const vol = h.volume / 100;
  const W = h.lock / 100;
  const out: Lock[] = [];
  const R = (id: string) => {
    let n = h.seed * 7919;
    for (const c of id) n = (n * 31 + c.charCodeAt(0)) >>> 0;
    return rng(n);
  };
  const messy = h.messy / 100;
  /** 頭的表面往外 lift 的地方 */
  const on = (p: V3, lift: number): V3 => {
    const d = sub(p, C);
    const u = unit(d);
    return add(C, u, head.reach(...d) + lift);
  };
  /** 髮旋 */
  const whorl: V3 = on([(h.part / 100) * 4.2, 21, -1.6], 0.6);
  /** 貼著頭從 a 走到 b；中間鼓起 arch，旁邊彎 bow */
  const sweep = (a: V3, b: V3, l0: number, l1: number, arch: number, bow = 0, n = 6): V3[] => {
    const [da, db] = [sub(a, C), sub(b, C)];
    const axis = unit(cross(da, db));
    return Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n;
      const d = add(mix3(da, db, t), axis, bow * Math.sin(Math.PI * t));
      return on(add(C, d), lerp(l0, l1, t) + arch * Math.sin(Math.PI * t ** 0.8));
    });
  };
  /** 從 p 往 dir 垂下去，長 length；碰到頭和身體就繞過去 */
  const hang = (
    p: V3,
    dir: V3,
    length: number,
    { gap = 0.8, pull = 0.22, flare = 0 } = {},
  ): V3[] => {
    const n = Math.max(2, Math.round(length / 3));
    const step = length / n;
    let q = p;
    let d = unit(dir);
    const list: V3[] = [];
    for (let i = 0; i < n; i++) {
      const t = (i + 1) / n;
      const away = unit([q[0] - C[0], 0, q[2] - C[2]]);
      d = unit(add(add(d, [0, -1, 0], pull), away, flare * t));
      let r = add(q, d, step);
      const v = sub(r, C);
      const l = len(v);
      const need = head.reach(...v) + gap;
      if (r[1] > -1 && l < need) r = add(C, unit(v), need);
      r = clear(r, gap + 0.4);
      list.push(r);
      d = unit(sub(r, q));
      q = r;
    }
    return list;
  };
  const wavy = (path: V3[], amount: number, phase: number, turns = 0.11): V3[] => {
    if (amount <= 0.001) return path;
    let run = 0;
    return path.map((p, i) => {
      if (i) run += len(sub(p, path[i - 1] as V3));
      const t = i / (path.length - 1);
      const away = unit([p[0] - C[0], 0, p[2] - C[2]]);
      const side: V3 = [away[2], 0, -away[0]];
      const k = amount * clamp(t * 2.2 - 0.25, 0, 1);
      const a = run * turns * Math.PI * 2 + phase;
      return add(add(p, side, Math.sin(a) * k * 1.7), away, Math.cos(a) * k * 0.9);
    });
  };
  const put = (id: string, path: V3[], width: number, more: Partial<Lock> = {}) => {
    const r = R(id);
    const p = messy
      ? path.map((v, i) => {
          const k = (i / (path.length - 1)) ** 1.5 * messy;
          return add(v, [(r() - 0.5) * 2.4 * k, (r() - 0.5) * 1.6 * k, (r() - 0.5) * 1.2 * k]);
        })
      : path;
    const w = width * W * (0.92 + r() * 0.16);
    out.push({
      id,
      path: p,
      width: w,
      thick: Math.min(2.4, w * 0.46) * (0.7 + 0.3 * vol),
      tip: 0.8,
      root: 0.34,
      belly: 0.52,
      ...more,
    });
  };
  function coil(id: string, at: V3, dir: V3, length: number, r: number, base: V3[] = []) {
    /* 螺旋捲：兩條互相繞的 */
    const d = unit(dir);
    const a = unit(cross(d, [0, 0, 1]));
    const b = cross(d, a);
    for (const k of [0, 1]) {
      const n = 30;
      const turns = length / 5.2;
      const path = Array.from({ length: n + 1 }, (_, i) => {
        const t = i / n;
        const rr = r * Math.min(1, t * 6) * (1 - 0.55 * t ** 2);
        const an = t * turns * Math.PI * 2 + k * Math.PI;
        return clear(
          add(add(add(at, d, t * length), a, Math.cos(an) * rr), b, Math.sin(an) * rr),
          1,
        );
      });
      put(`${id}c${k}`, [...base.slice(0, k ? 0 : -1), ...path], r * 1.75, {
        tip: 0.9,
        root: 0.6,
        belly: 0.4,
        thick: r * 0.95,
      });
    }
  }
  /** 編：一節一節左右交疊；loose＝多鬆（0 緊、1 鬆），fish＝魚骨，節比較密比較細 */
  function braid(
    id: string,
    at: V3,
    dir: V3,
    length: number,
    r: number,
    { base = [], loose, fish = false, pull = 0.2, color }: Plait = {},
  ): V3[] {
    const airy = loose ?? 0;
    /* 鬆的每一節比較長、比較胖，還有一點大小不一 */
    const pitch = (fish ? 0.8 : 1.45) * (loose === undefined ? 1 : lerp(0.86, 1.22, airy));
    const n = Math.min(44, Math.max(3, Math.round(length / (r * pitch))));
    const rand = R(`${id}?`);
    let q = at;
    let d = unit(dir);
    if (base.length) put(`${id}b`, [...base, at], r * 2, { tip: 0, root: 0.5 });
    const spine: V3[] = [at];
    const from = out.length;
    for (let i = 0; i < n; i++) {
      const s = i % 2 ? 1 : -1;
      const k = (1 - 0.35 * (i / n)) * (1 + (rand() - 0.5) * 0.5 * airy);
      d = unit(add(d, [0, -1, 0], pull));
      const e = clear(add(q, d, length / n), r + 0.6);
      const away = unit([q[0] - C[0], 0, q[2] - C[2]]);
      const side = unit(cross(d, away));
      const step = (length / n) * (fish ? 2.1 : 1.7);
      const p0 = add(q, side, s * r * (fish ? 0.95 : 0.75) * k);
      const p1 = add(add(mix3(q, e, 0.7), side, s * r * (0.55 + 0.25 * airy) * k), away, r * 0.35);
      const p2 = add(add(q, d, step), side, -s * r * (fish ? 0.2 : 0.45) * k);
      put(`${id}k${i}`, [p0, p1, p2], r * (fish ? 1.15 : 1.7) * k, {
        tip: 0.25,
        root: fish ? 0.12 : 0.55,
        belly: 0.5,
        thick: r * (fish ? 0.95 : 1.25) * k,
        color: color?.(i),
        sway: 1,
        rope: { name: id, path: spine, a: i / n, b: Math.min(1, (i + 1.7) / n) },
      });
      q = e;
      spine.push(q);
    }
    const end = Array.from({ length: 4 }, (_, i) => clear(add(q, d, (i * length) / 14), 1));
    const last = out.length - from;
    put(`${id}e`, end, r * 1.5, {
      tip: 1,
      root: 0.55,
      belly: 0.4,
      thick: r,
      sway: 1,
      color: color?.(last),
      rope: { name: id, path: spine, a: 1, b: 1.1 },
    });
    return spine;
  }
  /** 扭：兩股繞著一條線轉；turns＝幾圈 */
  function twist(
    id: string,
    line: V3[],
    r: number,
    turns: number,
    {
      taper = 0.4,
      sway = 1,
      color,
    }: { taper?: number; sway?: number; color?: Plait['color'] } = {},
  ): void {
    const n = Math.min(40, Math.max(10, Math.round(turns * 7)));
    const pts = resample(line, n + 1);
    for (const k of [0, 1]) {
      let away = unit(sub(pts[0] as V3, C));
      const path = pts.map((p, i) => {
        const t = i / n;
        const d = unit(sub(pts[Math.min(n, i + 1)] as V3, pts[Math.max(0, i - 1)] as V3));
        away = unit(add(away, d, -dot(away, d)));
        const side = cross(d, away);
        const an = t * turns * Math.PI * 2 + k * Math.PI;
        const rr = r * 0.52 * (1 - taper * t);
        return add(add(p, side, Math.cos(an) * rr), away, Math.sin(an) * rr);
      });
      put(`${id}t${k}`, path, r * 1.45, {
        tip: 0.7,
        root: 0.15,
        belly: 0.12,
        thick: r * 1.2,
        color: color?.(k),
        sway,
      });
    }
  }
  /** 從 p 貼著頭梳到綁的地方；在正對面的從頭頂旁邊繞過去 */
  const comb = (p: V3, tie: V3, l1 = 0.9, arch = 1, x = p[0] / 9): V3[] => {
    const q = unit(sub(tie, C));
    const near = dot(unit(sub(p, C)), q);
    /* 不可以橫過額頭 */
    const over = Math.max(0, Math.min(1, (0.1 - near) / 0.6));
    const mid = mix3(
      unit(add(unit(sub(p, C)), q)),
      unit([x * 0.55 + Math.sign(x || 1) * 0.12, 1, -0.1]),
      over,
    );
    const way = on(add(C, mid), 0.6 * vol * arch);
    return over > 0
      ? [
          ...sweep(p, way, 0.25, 0.6 * vol * arch, 0.2 * vol * arch, 0, 4),
          ...sweep(way, tie, 0.6 * vol * arch, l1, 0.2 * vol * arch, 0, 4).slice(1),
        ]
      : sweep(p, tie, 0.25, l1, 0.55 * vol * arch, 0, 6);
  };
  /** 全部往綁的地方梳 */
  const toward = (id: string, tie: V3, side: 0 | 1 | -1, n = 12) => {
    /* 從髮際線一圈出發 */
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      let from: V3;
      if (side === 0) {
        const a = (u * 2 - 1) * 158 * (Math.PI / 180);
        const low = 14 - 10.5 * Math.min(1, Math.abs(a) / 2.1) ** 1.4;
        from = [Math.sin(a) * 9, low, Math.cos(a) * 9];
      } else {
        const a = side * (u * 176 + 2) * (Math.PI / 180);
        const low = 14.4 - 11 * Math.min(1, Math.abs(a) / 2.2) ** 1.4;
        from = [Math.sin(a) * 9, low, Math.cos(a) * 9];
      }
      put(`up:${id}${i}`, comb(on(from, 0.1), tie, 0.9, 1, from[0] / 9), 4.0, {
        root: 0.8,
        belly: 0.35,
        tip: 0.35,
        sway: 0,
      });
    }
    if (side !== 0)
      for (let i = 0; i < 5; i++) {
        const y = 21 - i * 0.9;
        put(
          `up:${id}p${i}`,
          sweep(on([0, y, 6 - i * 4], 0.1), tie, 0.3, 0.9, 0.5 * vol, 0, 6),
          3.8,
          { root: 0.8, belly: 0.35, tip: 0.35, sway: 0 },
        );
      }
  };
  const band = (id: string, tie: V3, r = 1.5, color = '', dir?: V3) => {
    const u = dir ? unit(dir) : unit(sub(tie, C));
    out.push({
      id: `band:${id}`,
      path: [add(tie, u, -0.7), tie, add(tie, u, 0.9)],
      width: r * 2.1,
      thick: r * 2.1,
      tip: 0,
      root: 0.9,
      belly: 0.5,
      color: `band${color}`,
      hub: add(tie, [0, 0, 9]),
      sway: 0,
    });
  };
  const tail = (
    id: string,
    tie: V3,
    length: number,
    n: number,
    w: number,
    push = 1,
    { spread = 1, ring = true, tint, color }: Bunch = {},
  ) => {
    const u = unit(sub(tie, C));
    if (ring) band(id, tie, 1.5, tint);
    const a = unit(cross(u, [0, 1, 0.01]));
    const b = cross(a, u);
    for (let i = 0; i < n; i++) {
      const an = (i / n) * Math.PI * 2;
      const r = i === 0 ? 0 : 1;
      const d = unit(
        add(add(u, a, Math.cos(an) * 0.34 * r * spread), b, Math.sin(an) * 0.3 * r * spread + 0.05),
      );
      const p0 = add(tie, u, -0.3);
      const p1 = add(p0, d, 2.6 * push);
      const rest = hang(p1, unit(add(d, [0, -1, 0], 0.55)), length * (0.86 + (i % 3) * 0.07), {
        gap: 1.6,
        pull: 0.6,
      });
      put(`tail:${id}${i}`, wavy([p0, mix3(p0, p1, 0.6), p1, ...rest], h.wave / 80, i), w, {
        root: 0.35,
        belly: 0.5,
        tip: 0.95,
        hub: add(tie, [0, -length * 0.5, 0]),
        thick: w * 0.55,
        color: color?.(i),
      });
    }
  };
  const bun = (id: string, tie: V3, r: number, color?: Plait['color']) => {
    const u = unit(sub(tie, C));
    const a = unit(cross(u, [0, 1, 0.01]));
    const b = cross(a, u);
    const mid = add(tie, u, r * 0.7);
    for (let k = 0; k < 3; k++) {
      const rr = r * (1 - k * 0.3);
      const path = Array.from({ length: 15 }, (_, i) => {
        const an = (i / 14) * Math.PI * 2.15 + k * 2;
        return add(
          add(add(mid, u, k * r * 0.42 - r * 0.2), a, Math.cos(an) * rr * 0.62),
          b,
          Math.sin(an) * rr * 0.62,
        );
      });
      put(`tail:${id}${k}`, path, r * 1.15, {
        hub: mid,
        thick: r * 1.05,
        color: color?.(k),
        tip: 0.3,
        root: 0.6,
        belly: 0.4,
        sway: 0,
      });
    }
    put(`tail:${id}m`, [add(mid, u, -r * 0.7), mid, add(mid, u, r * 0.75)], r * 1.7, {
      hub: add(mid, [0, 0, 30]),
      thick: r * 1.7,
      color: color?.(3),
      tip: 0,
      root: 0.8,
      belly: 0.4,
      sway: 0,
    });
  };
  return {
    comb,
    twist,
    cross,
    C,
    W,
    vol,
    out,
    whorl,
    on,
    sweep,
    hang,
    wavy,
    put,
    coil,
    braid,
    toward,
    band,
    tail,
    bun,
  };
}
export type Craft = ReturnType<typeof crafter>;
