/**
 * 滾進來的動作：真的算剛體。寶石的每個尖角碰到紙就推回去、有摩擦；
 * 每一種登場方式只給「現在大概要到哪裡」，像有人用手指輕輕推，怎麼顛、怎麼翻是算出來的。
 * 紙是 z = 0，z 朝上；長度的單位是寶石的半長。
 */
import { createRandom } from '@/core/timeline';
import type { Solid } from './cuts';
import {
  add,
  cross,
  type Mat3,
  matOf,
  mulQ,
  normQ,
  type Pose,
  type Quat,
  slerp,
  turnBy,
  turnV,
  type V3,
} from './vec';

/* ---------- 登場的性格 ---------- */

const ease = (t: number) => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};
const between = (u: number, a: number, b: number) => ease((u - a) / (b - a));

export interface EntryDef {
  id: string;
  name: string;
  hint: string;
  /** u（0～1）時離終點多遠：[沿著進場方向（1＝畫面外，0＝終點）, 往旁邊]；side 的單位是寶石的半長 */
  path: (u: number) => [number, number];
  /** 一開始的高度 */
  high?: number;
  /** 一開始的自轉（每秒弧度）：[翻滾, 平轉] */
  spin?: [number, number];
  /** 推的力道、帶著滾的力道、摩擦、彈性 */
  push?: number;
  roll?: number;
  grip?: number;
  bounce?: number;
  /** 什麼時候往上跳一下、多用力 */
  hops?: readonly (readonly [number, number])[];
  /** 建議的秒數 */
  seconds: number;
}
export const ENTRIES: readonly EntryDef[] = [
  {
    id: 'fluster',
    name: '慌慌張張',
    hint: '翻著跟斗衝進來，衝過頭再滾回來。',
    path: (u) => [
      1 - 1.16 * between(u, 0, 0.55) + 0.16 * between(u, 0.55, 0.92),
      0.5 * Math.sin(u * 7) * (1 - between(u, 0.4, 0.9)),
    ],
    high: 0.9,
    spin: [9, 2],
    bounce: 0.42,
    seconds: 3.4,
  },
  {
    id: 'sleepy',
    name: '半夢半醒',
    hint: '左搖右晃慢慢滾，中途停下來打個瞌睡。',
    path: (u) => [
      1 -
        0.55 * between(u, 0, 0.42) -
        0.06 * between(u, 0.42, 0.66) -
        0.39 * between(u, 0.64, 0.96),
      0.75 * Math.sin(u * 9.4) * (1 - between(u, 0.6, 0.96)),
    ],
    push: 0.7,
    seconds: 4.6,
  },
  {
    id: 'peek',
    name: '先探個頭',
    hint: '在邊邊探頭看一下，縮回去，再慢慢出來。',
    path: (u) => [
      1 - 0.42 * between(u, 0, 0.18) + 0.2 * between(u, 0.28, 0.44) - 0.78 * between(u, 0.5, 0.95),
      0.25 * Math.sin(u * 6) * (1 - between(u, 0.6, 0.95)),
    ],
    push: 1.2,
    seconds: 4.4,
  },
  {
    id: 'dash',
    name: '一路衝刺',
    hint: '直直衝到定位，剎車後搖幾下。',
    path: (u) => [1 - 1.05 * between(u, -0.12, 0.42) + 0.05 * between(u, 0.45, 0.7), 0],
    push: 1.6,
    roll: 1.5,
    spin: [12, 0],
    seconds: 2.6,
  },
  {
    id: 'hop',
    name: '蹦蹦跳跳',
    hint: '一跳一跳地進來。',
    path: (u) => [
      1 - between(u, -0.05, 0.86),
      0.18 * Math.sin(u * 12) * (1 - between(u, 0.5, 0.9)),
    ],
    high: 1.2,
    bounce: 0.3,
    hops: [
      [0.13, 1],
      [0.31, 0.95],
      [0.49, 0.8],
      [0.65, 0.55],
    ],
    spin: [5, 1],
    seconds: 3.6,
  },
  {
    id: 'twirl',
    name: '轉著圈來',
    hint: '像陀螺一樣平平地轉進來。',
    path: (u) => [1 - between(u, 0, 0.8), 0.6 * Math.sin(u * 5.2) * (1 - between(u, 0.45, 0.85))],
    push: 0.8,
    roll: 0,
    grip: 0.12,
    spin: [0, 17],
    seconds: 4,
  },
  {
    id: 'orbit',
    name: '繞一大圈',
    hint: '貼著邊繞一圈，越繞越小。',
    path: (u) => {
      const k = between(u, 0, 0.92);
      const r = (1 - k) ** 0.85;
      const a = k * 6.6;
      return [r * Math.cos(a), -3.4 * r * Math.sin(a) * ease(k * 6)];
    },
    push: 1.5,
    roll: 1.2,
    seconds: 4.4,
  },
  {
    id: 'drop',
    name: '從天而降',
    hint: '從上面掉下來，彈幾下站穩。',
    path: () => [0, 0],
    high: 9,
    spin: [4, 3],
    push: 0.5,
    roll: 0,
    bounce: 0.52,
    seconds: 2.8,
  },
  {
    id: 'steps',
    name: '走走停停',
    hint: '滾一下，停一下，再滾一下。',
    path: (u) => {
      const n = 4;
      const v = Math.min(0.999, u / 0.94) * n;
      const i = Math.floor(v);
      return [
        1 - (i + between(v - i, 0.05, 0.6)) / n,
        0.22 * Math.sin(i * 2.4) * (i < n - 1 ? 1 : 0),
      ];
    },
    push: 1.4,
    roll: 1.3,
    seconds: 4.4,
  },
  {
    id: 'stroll',
    name: '悠哉散步',
    hint: '走一個大大的 S 形。',
    path: (u) => [
      1 - between(u, -0.1, 0.86),
      1.7 * Math.sin(u * Math.PI * 2.1) * (1 - between(u, 0.48, 0.86)),
    ],
    seconds: 4.8,
  },
  {
    id: 'slide',
    name: '滑進來',
    hint: '整顆貼著紙滑進來，慢慢轉半圈停住。',
    path: (u) => [1 - (1 - (1 - Math.min(1, u / 0.9)) ** 2.6), 0],
    roll: 0,
    grip: 0.05,
    spin: [0, 3.4],
    seconds: 3,
  },
  {
    id: 'toss',
    name: '拋進來',
    hint: '從畫面外拋進來，落地滾幾圈。',
    path: (u) => [1 - 0.86 * between(u, -0.2, 0.42) - 0.14 * between(u, 0.36, 0.9), 0],
    high: 3.4,
    spin: [11, 4],
    bounce: 0.46,
    push: 1.1,
    seconds: 3.2,
  },
];
export const entryOf = (id: string): EntryDef =>
  ENTRIES.find((e) => e.id === id) ?? (ENTRIES[0] as EntryDef);

/* ---------- 算 ---------- */

export interface Roller {
  solid: Solid;
  size: number;
  /** 停在哪裡 */
  x: number;
  y: number;
  entry: EntryDef;
  /** 從哪個方向來（弧度，0＝右邊） */
  from: number;
  /** 畫面外離終點多遠 */
  away: number;
  /** 晚多久才出發（秒） */
  delay: number;
  seed: number;
}
export interface Rolling {
  /** 每一顆：每格七個數字（位置、四元數） */
  frames: Float32Array[];
  count: number;
}
export const RATE = 120;
const SUB = 5;
const G = 24;

/** 表面最低的點離中心多遠（轉成 q 之後） */
export function sole(solid: Solid, size: number, q: Quat): number {
  const m = matOf(q);
  let low = 0;
  for (const t of solid.tips) low = Math.min(low, m[6] * t[0] + m[7] * t[1] + m[8] * t[2]);
  return -low * size;
}

interface Body extends Roller {
  p: V3;
  q: Quat;
  v: V3;
  w: V3;
  dir: V3;
  side: V3;
  hopped: number;
  live: boolean;
  /** 前一刻的指引，拿來算速度 */
  was: V3;
}
const guide = (b: Body, u: number): V3 => {
  const [along, side] = b.entry.path(Math.min(1, Math.max(0, u)));
  const s = side * b.size;
  return [
    b.x + b.dir[0] * along * b.away + b.side[0] * s,
    b.y + b.dir[1] * along * b.away + b.side[1] * s,
    0,
  ];
};
const spinWith = (m: Mat3, inv: V3, t: V3): V3 => {
  /* R · diag(inv) · Rᵀ · t */
  const l: V3 = [
    (m[0] * t[0] + m[3] * t[1] + m[6] * t[2]) * inv[0],
    (m[1] * t[0] + m[4] * t[1] + m[7] * t[2]) * inv[1],
    (m[2] * t[0] + m[5] * t[1] + m[8] * t[2]) * inv[2],
  ];
  return turnV(m, l);
};

/** 兩顆互相撞開：當成兩個橢球，看連心線方向各伸出多遠 */
const extent = (b: Body, m: Mat3, n: V3): number => {
  const h = b.solid.half;
  return (
    b.size *
    Math.hypot(
      h[0] * (m[0] * n[0] + m[3] * n[1] + m[6] * n[2]),
      h[1] * (m[1] * n[0] + m[4] * n[1] + m[7] * n[2]),
      h[2] * (m[2] * n[0] + m[5] * n[1] + m[8] * n[2]),
    )
  );
};

export function simulate(list: readonly Roller[], seconds: number): Rolling {
  const count = Math.max(2, Math.round(seconds * RATE) + 1);
  const dt = 1 / (RATE * SUB);
  const bodies = list.map((r): Body => {
    const rnd = createRandom(`roll-${r.seed}`);
    const dir: V3 = [Math.cos(r.from), Math.sin(r.from), 0];
    const side: V3 = [-dir[1], dir[0], 0];
    const q =
      r.entry.roll === 0 && !r.entry.high
        ? turnBy([0, 0, 1], rnd.range(0, 6.28))
        : mulQ(
            turnBy([0, 0, 1], r.from + Math.PI / 2 + rnd.range(-0.5, 0.5)),
            turnBy([1, 0, 0], rnd.range(0, 6.28)),
          );
    const [over = 0, flat = 0] = r.entry.spin ?? [0, 0];
    const b: Body = {
      ...r,
      p: [0, 0, 0],
      q,
      v: [0, 0, 0],
      /* 往終點滾：軸是「上 × 前進方向」 */
      w: [side[0] * -over, side[1] * -over, flat * (rnd.next() < 0.5 ? -1 : 1)],
      dir,
      side,
      hopped: 0,
      live: false,
      was: [0, 0, 0],
    };
    const g = guide(b, 0);
    b.was = g;
    b.p = [g[0], g[1], sole(r.solid, r.size, q) + (r.entry.high ?? 0) * r.size];
    return b;
  });
  const frames = bodies.map(() => new Float32Array(count * 7));
  const mats: Mat3[] = bodies.map((b) => matOf(b.q));
  for (let f = 0; f < count; f++) {
    bodies.forEach((b, i) => {
      (frames[i] as Float32Array).set([...b.p, ...b.q], f * 7);
    });
    for (let s = 0; s < SUB; s++) {
      const now = (f * SUB + s) * dt;
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i] as Body;
        if (now < b.delay) continue;
        const span = Math.max(0.6, seconds - b.delay);
        const u = (now - b.delay) / span;
        const e = b.entry;
        const g = guide(b, u);
        const gv: V3 = b.live ? [(g[0] - b.was[0]) / dt, (g[1] - b.was[1]) / dt, 0] : [0, 0, 0];
        if (!b.live) {
          const next = guide(b, u + 0.01);
          b.v = [(next[0] - g[0]) / (0.01 * span), (next[1] - g[1]) / (0.01 * span), 0];
          b.live = true;
        }
        b.was = g;
        const m = mats[i] as Mat3;
        const low = b.p[2] - b.size * 1.05;
        const near = low < 0.12 * b.size ? 1 : 0.35;
        const push = (e.push ?? 1) * near;
        /* 推：離指引越遠推得越用力，有上限 */
        let ax = push * (46 * (g[0] - b.p[0]) + 11 * (gv[0] - b.v[0]));
        let ay = push * (46 * (g[1] - b.p[1]) + 11 * (gv[1] - b.v[1]));
        const most = 90;
        const len = Math.hypot(ax, ay);
        if (len > most) {
          ax *= most / len;
          ay *= most / len;
        }
        b.v = [b.v[0] + ax * dt, b.v[1] + ay * dt, b.v[2] - G * dt];
        const inv = b.solid.inertia.map((k) => 1 / (k * b.size * b.size)) as V3;
        /* 帶著滾：照前進的速度該有的轉速；快到了就放手，讓它自己躺平 */
        const fade = 1 - between(u, 0.72, 0.93);
        const want = (e.roll ?? 1) * near * fade;
        if (want > 0) {
          const r = b.size * 0.72;
          const wx = -b.v[1] / r;
          const wy = b.v[0] / r;
          const k = 26 * want * dt;
          b.w = [b.w[0] + (wx - b.w[0]) * k, b.w[1] + (wy - b.w[1]) * k, b.w[2]];
        }
        const slow = Math.exp(-(0.5 + 5 * between(u, 0.75, 1)) * dt);
        b.w = [
          b.w[0] * slow,
          b.w[1] * slow,
          b.w[2] * Math.exp(-(e.id === 'twirl' ? 0.35 : 0.9) * dt - 3 * between(u, 0.8, 1) * dt),
        ];
        const hop = e.hops?.[b.hopped];
        if (hop && u >= hop[0] && low < 0.1 * b.size) {
          b.v[2] = hop[1] * Math.sqrt(2 * G * 1.05 * b.size);
          b.hopped++;
        }
        /* 碰到紙的尖角 */
        const hits: { r: V3; deep: number; back: number; jn: number; jt: [number, number] }[] = [];
        for (const t of b.solid.tips) {
          const rz = (m[6] * t[0] + m[7] * t[1] + m[8] * t[2]) * b.size;
          const z = rz + b.p[2];
          if (z > 0.003) continue;
          const r: V3 = [
            (m[0] * t[0] + m[1] * t[1] + m[2] * t[2]) * b.size,
            (m[3] * t[0] + m[4] * t[1] + m[5] * t[2]) * b.size,
            rz,
          ];
          const c = add(b.v, cross(b.w, r));
          hits.push({
            r,
            deep: z,
            back: c[2] < -1.6 ? -c[2] * (e.bounce ?? 0.22) * (1 - between(u, 0.75, 1)) : 0,
            jn: 0,
            jt: [0, 0],
          });
        }
        if (hits.length > 10) {
          hits.sort((a, z) => a.deep - z.deep);
          hits.length = 10;
        }
        const grip = e.grip === undefined ? 0.7 : e.grip + 0.6 * between(u, 0.7, 1);
        for (let n = 0; n < 6; n++) {
          for (const h of hits) {
            const bias = Math.max(
              h.back,
              h.deep < -0.002
                ? Math.min(1.5, (-h.deep - 0.002) * 60)
                : h.deep > 0
                  ? -h.deep / dt
                  : 0,
            );
            for (const [k, axis] of [
              [2, [0, 0, 1]],
              [0, [1, 0, 0]],
              [1, [0, 1, 0]],
            ] as [0 | 1 | 2, V3][]) {
              const arm = cross(h.r, axis);
              const turn = spinWith(m, inv, arm);
              const heavy = 1 + turn[0] * arm[0] + turn[1] * arm[1] + turn[2] * arm[2];
              const c = add(b.v, cross(b.w, h.r));
              let j = ((k === 2 ? bias : 0) - c[k]) / heavy;
              if (k === 2) {
                const total = Math.max(0, h.jn + j);
                j = total - h.jn;
                h.jn = total;
              } else {
                const cap = grip * h.jn;
                const total = Math.max(-cap, Math.min(cap, h.jt[k] + j));
                j = total - h.jt[k];
                h.jt[k] = total;
              }
              b.v[k] += j;
              b.w = add(b.w, turn, j);
            }
          }
        }
      }
      /* 互相讓開 */
      for (let i = 0; i < bodies.length; i++)
        for (let k = i + 1; k < bodies.length; k++) {
          const [a, b] = [bodies[i], bodies[k]] as [Body, Body];
          if (!a.live || !b.live) continue;
          const d = add(b.p, a.p, -1);
          const far = Math.hypot(...d) || 1e-6;
          if (far > (a.size + b.size) * 1.4) continue;
          const n: V3 = [d[0] / far, d[1] / far, d[2] / far];
          const gap = far - extent(a, mats[i] as Mat3, n) - extent(b, mats[k] as Mat3, n);
          if (gap > 0) continue;
          const [ma, mb] = [a.size ** 3, b.size ** 3];
          const rel =
            (b.v[0] - a.v[0]) * n[0] + (b.v[1] - a.v[1]) * n[1] + (b.v[2] - a.v[2]) * n[2];
          const j = Math.max(0, (Math.min(2, -gap * 12) - rel * 1.2) / (1 / ma + 1 / mb));
          a.v = add(a.v, n, -j / ma);
          b.v = add(b.v, n, j / mb);
        }
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i] as Body;
        if (!b.live) continue;
        b.p = add(b.p, b.v, dt);
        const spin = mulQ([b.w[0], b.w[1], b.w[2], 0], b.q);
        const h = dt / 2;
        b.q = normQ([
          b.q[0] + spin[0] * h,
          b.q[1] + spin[1] * h,
          b.q[2] + spin[2] * h,
          b.q[3] + spin[3] * h,
        ]);
        mats[i] = matOf(b.q);
      }
    }
  }
  return { frames, count };
}
/** 滾到第 t 秒時的樣子 */
export function poseIn(frames: Float32Array, count: number, t: number): Pose {
  const x = Math.min(count - 1.001, Math.max(0, t * RATE));
  const i = Math.floor(x);
  const k = x - i;
  const at = (n: number) => frames[n] as number;
  const [a, b] = [i * 7, (i + 1) * 7];
  const mid = (n: number) => at(a + n) + (at(b + n) - at(a + n)) * k;
  return {
    p: [mid(0), mid(1), mid(2)],
    q: slerp(
      [at(a + 3), at(a + 4), at(a + 5), at(a + 6)],
      [at(b + 3), at(b + 4), at(b + 5), at(b + 6)],
      k,
    ),
  };
}
