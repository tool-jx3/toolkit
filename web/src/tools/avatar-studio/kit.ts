/** 機能風配件：臂章、袖口的綁繩、腿環、護膝。量好外面那一層有多粗，再繞上去。 */
import { Vector3 } from 'three';
import { SIDES, type Side, signOf } from '@/core/doll/skeleton';
import { Builder, type Cloth, disc, type Garment, lerp, pipe, type Tailor, type V3 } from './cloth';
import { type Geo, sheet, turned } from './mesh';
import { B, type Skin } from './rig';

export const KITS = ['badge', 'cords', 'strap', 'knees'] as const;
export type Kit = (typeof KITS)[number];

export type Layer = Pick<Cloth, 'geo' | 'skin'> | { geo: Geo; skin: Skin };
type Part = 'arm' | 'leg';
/** 正前方是 0、朝外側是 90 度 */
const OUT = Math.PI / 2;
const TURN = 24;
const STEP = 0.8;
/** 比這個遠的是裙子、寬袖口，不算貼著手腳的 */
const FAR = { arm: 11, leg: 15 };

interface Limb {
  /** 離根部 d 公分、角度 a 的地方，表面多遠 */
  reach(d: number, a: number): number;
  /** 表面再往外 lift 公分 */
  on(d: number, a: number, lift: number): V3;
  /** 離中線 r 公分 */
  at(d: number, a: number, r: number): V3;
  length: number;
  /** 手肘、膝蓋在哪裡 */
  bend: number;
}
function limbOf(t: Tailor, part: Part, side: Side, layers: readonly Layer[]): Limb {
  const { place } = t.rig;
  const [root, mid, end] = (
    part === 'arm' ? ['arm', 'fore', 'hand'] : ['thigh', 'shin', 'foot']
  ).map((k) => place[`${k}${side}` as 'armL'].p) as [Vector3, Vector3, Vector3];
  const down = end.clone().sub(root);
  const length = down.length();
  down.divideScalar(length);
  const front = new Vector3(0, 0, 1).addScaledVector(down, -down.z).normalize();
  const out = new Vector3().crossVectors(down, front);
  if (out.x * signOf(side) < 0) out.negate();
  const mine = new Set(
    part === 'arm' ? [B[`arm${side}`], B[`fore${side}`]] : [B[`thigh${side}`], B[`shin${side}`]],
  );
  const most = new Float32Array(Math.ceil(length / STEP + 2) * TURN);
  const slot = (d: number, a: number): number => {
    const k = Math.round(d / STEP);
    return k < 0 || k * TURN >= most.length
      ? -1
      : k * TURN + (((Math.round((a / (Math.PI * 2)) * TURN) % TURN) + TURN) % TURN);
  };
  const v = new Vector3();
  for (const { geo, skin } of layers)
    for (let i = 0; i < geo.position.length / 3; i++) {
      if (!mine.has(skin.bones[i * 4] as number)) continue;
      v.fromArray(geo.position, i * 3).sub(root);
      const d = v.dot(down);
      const [f, o] = [v.dot(front), v.dot(out)];
      const r = Math.hypot(f, o);
      const k = slot(d, Math.atan2(o, f));
      if (k >= 0 && r < FAR[part]) most[k] = Math.max(most[k] as number, r);
    }
  /* 網格比格子疏的地方是空的：看旁邊的 */
  const reach = (d: number, a: number): number => {
    let r = 0;
    for (const da of [-1, 0, 1])
      for (const dd of [-1, 0, 1]) {
        const k = slot(d + dd * STEP, a + (da * Math.PI * 2) / TURN);
        if (k >= 0) r = Math.max(r, most[k] as number);
      }
    return r;
  };
  const at = (d: number, a: number, r: number): V3 => {
    const [c, s] = [Math.cos(a) * r, Math.sin(a) * r];
    return [
      root.x + down.x * d + front.x * c + out.x * s,
      root.y + down.y * d + front.y * c + out.y * s,
      root.z + down.z * d + front.z * c + out.z * s,
    ];
  };
  return {
    reach,
    at,
    on: (d, a, lift) => at(d, a, reach(d, a) + lift),
    length,
    bend: mid.distanceTo(root),
  };
}
/** 薄片的正面朝外：離中線遠的那一面 */
function facing(l: Limb, g: Geo): Geo {
  let s = 0;
  const [o, e] = [l.at(0, 0, 0), l.at(l.length, 0, 0)];
  const u = e.map((k, i) => (k - (o[i] as number)) / l.length) as unknown as V3;
  for (let i = 0; i < g.position.length; i += 3) {
    const p = [0, 1, 2].map((k) => (g.position[i + k] as number) - (o[k] as number)) as V3;
    const d = p[0] * u[0] + p[1] * u[1] + p[2] * u[2];
    for (let k = 0; k < 3; k++)
      s += ((p[k] as number) - (u[k] as number) * d) * (g.normal[i + k] as number);
  }
  return s >= 0 ? g : turned(g);
}
/** 繞一圈的帶子：一圈差不多粗才像綁緊的 */
function loop(l: Limb, d0: number, d1: number, lift: number, slant = 0): Geo {
  const n = 36;
  const mid = (d0 + d1) / 2;
  const tight = Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const d = mid + Math.cos(a) * slant;
    return Math.max(l.reach(d0 + Math.cos(a) * slant, a), l.reach(d, a), l.reach(d1, a));
  });
  return facing(
    l,
    sheet(
      2,
      n,
      (v, u) => {
        const i = Math.round(u * n);
        const near =
          ((tight[i] as number) * 2 +
            (tight[(i + 1) % n] as number) +
            (tight[(i + n - 1) % n] as number)) /
          4;
        const a = u * Math.PI * 2;
        return l.at(
          lerp(d0, d1, v) + Math.cos(a) * slant,
          a,
          Math.max(near, tight[i] as number) + lift,
        );
      },
      { closed: true },
    ),
  );
}
/** 這一塊裡面最外面多遠 */
function highest(
  l: Limb,
  [d0, d1]: readonly [number, number],
  [a0, a1]: readonly [number, number],
): number {
  let r = 0;
  for (let i = 0; i <= 6; i++)
    for (let j = 0; j <= 6; j++) r = Math.max(r, l.reach(lerp(d0, d1, i / 6), lerp(a0, a1, j / 6)));
  return r;
}
/** 貼在外面的一片硬的：不跟著皺褶起伏 */
function plate(
  l: Limb,
  [d0, d1]: readonly [number, number],
  [a0, a1]: readonly [number, number],
  lift: (v: number, u: number) => number,
  { rows = 8, cols = 10, round = 0 } = {},
): Geo {
  const r = highest(l, [d0, d1], [a0, a1]);
  const [dm, am] = [(d0 + d1) / 2, (a0 + a1) / 2];
  return facing(
    l,
    sheet(rows, cols, (v, u) => {
      /* 四個角往內收 */
      const [p, q] = [v * 2 - 1, u * 2 - 1];
      const k = 1 - round * (p * p * q * q);
      return l.at(
        dm + ((d1 - d0) / 2) * p * k,
        am + ((a1 - a0) / 2) * q * k,
        r + lift(p * k, q * k),
      );
    }),
  );
}
/** 垂下來的繩頭 */
function tail(l: Limb, d: number, a: number, long: number, thick: number): [cord: Geo, tip: Geo] {
  const side = (k: number) => a + Math.sin(k * 5) * 0.05;
  const r = l.reach(d, a) + 0.7;
  const at = (k: number): V3 => l.at(d + k * long, side(k), r + 0.25 + Math.sin(k * 3) * 0.35);
  const cord = pipe([0, 0.25, 0.5, 0.75, 1].map(at), () => [thick, thick], { n: 14, around: 6 });
  const tip = pipe([at(0.98), at(1.18)], () => [thick * 1.5, thick * 1.5], { n: 3, around: 6 });
  return [cord, tip];
}

/** 臂章：左上臂一圈，外側一塊牌子（圖案是自己畫的箭頭與橫線） */
function badge(t: Tailor, l: Limb, low: boolean): void {
  const mid = l.length * (low ? 0.49 : 0.36);
  const bind = t.bind.body;
  t.add('badge', loop(l, mid - 3.4, mid + 3.4, 0.45), { bind, thick: 0.35 });
  for (const s of [-1, 1])
    t.add('badge-edge', loop(l, mid + s * 3.4 - 0.45, mid + s * 3.4 + 0.45, 0.62), {
      tone: 'trim',
      bind,
      thick: 0.3,
    });
  const w = 2.3 / (l.reach(mid, OUT) + 0.9);
  t.add(
    'badge-plate',
    plate(l, [mid - 2.5, mid + 2.5], [OUT - w, OUT + w], () => 0.75),
    {
      tone: 'sub',
      bind,
      thick: 0.35,
    },
  );
  for (const [d, high, tilt] of [
    [mid - 1.3, 0.32, 0.9],
    [mid - 0.2, 0.32, 0.9],
    [mid + 1.5, 0.26, 0],
  ] as const)
    t.add('badge-mark', chevron(l, [mid - 2.5, mid + 2.5], d, high, w, tilt), {
      tone: 'trim',
      bind,
      line: 0,
    });
}
/** 牌子上的一條記號：tilt＝中間比兩邊低多少（箭頭）；高度和牌子量同一塊 */
function chevron(
  l: Limb,
  [d0, d1]: readonly [number, number],
  d: number,
  high: number,
  w: number,
  tilt: number,
): Geo {
  const r = highest(l, [d0, d1], [OUT - w, OUT + w]);
  return facing(
    l,
    sheet(1, 12, (v, u) => {
      const q = u * 2 - 1;
      return l.at(
        d + (v * 2 - 1) * high + (1 - Math.abs(q)) * tilt - tilt / 2,
        OUT + q * w * 0.66,
        r + 1.02,
      );
    }),
  );
}
/** 袖口的綁繩：兩圈細繩，外側打結，兩條繩頭 */
function cords(t: Tailor, l: Limb): void {
  const bind = t.bind.body;
  for (const [d, slant] of [
    [l.length * 0.8, 0.5],
    [l.length * 0.87, -0.4],
  ] as const)
    t.add('cord', loop(l, d - 0.42, d + 0.42, 0.42, slant), { tone: 'sub', bind, thick: 0.35 });
  const d = l.length * 0.835;
  const a = OUT * 0.75;
  const knot = l.on(d, a, 0.75);
  const far = l.on(d, a, 1.75);
  t.add(
    'cord-knot',
    disc(knot, [far[0] - knot[0], far[1] - knot[1], far[2] - knot[2]], 0.75, 0.6),
    { tone: 'sub', bind },
  );
  const [rope, tips] = [new Builder(), new Builder()];
  for (const [da, long] of [
    [0.16, 4.6],
    [-0.14, 3.7],
  ] as const) {
    const [c, e] = tail(l, d, a + da, long, 0.26);
    rope.add(c);
    tips.add(e);
  }
  /* 繩頭掛在前臂上，不跟著手掌轉 */
  const w = bind(...l.at(l.length * 0.8, 0, 0));
  t.add('cord-tail', rope.done(), { tone: 'sub', bind: () => w, double: false });
  t.add('cord-tip', tips.done(), { tone: 'metal', bind: () => w, double: false });
}
/** 腿環：兩條帶子、中間直的連著、一個扣子 */
function strap(t: Tailor, l: Limb): void {
  const bind = t.bind.body;
  const d = l.bend * 0.52;
  t.add('strap', loop(l, d - 1.5, d + 1.5, 0.4), { bind, thick: 0.35 });
  t.add('strap', loop(l, d + 4.1, d + 5.3, 0.4), { bind, thick: 0.35 });
  const w = 1.1 / l.reach(d, OUT);
  for (const a of [OUT - 0.42, OUT + 0.42])
    t.add(
      'strap-link',
      plate(l, [d - 2.1, d + 5.6], [a - w * 0.6, a + w * 0.6], () => 0.55),
      {
        tone: 'sub',
        bind,
        thick: 0.25,
      },
    );
  const f = 0.55;
  t.add(
    'strap-buckle',
    plate(l, [d - 1.9, d + 1.9], [f - w * 1.7, f + w * 1.7], () => 0.75, { round: 0.12 }),
    { tone: 'metal', bind, thick: 0.4 },
  );
}
/** 護膝：前面一塊鼓起來的硬殼，後面兩條帶子 */
function knees(t: Tailor, l: Limb): void {
  const bind = t.bind.body;
  const k = l.bend;
  /* 寬褲子上不要跟著變寬 */
  const w = Math.min(0.95, 5.7 / l.reach(k, 0));
  for (const d of [k - 4.2, k + 4.6])
    t.add('knee-strap', loop(l, d - 0.8, d + 0.8, 0.32), { tone: 'sub', bind, thick: 0.3 });
  const dome = (v: number, u: number) =>
    0.35 + 1.1 * Math.sqrt(Math.max(0, 1 - v * v * 0.8)) * (1 - u ** 4 * 0.75);
  t.add('knee', plate(l, [k - 6, k + 6], [-w, w], dome, { rows: 14, cols: 16, round: 0.26 }), {
    bind,
    thick: 0.45,
  });
  t.add(
    'knee-plate',
    plate(l, [k - 3.4, k + 3.4], [-w * 0.59, w * 0.59], (v, u) => dome(v * 0.55, u * 0.6) + 0.85, {
      rows: 8,
      cols: 10,
      round: 0.22,
    }),
    { tone: 'trim', bind, thick: 0.35 },
  );
}

/** 腿上的在外套裡面、手上的在外套外面：layers＝那時候穿在身上的 */
export function makeKit(
  t: Tailor,
  part: Part,
  list: readonly Kit[],
  layers: readonly Layer[],
  /** 外套滑到上臂：臂章戴低一點，不要壓到領子 */
  low = false,
): Garment {
  const on = (k: Kit) => list.includes(k);
  const limb = (side: Side) => limbOf(t, part, side, layers);
  if (part === 'arm') {
    if (on('badge')) badge(t, limb('L'), low);
    if (on('cords')) for (const s of SIDES) cords(t, limb(s));
  } else {
    if (on('strap')) strap(t, limb('R'));
    if (on('knees')) for (const s of SIDES) knees(t, limb(s));
  }
  return t.out;
}
