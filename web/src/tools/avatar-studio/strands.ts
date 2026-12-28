/** 髮型：前髮、鬢髮、後髮、綁起來的頭髮，用參數產生一縷一縷的髮束（hair.ts）。 */

import { EYE_Y } from './face';
import { add, cross, dot, type Lock, len, mix3, sub, unit, type V3 } from './hair';
import type { HeadModel } from './head';
import { type Geo, keep, puff, sheet, warp, withNormals } from './mesh';

export const FRONTS = [
  'soft',
  'full',
  'airy',
  'side',
  'center',
  'curtain',
  'long',
  'spiky',
  'drop',
  'swept',
  'short',
  'back',
  'none',
] as const;
export const SIDES_HAIR = [
  'none',
  'thin',
  'long',
  'hime',
  'short',
  'drill',
  'braid',
  'wavy',
] as const;
export const BACKS_HAIR = [
  'short',
  'neat',
  'bob',
  'layer',
  'long',
  'hime',
  'wolf',
  'spiky',
  'curly',
  'flip',
  'under',
  'none',
] as const;
export const TAILS = [
  'none',
  'pony',
  'highpony',
  'lowpony',
  'twin',
  'lowtwin',
  'sidepony',
  'bun',
  'twobun',
  'braid',
  'twinbraid',
  'halfup',
  'drills',
] as const;
export const AHOGES = ['none', 'one', 'two', 'curl', 'spring', 'bolt'] as const;
export const BEARDS = [
  'none',
  'thin',
  'stache',
  'curl',
  'walrus',
  'goatee',
  'vandyke',
  'strap',
  'full',
  'wizard',
] as const;
export type BeardKind = (typeof BEARDS)[number];
export type FrontKind = (typeof FRONTS)[number];
export type SideKind = (typeof SIDES_HAIR)[number];
export type BackKind = (typeof BACKS_HAIR)[number];
export type TailKind = (typeof TAILS)[number];
export type AhogeKind = (typeof AHOGES)[number];
export interface HairStyle {
  front: FrontKind;
  side: SideKind;
  back: BackKind;
  tail: TailKind;
  ahoge: AhogeKind;
  beard: BeardKind;
  /** 百分比 */
  frontLength: number;
  sideLength: number;
  backLength: number;
  tailLength: number;
  beardLength: number;
  volume: number;
  /** 髮束的寬度 */
  lock: number;
  /** 0～100 */
  wave: number;
  messy: number;
  /** 分線左右 −100～100 */
  part: number;
  seed: number;
}
export const plainHair = (): HairStyle => ({
  front: 'soft',
  side: 'thin',
  back: 'long',
  tail: 'none',
  ahoge: 'none',
  beard: 'none',
  frontLength: 100,
  sideLength: 100,
  backLength: 100,
  tailLength: 100,
  beardLength: 100,
  volume: 100,
  lock: 100,
  wave: 0,
  messy: 25,
  part: 0,
  seed: 1,
});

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
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function strandsOf(
  h: HairStyle,
  { head, clear, mouth = { y: 2.45, w: 1.22 } }: HairScene,
): Lock[] {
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
  const fl = h.frontLength / 100;
  /* 載入的人體眼睛比較高：瀏海跟著往上，才不會蓋住眼睛 */
  const higher = head.spots ? Math.max(0, head.spots.eye.y - EYE_Y) * 1.15 : 0;
  /** 臉前面：平面上 (x, y) 那一點，離臉 lift */
  const face = (x: number, y: number, lift: number): V3 => {
    const v = on([x, y, 9], 0);
    const z = Math.max(head.face.z(clamp(x, -7.4, 7.4), Math.max(0, y)), v[2] * 0.2);
    const n = head.face.normal(clamp(x, -7.2, 7.2), Math.max(0, y));
    return [x + n[0] * lift, y, z + n[2] * lift];
  };
  const gather = h.tail !== 'none' && h.tail !== 'halfup' && h.tail !== 'drills';

  /* ---------- 前髮 ---------- */
  const bang = (
    i: number | string,
    x: number,
    y: number,
    w: number,
    o: {
      from?: V3;
      bow?: number;
      lift?: number;
      arch?: number;
      tip?: number;
      layer?: number;
      edge?: number;
    } = {},
  ) => {
    const top = o.from ?? add(whorl, [x * 0.12, 0, 1.2]);
    const ty = 14.6 - (14.6 - y) * fl + higher * clamp((y - 3) / 4, 0, 1);
    const up = o.layer ?? 0;
    /* 髮際線附近的轉折點 */
    const ex = x * (o.edge ?? 0.82) + (o.bow ?? 0) * 0.4;
    const edge = on([ex, 16.4, 7.4], 1.1 * vol + up);
    const path = [
      ...sweep(top, edge, 0.5 + up, 1.1 * vol + up, (o.arch ?? 0.9) * vol, 0, 4),
      face(
        lerp(ex, x, 0.55) + (o.bow ?? 0) * 0.6,
        lerp(16.4, ty, 0.55),
        1.15 + up + (o.lift ?? 0) * 0.5,
      ),
      face(x, ty, 0.75 + up * 0.7 + (o.lift ?? 0)),
    ];
    put(`front:${i}`, wavy(path, h.wave / 160, i.toString().length), w, {
      tip: o.tip ?? 1,
      belly: 0.62,
      root: 0.4,
      sway: 0.5,
    });
  };
  switch (h.front) {
    case 'soft':
      for (const [i, [x, y, w, b]] of (
        [
          [-7.4, 5.8, 2.9, 0.2],
          [-5.4, 8.2, 3.0, 0.3],
          [-3.2, 9.4, 2.9, 0.3],
          [-0.9, 7.6, 2.8, 0.5],
          [1.5, 9.6, 2.7, -0.2],
          [3.7, 8.8, 2.9, -0.3],
          [5.7, 8.0, 2.9, -0.3],
          [7.5, 5.6, 2.8, -0.2],
        ] as const
      ).entries())
        bang(i, x, y, w, { bow: b, layer: i % 2 ? 0.28 : 0, arch: 1.1 });
      break;
    case 'full':
      for (let i = 0; i < 9; i++) {
        const u = (i - 4) / 4;
        bang(i, u * 6.9, 9.4 - Math.abs(u) ** 3 * 0.6, 2.9, { tip: 0.12, layer: i % 2 ? 0.18 : 0 });
      }
      break;
    case 'airy':
      for (const [i, [x, y, w]] of (
        [
          [-6.9, 7.2, 1.7],
          [-4.7, 8.9, 1.3],
          [-2.7, 9.3, 1.1],
          [-0.6, 9.0, 1.15],
          [1.5, 9.4, 1.0],
          [3.6, 9.0, 1.3],
          [5.4, 8.6, 1.2],
          [7.0, 7.0, 1.7],
        ] as const
      ).entries())
        bang(i, x, y, w, { tip: 0.9 });
      break;
    case 'side': {
      const s = h.part >= 0 ? 1 : -1;
      const from = on([s * 3.6, 19.6, 4], 0.7);
      for (const [i, [x, y, w, b]] of (
        [
          [-7.6, 5.4, 3.0, 1.6],
          [-6.0, 7.2, 3.1, 1.7],
          [-4.0, 8.4, 3.0, 1.7],
          [-1.8, 9.2, 2.8, 1.4],
          [0.4, 10.0, 2.3, 0.8],
        ] as const
      ).entries())
        bang(i, x * s, y, w, { from, bow: b * s, arch: 1.7, layer: 0.3 - i * 0.05 });
      for (const [i, [x, y, w]] of (
        [
          [7.4, 6.0, 2.7],
          [6.2, 8.4, 2.5],
        ] as const
      ).entries())
        bang(`o${i}`, x * s, y, w, { from, arch: 1.1 });
      break;
    }
    case 'center':
      for (const s of [1, -1]) {
        const from = on([h.part * 0.03 + s * 0.5, 20.4, 3.6], 0.7);
        for (const [i, [x, y, w, b]] of (
          [
            [7.9, 3.4, 2.9, -0.4],
            [7.0, 6.2, 3.0, 0.3],
            [5.6, 8.8, 2.7, 1.1],
          ] as const
        ).entries())
          bang(`${s > 0 ? 'l' : 'r'}${i}`, x * s, y, w, {
            from,
            bow: -b * s,
            arch: 1.6,
            layer: 0.25 - i * 0.1,
            edge: 0.72,
          });
      }
      break;
    case 'curtain':
      for (const s of [1, -1]) {
        const from = on([h.part * 0.03 + s * 0.4, 20.4, 3.6], 0.8);
        for (const [i, [x, y, w, b]] of (
          [
            [8.5, 1.6, 2.6, -2.0],
            [8.0, 4.6, 2.9, -1.6],
            [6.6, 7.4, 2.7, -0.7],
            [3.4, 9.6, 2.0, -0.3],
          ] as const
        ).entries())
          bang(`${s > 0 ? 'l' : 'r'}${i}`, x * s, y, w, {
            from,
            bow: b * s,
            arch: 1.5,
            lift: i < 2 ? 0.9 : 0.2,
            layer: 0.24 - i * 0.07,
            edge: 0.62,
          });
      }
      break;
    case 'long':
      for (const [i, [x, y, w]] of (
        [
          [-6.6, 2.6, 3.0],
          [-4.6, 3.6, 3.2],
          [-2.6, 5.4, 2.8],
        ] as const
      ).entries())
        bang(i, x, y, w, { layer: 0.3, arch: 1.3, bow: -0.4 });
      for (const [i, [x, y, w]] of (
        [
          [-0.6, 8.4, 2.6],
          [1.7, 9.4, 2.7],
          [4.0, 9.0, 2.8],
          [6.4, 7.6, 2.8],
        ] as const
      ).entries())
        bang(`o${i}`, x, y, w, { arch: 1.1 });
      break;
    case 'spiky':
      for (const [i, [x, y, w, l]] of (
        [
          [-7.6, 7.4, 2.8, 1.5],
          [-5.2, 7.8, 3.2, 0.9],
          [-2.7, 9.0, 3.0, 1.1],
          [-0.3, 7.6, 2.9, 0.5],
          [2.3, 9.2, 3.0, 1.2],
          [4.9, 7.6, 3.2, 0.8],
          [7.5, 7.0, 2.8, 1.6],
        ] as const
      ).entries())
        bang(i, x, y, w, { lift: l, arch: 1.6, layer: i % 2 ? 0.3 : 0 });
      break;
    case 'drop':
      bang('c', 0.3, 5.9, 2.2, { layer: 0.35, arch: 1.4, bow: 0.4 });
      for (const s of [1, -1])
        for (const [i, [x, y, w]] of (
          [
            [2.7, 9.6, 2.5],
            [5.0, 8.4, 2.9],
            [7.3, 5.8, 2.8],
          ] as const
        ).entries())
          bang(`${s > 0 ? 'l' : 'r'}${i}`, x * s, y, w, { layer: i * 0.08, arch: 1.1 });
      break;
    case 'swept': {
      const s = h.part >= 0 ? 1 : -1;
      const from = on([s * 5.4, 18, 5], 0.8);
      for (const [i, [x, y, w, a]] of (
        [
          [-8.2, 8.2, 3.6, 2.8],
          [-7.0, 10.4, 3.8, 3.2],
          [-4.8, 12.6, 3.8, 3.2],
          [-1.6, 13.6, 3.4, 2.6],
        ] as const
      ).entries())
        bang(i, x * s, y, w, {
          from,
          arch: a,
          bow: 0.6 * s,
          layer: 0.6 - i * 0.1,
          tip: 0.9,
          lift: 0.8,
        });
      bang('o', 7.3 * s, 8.6, 2.6, { from, arch: 0.8 });
      break;
    }
    case 'short':
      for (let i = 0; i < 8; i++) {
        const u = (i - 3.5) / 3.5;
        bang(i, u * 6.8, 11.4 + (i % 2) * 0.8 - Math.abs(u) * 1.2, 2.6, { arch: 0.8 });
      }
      break;
    default:
      break;
  }
  if (h.front === 'back' || h.front === 'none') {
    /* 往後梳：從髮際線往後走 */
    for (let i = 0; i < 9; i++) {
      const u = (i - 4) / 4;
      const a = on([u * 7.3, 14.4 - Math.abs(u) ** 2 * 3.4, 8 - Math.abs(u) ** 2 * 4], 0.15);
      const b = on([u * 5.6, 18.5, -8], 1.2);
      put(`front:b${i}`, sweep(a, b, 0.2, 1.1, (h.front === 'back' ? 1.7 : 0.8) * vol, 0, 6), 3.3, {
        root: 0.75,
        belly: 0.4,
        tip: 0.6,
        sway: 0,
      });
    }
  }
  /* 前髮和後面之間：蓋住太陽穴、耳朵上面 */
  if (!gather)
    for (const s of [1, -1])
      for (let i = 0; i < 3; i++) {
        const a = on([s * 3, 20.4, 1.4 - i * 1.6], 0.6);
        const b = on([s * 8.2, 8.8 - i * 0.6, 2.6 - i * 2.6], 1.0);
        put(`top:${s > 0 ? 'l' : 'r'}${i}`, sweep(a, b, 0.6, 1.0 * vol, 0.8 * vol, 0, 6), 4.1, {
          root: 0.5,
          tip: 0.7,
          sway: 0.2,
        });
      }

  /* ---------- 鬢髮 ---------- */
  const sl = h.sideLength / 100;
  for (const s of [1, -1]) {
    const S = s > 0 ? 'l' : 'r';
    const root = on([s * 5.4, 19, 3.8], 0.9);
    const temple = on([s * 7.9, 9.8, 4.6], 1.2 * vol);
    const base = sweep(root, temple, 0.7, 1.2 * vol, 0.7 * vol, 0, 5);
    const down = (
      len0: number,
      w: number,
      o: { tip?: number; dx?: number; dz?: number; wave?: number; pull?: number } = {},
      id = '0',
    ) => {
      const p = [
        ...base.map((v) => add(v, [(o.dx ?? 0) * 0.4 * s, 0, (o.dz ?? 0) * 0.5])),
        ...hang(add(temple, [(o.dx ?? 0) * s, 0, o.dz ?? 0]), [s * 0.06, -1, 0.02], len0 * sl, {
          gap: 1.0,
          pull: o.pull ?? 0.3,
        }),
      ];
      put(`side:${S}${id}`, wavy(p, Math.max(h.wave / 110, o.wave ?? 0), s), w, {
        tip: o.tip ?? 1,
        belly: 0.6,
        root: 0.4,
      });
    };
    if (h.side === 'thin') {
      down(9.5, 1.9);
      down(6.4, 1.6, { dz: -1.4 }, '1');
    }
    if (h.side === 'short') down(4.6, 2.2);
    if (h.side === 'long') {
      down(27, 2.5);
      down(22, 2.2, { dz: -1.5, dx: 0.2 }, '1');
      down(10, 1.5, { dz: 0.8, dx: -0.3 }, '2');
    }
    if (h.side === 'hime') {
      down(9.2, 3.4, { tip: 0.05 });
      down(9.0, 3.0, { tip: 0.05, dz: -2 }, '1');
    }
    if (h.side === 'wavy') {
      down(22, 2.6, { wave: 0.7 });
      down(18, 2.3, { dz: -1.5, wave: 0.8 }, '1');
    }
    if (h.side === 'drill') coil(`side:${S}`, temple, [s * 0.1, -1, 0], 17 * sl, 1.7, base);
    if (h.side === 'braid') braid(`side:${S}`, temple, [s * 0.04, -1, 0.03], 20 * sl, 1.35, base);
  }

  /* ---------- 後髮 ---------- */
  const bl = h.backLength / 100;
  /** 從髮旋往後繞到頭的 angle（0＝正後方、±90＝旁邊），高度 y 的地方，再垂下去 */
  const rear = (
    id: string,
    angle: number,
    y: number,
    length: number,
    w: number,
    o: {
      layer?: number;
      flare?: number;
      tip?: number;
      lift?: number;
      wave?: number;
      arch?: number;
      kick?: number;
      from?: V3;
      color?: string;
    } = {},
  ) => {
    const a = (angle * Math.PI) / 180;
    const E: V3 = [Math.sin(a) * 9, y, -Math.cos(a) * 10 + C[2]];
    const up = (o.layer ?? 0) + (o.lift ?? 1.2) * vol;
    const edge = on(E, up);
    const from = o.from ?? add(whorl, [Math.sin(a) * 1.4, 0, -Math.cos(a) * 1.4 - 0.4]);
    const top = sweep(from, edge, 0.5 + (o.layer ?? 0), up, (o.arch ?? 0.9) * vol, 0, 6);
    let d = unit(sub(top.at(-1) as V3, top.at(-2) as V3));
    if (o.kick) d = unit(add(d, unit([E[0], 0, E[2]]), o.kick));
    const tail =
      length > 0.5
        ? hang(edge, d, length, {
            gap: 0.9 + (o.layer ?? 0),
            flare: o.flare ?? 0,
            pull: o.kick ? 0.08 : 0.24,
          })
        : [];
    put(`back:${id}`, wavy([...top, ...tail], Math.max(h.wave / 85, o.wave ?? 0), angle), w, {
      tip: o.tip ?? 0.9,
      root: 0.36,
      belly: length > 12 ? 0.62 : 0.55,
      color: o.color,
    });
  };
  const fan = (n: number, max: number, f: (angle: number, i: number, u: number) => void) => {
    for (let i = 0; i < n; i++) {
      const u = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
      f(u * max, i, u);
    }
  };
  if (!gather)
    switch (h.back) {
      case 'neat':
        fan(9, 104, (a, i) => rear(`a${i}`, a, 9.5, 1.8 * bl, 4.0, { layer: 0.25, lift: 0.8 }));
        fan(8, 88, (a, i) => rear(`b${i}`, a, 5.2, 2.6 * bl, 3.6, { lift: 0.45 }));
        break;
      case 'short':
        fan(9, 106, (a, i) => rear(`a${i}`, a, 11, 3.2 * bl, 4.2, { layer: 0.5, kick: 0.35 }));
        fan(8, 96, (a, i) => rear(`b${i}`, a, 7.2, 3.4 * bl, 4.0, { layer: 0.2, kick: 0.2 }));
        fan(7, 80, (a, i) => rear(`c${i}`, a, 4.2, 3.4 * bl, 3.4, { lift: 0.6 }));
        break;
      case 'bob':
        fan(11, 112, (a, i) =>
          rear(`a${i}`, a, 8.5, 8.2 * bl - Math.abs(a) * 0.008, 4.5, {
            layer: 0.35,
            lift: 1.7,
            tip: 0.35,
            flare: -0.05,
          }),
        );
        fan(8, 95, (a, i) => rear(`b${i}`, a, 5, 5.6 * bl, 4.2, { lift: 0.8, tip: 0.4 }));
        break;
      case 'layer':
        fan(9, 110, (a, i) =>
          rear(`a${i}`, a, 9, 9 * bl, 4.6, { layer: 0.6, kick: 0.12, flare: 0.05 }),
        );
        fan(10, 104, (a, i) => rear(`b${i}`, a, 6.5, 14 * bl, 4.4, { layer: 0.15 }));
        fan(7, 76, (a, i) => rear(`c${i}`, a, 4, 17 * bl, 4.0, { lift: 0.5 }));
        break;
      case 'long':
        fan(9, 108, (a, i) =>
          rear(`a${i}`, a, 9, (34 - Math.abs(a) * 0.05) * bl, 5.0, { layer: 0.55, flare: 0.012 }),
        );
        fan(10, 100, (a, i) =>
          rear(`b${i}`, a, 6.6, (42 - Math.abs(a) * 0.05) * bl, 5.0, { layer: 0.15 }),
        );
        fan(8, 74, (a, i) => rear(`c${i}`, a, 4.2, 47 * bl, 5.0, { lift: 0.4 }));
        break;
      case 'hime':
        fan(11, 106, (a, i) => rear(`a${i}`, a, 8.4, 38 * bl, 4.8, { layer: 0.3, tip: 0.08 }));
        fan(9, 84, (a, i) => rear(`b${i}`, a, 5, 34 * bl, 5.0, { lift: 0.6, tip: 0.08 }));
        break;
      case 'wolf':
        fan(9, 108, (a, i) => rear(`a${i}`, a, 11.5, 4.4 * bl, 4.4, { layer: 0.7, kick: 0.55 }));
        fan(9, 100, (a, i) => rear(`b${i}`, a, 7.4, 7.6 * bl, 4.0, { layer: 0.3, kick: 0.3 }));
        fan(8, 70, (a, i) => rear(`c${i}`, a, 4.0, 13 * bl, 3.2, { lift: 0.4, flare: 0.04 }));
        break;
      case 'spiky':
        fan(8, 112, (a, i) =>
          rear(`a${i}`, a, 15, 6.6 * bl, 4.6, { layer: 0.7, kick: 1.7, arch: 1.2 }),
        );
        fan(9, 108, (a, i) => rear(`b${i}`, a, 11, 6.2 * bl, 4.6, { layer: 0.4, kick: 1.3 }));
        fan(9, 100, (a, i) => rear(`c${i}`, a, 7, 5.4 * bl, 4.2, { layer: 0.1, kick: 0.9 }));
        fan(6, 72, (a, i) => rear(`d${i}`, a, 4, 4.8 * bl, 3.4, { lift: 0.4, kick: 0.5 }));
        break;
      case 'curly':
        fan(10, 112, (a, i) =>
          rear(`a${i}`, a, 9.4, 17 * bl, 4.4, { layer: 0.9, wave: 0.95, flare: 0.05, lift: 1.7 }),
        );
        fan(10, 100, (a, i) => rear(`b${i}`, a, 6.4, 23 * bl, 4.4, { layer: 0.3, wave: 1.0 }));
        fan(7, 72, (a, i) => rear(`c${i}`, a, 4, 27 * bl, 4.0, { lift: 0.5, wave: 0.9 }));
        break;
      case 'flip':
        fan(11, 110, (a, i) =>
          rear(`a${i}`, a, 8, 9 * bl, 4.5, { layer: 0.4, flare: 0.62, lift: 1.4 }),
        );
        fan(8, 90, (a, i) => rear(`b${i}`, a, 5, 9 * bl, 4.2, { lift: 0.6, flare: 0.5 }));
        break;
      case 'under':
        fan(10, 112, (a, i) => rear(`a${i}`, a, 11.4, 3.4 * bl, 4.4, { layer: 0.9, lift: 1.6 }));
        break;
      default:
        break;
    }

  /* ---------- 綁起來 ---------- */
  const tl = h.tailLength / 100;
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
  function braid(id: string, at: V3, dir: V3, length: number, r: number, base: V3[] = []) {
    const n = Math.max(3, Math.round(length / (r * 1.45)));
    let q = at;
    let d = unit(dir);
    if (base.length) put(`${id}b`, [...base, at], r * 2, { tip: 0, root: 0.5 });
    for (let i = 0; i < n; i++) {
      const s = i % 2 ? 1 : -1;
      const k = 1 - 0.35 * (i / n);
      d = unit(add(d, [0, -1, 0], 0.2));
      const e = clear(add(q, d, length / n), r + 0.6);
      const away = unit([q[0] - C[0], 0, q[2] - C[2]]);
      const side = unit(cross(d, away));
      const p0 = add(q, side, s * r * 0.75 * k);
      const p1 = add(add(mix3(q, e, 0.7), side, s * r * 0.55 * k), away, r * 0.35);
      const p2 = add(add(q, d, (length / n) * 1.7), side, -s * r * 0.45 * k);
      put(`${id}k${i}`, [p0, p1, p2], r * 1.7 * k, {
        tip: 0.25,
        root: 0.55,
        belly: 0.5,
        thick: r * 1.25 * k,
        sway: 0.3,
      });
      q = e;
    }
    const end = Array.from({ length: 4 }, (_, i) => clear(add(q, d, (i * length) / 14), 1));
    put(`${id}e`, end, r * 1.5, { tip: 1, root: 0.55, belly: 0.4, thick: r, sway: 0.4 });
  }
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
      const [p, q] = [on(from, 0.1), unit(sub(tie, C))];
      const near = dot(unit(sub(p, C)), q);
      /* 綁的地方在正對面：從頭頂旁邊繞過去，不可以橫過額頭 */
      const over = Math.max(0, Math.min(1, (0.1 - near) / 0.6));
      const mid = mix3(
        unit(add(unit(sub(p, C)), q)),
        unit([(from[0] / 9) * 0.55 + Math.sign(from[0] || 1) * 0.12, 1, -0.1]),
        over,
      );
      const way = on(add(C, mid), 0.6 * vol);
      const path =
        over > 0
          ? [
              ...sweep(p, way, 0.25, 0.6 * vol, 0.2 * vol, 0, 4),
              ...sweep(way, tie, 0.6 * vol, 0.9, 0.2 * vol, 0, 4).slice(1),
            ]
          : sweep(p, tie, 0.25, 0.9, 0.55 * vol, 0, 6);
      put(`up:${id}${i}`, path, 4.0, { root: 0.8, belly: 0.35, tip: 0.35, sway: 0 });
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
  const band = (id: string, tie: V3, r = 1.5) => {
    const u = unit(sub(tie, C));
    out.push({
      id: `band:${id}`,
      path: [add(tie, u, -0.7), tie, add(tie, u, 0.9)],
      width: r * 2.1,
      thick: r * 2.1,
      tip: 0,
      root: 0.9,
      belly: 0.5,
      color: 'band',
      hub: add(tie, [0, 0, 9]),
      sway: 0,
    });
  };
  const tail = (id: string, tie: V3, length: number, n: number, w: number, push = 1) => {
    const u = unit(sub(tie, C));
    band(id, tie);
    const a = unit(cross(u, [0, 1, 0.01]));
    const b = cross(a, u);
    for (let i = 0; i < n; i++) {
      const an = (i / n) * Math.PI * 2;
      const r = i === 0 ? 0 : 1;
      const d = unit(add(add(u, a, Math.cos(an) * 0.34 * r), b, Math.sin(an) * 0.3 * r + 0.05));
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
      });
    }
  };
  const bun = (id: string, tie: V3, r: number) => {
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
        tip: 0.3,
        root: 0.6,
        belly: 0.4,
        sway: 0,
      });
    }
    put(`tail:${id}m`, [add(mid, u, -r * 0.7), mid, add(mid, u, r * 0.75)], r * 1.7, {
      hub: add(mid, [0, 0, 30]),
      thick: r * 1.7,
      tip: 0,
      root: 0.8,
      belly: 0.4,
      sway: 0,
    });
  };
  const back = (y: number, x = 0): V3 => on([x, y, -11], 0.9);
  switch (h.tail) {
    case 'pony': {
      const t = back(14);
      toward('p', t, 0, 15);
      tail('p', t, 30 * tl, 8, 5.0);
      break;
    }
    case 'highpony': {
      const t = back(19.6);
      toward('p', t, 0, 16);
      tail('p', t, 40 * tl, 9, 5.4, 1.2);
      break;
    }
    case 'lowpony': {
      const t = back(4.6);
      toward('p', t, 0, 14);
      tail('p', t, 30 * tl, 6, 3.4, 0.7);
      break;
    }
    case 'sidepony': {
      const s = h.part >= 0 ? 1 : -1;
      const t = on([s * 9, 11, -4], 0.9);
      toward('p', t, 0, 15);
      tail('p', t, 28 * tl, 7, 3.8);
      break;
    }
    case 'twin':
    case 'lowtwin':
      for (const s of [1, -1] as const) {
        const t = h.tail === 'twin' ? on([s * 8, 16.6, -3.4], 0.9) : on([s * 7, 5.4, -6.4], 0.9);
        const id = s > 0 ? 'l' : 'r';
        toward(id, t, s, 10);
        tail(id, t, (h.tail === 'twin' ? 40 : 24) * tl, 7, 4.8);
      }
      break;
    case 'bun': {
      const t = back(17.5);
      toward('p', t, 0, 16);
      bun('p', t, 4.2 * Math.sqrt(tl));
      break;
    }
    case 'twobun':
      for (const s of [1, -1] as const) {
        const t = on([s * 6.4, 19, -2.6], 0.6);
        const id = s > 0 ? 'l' : 'r';
        toward(id, t, s, 10);
        bun(id, t, 3.3 * Math.sqrt(tl));
      }
      break;
    case 'braid': {
      const t = back(5);
      toward('p', t, 0, 14);
      band('p', t, 1.3);
      braid('tail:p', t, [0, -0.5, -1], 32 * tl, 2.2);
      break;
    }
    case 'twinbraid':
      for (const s of [1, -1] as const) {
        const t = on([s * 7.4, 5, -5.2], 0.7);
        const id = s > 0 ? 'l' : 'r';
        toward(id, t, s, 10);
        band(id, t, 1.1);
        braid(`tail:${id}`, t, [s * 0.6, -1, 0.35], 27 * tl, 1.75);
      }
      break;
    case 'halfup': {
      const t = back(15);
      for (let i = 0; i < 9; i++) {
        const a = ((i / 8) * 2 - 1) * 112 * (Math.PI / 180);
        put(
          `up:h${i}`,
          sweep(
            on([Math.sin(a) * 9, 13.4 - Math.abs(a) * 1.5, Math.cos(a) * 9], 0.5),
            t,
            1.2,
            2.2,
            0.7 * vol,
            0,
            6,
          ),
          3.6,
          { root: 0.8, belly: 0.35, tip: 0.35, sway: 0 },
        );
      }
      tail('h', on([0, 15, -11], 2.0), 20 * tl, 5, 3.0, 0.8);
      break;
    }
    case 'drills':
      for (const s of [1, -1] as const) {
        const t = on([s * 8.4, 12, -4], 1.4);
        band(s > 0 ? 'l' : 'r', t, 1.2);
        coil(`tail:${s > 0 ? 'l' : 'r'}`, add(t, [s * 1.6, 0, 0]), [s * 0.28, -1, 0], 28 * tl, 2.9);
      }
      break;
    default:
      break;
  }

  /* ---------- 鬍子 ---------- */
  const el = h.beardLength / 100;
  /** 鬍子的一小束：不跟著「凌亂」，那是給長頭髮的，用在這裡會整束跑掉 */
  const tuft = (id: string, path: V3[], width: number, more: Partial<Lock> = {}) => {
    out.push({
      id: `beard:${id}`,
      path,
      width,
      thick: width * 0.5,
      tip: 0.95,
      root: 0.55,
      belly: 0.4,
      color: 'beard',
      sway: 0,
      ...more,
    });
  };
  const lipY = mouth.y;
  const under = 4.35;
  /** 上唇：從人中往旁邊梳，一邊 n 束 */
  const lip = (n: number, reach: number, drop: number, w: number, tipUp = 0) => {
    for (const s of [1, -1])
      for (let i = 0; i < n; i++) {
        const t = n === 1 ? 0 : i / (n - 1);
        const x0 = 0.14 + t * reach * Math.min(0.42, 0.075 * n);
        const y0 = lerp(under - 0.1, under - 0.32, t);
        const x1 = lerp(reach * 0.5, reach, n === 1 ? 1 : t) * lerp(1, el, 0.6);
        const y1 = lipY + 0.62 - drop * (0.55 + 0.45 * t) * el;
        const path = [
          face(x0 * s, y0, 0.12),
          face(lerp(x0, x1, 0.45) * s, lerp(y0, y1, 0.35) + 0.06, 0.42),
          face(x1 * s, y1, 0.36),
        ];
        if (tipUp) {
          const end = path[2] as V3;
          path.push(
            add(end, [s * 0.62 * el, 0.12 + tipUp * 0.2, -0.1]),
            add(end, [s * 0.85 * el, tipUp * el, 0]),
          );
        }
        tuft(`${s > 0 ? 'l' : 'r'}lip${i}`, path, w);
      }
  };
  /** 下巴的邊：a＝離正前方幾度，low＝離下巴多高 */
  const jaw = (a: number, up: number, lift: number): V3 => {
    const r = (a * Math.PI) / 180;
    const rise = 0.35 + (Math.abs(a) / 90) ** 1.7 * 6.2 + up;
    return on([Math.sin(r) * 7.6, rise, Math.cos(r) * 7.8], lift);
  };
  /** 沿著下巴長一圈 */
  const rim = (to: number, n: number, up: number, length: number, w: number, row: string) => {
    for (let i = 0; i < n; i++) {
      const u = (i / (n - 1)) * 2 - 1;
      const a = u * to;
      /* 嘴巴前面要留空 */
      const low = (b: number) => (Math.abs(b) < 26 ? Math.min(up, lipY - 1.15) : up);
      /* 往前往下斜斜地長，一束疊一束；直直往下會像一串珠子 */
      const slant = Math.sign(u) * 9 * Math.min(1, Math.abs(u) * 3);
      const l = length * el * (1 - 0.45 * Math.abs(u) ** 1.6);
      const p = jaw(a + slant * 0.6, low(a) + 0.35, 0);
      const q = jaw(a, low(a) - 0.35, 0.34);
      const e = jaw(a - slant * 0.7, low(a) - 0.9, 0.42);
      const end: V3 = [e[0] * 0.95, e[1] - l, e[2] * 0.97 + 0.1];
      tuft(`${row}${i}`, [p, q, mix3(q, end, 0.5), end], w);
    }
  };
  /** 下巴中間往下長的一把 */
  const chin = (spread: number, n: number, length: number, w: number, hangs = false) => {
    for (let i = 0; i < n; i++) {
      const u = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
      const x = u * spread;
      const p = face(x, Math.max(0.35, lipY - 1.25 - Math.abs(u) * 0.25), 0.1);
      const q = add(face(x * 1.05, 0.2, 0.55), [0, -0.35, 0]);
      const l = length * el * (1 - 0.35 * u * u);
      const down = hangs
        ? hang(q, [u * 0.08, -1, 0.16], l, { gap: 0.5, pull: 0.3 })
        : [add(q, [-x * 0.22, -l * 0.55, 0.12]), add(q, [-x * 0.55, -l, 0.05])];
      tuft(`chin${i}`, [p, q, ...down], w, hangs ? { sway: 0.8, belly: 0.35 } : {});
    }
  };
  switch (h.beard) {
    case 'thin':
      lip(1, 2.0, 0.35, 0.42);
      break;
    case 'stache':
      lip(3, 2.5, 1.0, 0.8);
      break;
    case 'curl':
      lip(2, 2.1, 0.25, 0.66, 1.25);
      break;
    case 'walrus':
      lip(5, 2.7, 1.55, 1.0);
      break;
    case 'goatee':
      chin(1.0, 5, 2.6, 0.95);
      break;
    case 'vandyke':
      lip(3, 2.2, 0.55, 0.6);
      chin(0.75, 4, 3.0, 0.85);
      break;
    case 'strap':
      rim(84, 35, 0.4, 0.5, 0.95, 'jaw');
      break;
    case 'full':
      rim(84, 27, 1.6, 0.9, 1.25, 'top');
      rim(82, 31, 0.4, 1.7, 1.25, 'jaw');
      chin(1.3, 7, 1.9, 1.05);
      lip(4, 2.7, 1.25, 0.95);
      break;
    case 'wizard':
      rim(84, 25, 1.6, 1.6, 1.4, 'top');
      rim(80, 27, 0.4, 5.0, 1.6, 'jaw');
      chin(2.8, 9, 21, 2.2, true);
      lip(4, 3.0, 2.6, 1.0);
      break;
    default:
      break;
  }

  /* ---------- 呆毛 ---------- */
  const spike = (id: string, x: number, pts: V3[], w: number) => {
    const p = on([x, 21.6, 1.5], 0.4);
    put(`ahoge:${id}`, [p, ...pts.map((v) => add(p, v))], w, {
      root: 0.5,
      belly: 0.45,
      tip: 1,
      thick: w * 0.5,
      hub: add(p, [0, 0, -14]),
      sway: 1.6,
    });
  };
  if (h.ahoge === 'one')
    spike(
      '0',
      0.6,
      [
        [-0.4, 2.6, 0.4],
        [1.2, 5.0, 1.4],
        [4.4, 5.0, 2.6],
      ],
      1.5,
    );
  if (h.ahoge === 'two') {
    spike(
      '0',
      0.8,
      [
        [0.8, 2.6, 0.6],
        [2.8, 4.2, 2.0],
        [4.8, 3.2, 3.6],
      ],
      1.2,
    );
    spike(
      '1',
      -0.8,
      [
        [-0.8, 2.6, 0.6],
        [-2.8, 4.2, 2.0],
        [-4.8, 3.2, 3.6],
      ],
      1.2,
    );
  }
  if (h.ahoge === 'curl')
    spike(
      '0',
      0,
      [
        [0.4, 3, 0.4],
        [2.4, 5.4, 0.8],
        [4.6, 4.2, 1.2],
        [3.6, 2.2, 1.4],
        [2.2, 3.4, 1.4],
      ],
      1.3,
    );
  if (h.ahoge === 'spring')
    spike(
      '0',
      0,
      Array.from(
        { length: 16 },
        (_, i) => [Math.sin(i * 0.95) * 1.1, 1 + i * 0.4, Math.cos(i * 0.95) * 1.1] as V3,
      ),
      0.9,
    );
  if (h.ahoge === 'bolt')
    spike(
      '0',
      0,
      [
        [1.6, 2.2, 0.2],
        [0.2, 3.2, 0.4],
        [2.4, 6.0, 0.8],
      ],
      1.6,
    );
  return out;
}
export { dot };

/** 頭皮上的一層底：髮束之間的縫才不會看到皮膚 */
/** more：再往外多少（頭皮的面比較粗時，才不會戳出來） */
export function capGeo(head: HeadModel, h: HairStyle, more = 0): Geo {
  const vol = h.volume / 100;
  let g = sheet(44, 56, (v, u) => head.point(v * 0.8, u * Math.PI * 2), { closed: true });
  g = withNormals(g);
  const line = (x: number, z: number) => {
    const e = (a: number, b: number, t: number) => {
      const k = clamp(t, 0, 1);
      return a + (b - a) * k * k * (3 - 2 * k);
    };
    const front = 15.0 - (x * x) / 60;
    if (z > 1.8) return e(9.4, front, (z - 1.8) / 4.6);
    if (z > -2.6) return e(9.0, 9.4, (z + 2.6) / 4.4);
    return e(h.back === 'under' ? 9.6 : 3.4, 9.0, (z + 6.4) / 3.8);
  };
  g = keep(g, (x, y, z) => line(x, z) - y);
  const lifted = puff(g, 1);
  const [a, b] = [g.position, lifted.position];
  return warp(g, (x, y, z, i) => {
    const d = y - line(x, z);
    const k = Math.min(0.62 * vol, 0.12 + d * 0.32) + more * clamp(d, 0, 1);
    return [
      x + ((b[i * 3] as number) - (a[i * 3] as number)) * k,
      y + ((b[i * 3 + 1] as number) - (a[i * 3 + 1] as number)) * k,
      z + ((b[i * 3 + 2] as number) - (a[i * 3 + 2] as number)) * k,
    ];
  });
}
