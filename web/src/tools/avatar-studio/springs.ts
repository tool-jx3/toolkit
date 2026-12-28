/** 會搖的東西：頭髮、裙子、尾巴。每一串是幾個接起來的節點，模型的點照離髮根多遠跟著其中兩個。座標＝做衣服的姿勢，公分。 */

import type { Lock, V3 } from './hair';
import { along, len, pathLength, resample, sub } from './hair';
import type { HairBuild } from './look';
import { B, type Weights } from './rig';

export interface Chain {
  name: string;
  /** 接在哪根骨頭上 */
  bone: number;
  /** 從根到尾 */
  joints: V3[];
  stiffness: number;
  drag: number;
  gravity: number;
  /** 碰撞的半徑（公分） */
  radius: number;
  against: 'head' | 'legs';
}
/** 骨頭的編號從 CHAIN 開始是「第幾串 × 16 ＋ 第幾節」 */
export const CHAIN = 1000;
export const chainJoint = (chain: number, joint: number): number => CHAIN + chain * 16 + joint;
export const MAX_CHAINS = 40;
/** 頭髮最多幾串：留位子給裙子、尾巴 */
const MAX_HAIR = 30;

/** 沿著一串走到 s（0～1）：跟著哪兩節 */
export function onChain(chain: number, count: number, s: number): Weights {
  /* 最後一節只用來算方向，不帶模型 */
  const last = count - 2;
  const v = Math.min(last, Math.max(0, s * (count - 1) - 0.35));
  const i = Math.floor(v);
  const f = v - i;
  return f < 1e-3 || i >= last
    ? [[chainJoint(chain, i), 1]]
    : [
        [chainJoint(chain, i), 1 - f],
        [chainJoint(chain, i + 1), f],
      ];
}

export interface HairSpring {
  chains: Chain[];
  /** 哪一縷用哪一串：from＝離開頭的地方（沿著這一縷 0～1）、reach＝這一縷的尾端在那一串的多遠 */
  of: Map<string, { chain: number; from: number; reach: number }>;
}
/** 垂下來的頭髮分成十二個方向，每個方向一串 */
export function hairSprings(h: HairBuild, first: number): HairSpring {
  const { seat, head, locks } = h;
  const world = (p: V3): V3 => [
    p[0] * seat.k + seat.at[0],
    p[1] * seat.k + seat.at[1],
    p[2] * seat.k + seat.at[2],
  ];
  interface Loose {
    id: string;
    from: number;
    path: V3[];
    length: number;
  }
  const groups = new Map<string, Loose[]>();
  const c = head.center;
  /** 編起來的：整條當成一串 */
  const ropes = new Map<string, { path: V3[]; list: Lock[] }>();
  for (const l of locks) {
    if (l.rope) {
      const r = ropes.get(l.rope.name) ?? { path: l.rope.path, list: [] };
      ropes.set(l.rope.name, r);
      r.list.push(l);
      continue;
    }
    const pts = resample(l.path, 17);
    /* 離開頭（或低於下巴）之後的那一段才會搖 */
    let k = pts.findIndex(
      (p, i) =>
        i > 1 &&
        (p[1] < c[1] - 3 ||
          len(sub(p, [c[0], c[1], c[2]])) > head.reach(p[0] - c[0], p[1] - c[1], p[2] - c[2]) + 5),
    );
    if (k < 0) continue;
    k = Math.min(k, 15);
    const free = pts.slice(k).map(world);
    const length = pathLength(free);
    if (length < 6) continue;
    const tip = pts.at(-1) as V3;
    const mid = pts[Math.round((k + 16) / 2)] as V3;
    const a = Math.atan2(mid[0] + tip[0] - 2 * c[0], mid[2] + tip[2] - 2 * c[2]);
    const key = `${l.id.startsWith('beard') ? 'beard' : ''}${Math.round((a / (Math.PI * 2)) * 12 + 12) % 12}${length > 22 ? 'L' : 'S'}`;
    const list = groups.get(key) ?? [];
    groups.set(key, list);
    list.push({ id: l.id, from: k / 16, path: free, length });
  }
  const chains: Chain[] = [];
  const of: HairSpring['of'] = new Map();
  for (const [, list] of [...groups].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    const longest = Math.max(...list.map((l) => l.length));
    const long = list.filter((l) => l.length > longest * 0.6);
    /* 碰撞只看每一節的端點：節太長會從中間穿過身體 */
    const count = Math.min(10, Math.max(3, Math.round(longest / 6) + 1));
    const joints = Array.from({ length: count }, (_, i): V3 => {
      const at = long.map((l) => along(l.path, i / (count - 1)));
      return [0, 1, 2].map((k) => at.reduce((s, p) => s + (p[k] as number), 0) / at.length) as V3;
    });
    const chain = first + chains.length;
    chains.push({
      name: `Hair${String(chains.length + 1).padStart(2, '0')}`,
      bone: B.head,
      joints,
      stiffness: longest > 22 ? 0.9 : 1.6,
      drag: 0.4,
      gravity: longest > 22 ? 0.12 : 0,
      radius: 1.2,
      against: 'head',
    });
    for (const l of list)
      of.set(l.id, { chain, from: l.from, reach: Math.min(1, l.length / longest) });
  }
  for (const { path, list } of ropes.values()) {
    const whole = path.map(world);
    const length = pathLength(whole);
    if (length < 6 || chains.length >= MAX_HAIR) continue;
    const count = Math.min(10, Math.max(3, Math.round(length / 6) + 1));
    const chain = first + chains.length;
    chains.push({
      name: `Hair${String(chains.length + 1).padStart(2, '0')}`,
      bone: B.head,
      joints: resample(whole, count),
      stiffness: 1.1,
      drag: 0.4,
      gravity: length > 22 ? 0.12 : 0,
      radius: 1.6,
      against: 'head',
    });
    for (const l of list)
      if (l.rope) {
        /* 這一節的 t＝0～1 對到整條的 a～b */
        const { a, b } = l.rope;
        const from = a <= 0 ? 0 : -a / Math.max(1e-3, b - a);
        of.set(l.id, { chain, from, reach: b });
      }
  }
  return { chains, of };
}

/**
 * 載入的頭髮：看不出一縷一縷，從耳朵的高度往下分成十二個方向，每個方向一串。
 * center＝頭的中心；太短的方向不搖。
 */
export function looseSprings(
  points: Float32Array,
  center: V3,
  first: number,
): { chains: Chain[]; bind: (x: number, y: number, z: number, was: Weights) => Weights } | null {
  const N = 12;
  const top = center[1] - 1;
  const turn = (x: number, z: number) =>
    ((Math.atan2(x - center[0], z - center[2]) / (Math.PI * 2)) * N + N) % N;
  const low = new Array<number>(N).fill(top);
  for (let i = 0; i < points.length; i += 3) {
    const v = Math.round(turn(points[i] as number, points[i + 2] as number)) % N;
    low[v] = Math.min(low[v] as number, points[i + 1] as number);
  }
  const chains: Chain[] = [];
  /** 每個方向：第幾串、多長、幾節；短的沒有 */
  const of = low.map((y, v) => {
    const drop = top - y;
    if (drop < 9) return null;
    const count = Math.min(10, Math.max(3, Math.round(drop / 6) + 1));
    const rows = Array.from({ length: count }, () => [0, 0, 0]);
    for (let i = 0; i < points.length; i += 3) {
      const [px, py, pz] = [points[i], points[i + 1], points[i + 2]] as V3;
      if (py > top + 2 || Math.round(turn(px, pz)) % N !== v) continue;
      const row = rows[
        Math.min(count - 1, Math.max(0, Math.round(((top - py) / drop) * (count - 1))))
      ] as number[];
      row[0] = (row[0] as number) + px;
      row[1] = (row[1] as number) + pz;
      row[2] = (row[2] as number) + 1;
    }
    const a = (v / N) * Math.PI * 2;
    let at = [center[0] + Math.sin(a) * 9, center[2] + Math.cos(a) * 9];
    const joints = rows.map(([x, z, n], j): V3 => {
      if (n) at = [(x as number) / n, (z as number) / n];
      return [at[0] as number, top - (drop * j) / (count - 1), at[1] as number];
    });
    chains.push({
      name: `Hair${String(chains.length + 1).padStart(2, '0')}`,
      bone: B.head,
      joints,
      stiffness: drop > 22 ? 0.9 : 1.6,
      drag: 0.4,
      gravity: drop > 22 ? 0.12 : 0,
      radius: 1.2,
      against: 'head',
    });
    return { chain: first + chains.length - 1, drop, count };
  });
  if (!chains.length) return null;
  return {
    chains,
    bind(x, y, z, was) {
      if (y >= top) return was;
      const v = turn(x, z);
      const f = v - Math.floor(v);
      const out: Weights = [];
      let kept = 0;
      for (const [i, w] of [
        [Math.floor(v) % N, 1 - f],
        [(Math.floor(v) + 1) % N, f],
      ] as const) {
        const c = of[i];
        if (!c || w <= 0) {
          kept += w;
          continue;
        }
        const s = (top - y) / c.drop;
        const k = Math.min(1, s / 0.15);
        kept += w * (1 - k);
        for (const [b, u] of onChain(c.chain, c.count, Math.min(1, s))) out.push([b, u * w * k]);
      }
      if (kept > 1e-3) for (const [b, u] of was) out.push([b, u * kept]);
      return out;
    },
  };
}

/** 裙子：一圈八串。回傳的函式給每一點的權重；swing＝往下多少開始搖 */
export function skirtSprings(
  points: Float32Array,
  top: number,
  first: number,
): { chains: Chain[]; bind: (x: number, y: number, z: number, was: Weights) => Weights } | null {
  const N = 8;
  let low = Number.POSITIVE_INFINITY;
  let [sx, sz, sn] = [0, 0, 0];
  for (let i = 0; i < points.length; i += 3) {
    low = Math.min(low, points[i + 1] as number);
    sx += points[i] as number;
    sz += points[i + 2] as number;
    sn++;
  }
  const drop = top - low;
  if (!sn || drop < 14) return null;
  const [cx, cz] = [sx / sn, sz / sn];
  const count = Math.min(8, Math.max(3, Math.round(drop / 9) + 1));
  /* 第 i 串在 (i＋半格) 的方向：正前方落在左右兩串中間 */
  const turn = (x: number, z: number) =>
    ((Math.atan2(x - cx, z - cz) / (Math.PI * 2)) * N + N - 0.5) % N;
  /* 每個方向、每個高度的裙子有多寬 */
  const wide = Array.from({ length: N }, () => new Array<number>(count).fill(0));
  for (let i = 0; i < points.length; i += 3) {
    const [x, y, z] = [points[i], points[i + 1], points[i + 2]] as [number, number, number];
    const row = wide[Math.round(turn(x, z)) % N] as number[];
    const j = Math.round(((top - y) / drop) * (count - 1));
    if (j >= 0 && j < count) row[j] = Math.max(row[j] as number, Math.hypot(x - cx, z - cz));
  }
  const chains = wide.map((row, i): Chain => {
    const a = ((i + 0.5) / N) * Math.PI * 2;
    let r = Math.max(4, row.find((v) => v > 0) ?? 10);
    return {
      name: `Skirt${i + 1}`,
      /* 前面的跟著大腿，抬腿時才不會穿過裙子；後面的跟著骨盆 */
      bone: Math.cos(a) > 0.2 ? (Math.sin(a) > 0 ? B.thighL : B.thighR) : B.hips,
      joints: row.map((v, j): V3 => {
        r = v || r;
        return [cx + Math.sin(a) * r, top - (drop * j) / (count - 1), cz + Math.cos(a) * r];
      }),
      stiffness: 1.4,
      drag: 0.5,
      gravity: 0.05,
      radius: 1.5,
      against: 'legs',
    };
  });
  return {
    chains,
    bind(x, y, z, was) {
      const s = (top - y) / drop;
      if (s <= 0) return was;
      const v = turn(x, z);
      const i = Math.floor(v) % N;
      const f = v - Math.floor(v);
      const k = Math.min(1, s / 0.12);
      const out: Weights = [
        ...onChain(first + i, count, s).map(([b, w]) => [b, w * (1 - f) * k] as [number, number]),
        ...onChain(first + ((i + 1) % N), count, s).map(
          ([b, w]) => [b, w * f * k] as [number, number],
        ),
      ];
      /* 腰附近還是跟著身體 */
      if (k < 1) out.push([B.hips, 1 - k]);
      return out;
    },
  };
}

/** 一條（尾巴）：sway 是 0（根部）到最大（尾端） */
export function tailSpring(
  points: Float32Array,
  sway: Float32Array,
  name: string,
  first: number,
): { chains: Chain[]; at: (i: number) => Weights } | null {
  const most = sway.reduce((a, b) => Math.max(a, b), 0);
  if (most <= 0) return null;
  const s = Array.from(sway, (v) => Math.sqrt(v / most));
  const count = 6;
  const sum = Array.from({ length: count }, () => [0, 0, 0, 0]);
  s.forEach((v, i) => {
    const j = Math.round(v * (count - 1));
    const row = sum[j] as number[];
    for (let k = 0; k < 3; k++) row[k] = (row[k] as number) + (points[i * 3 + k] as number);
    row[3] = (row[3] as number) + 1;
  });
  if (sum.some((r) => !r[3])) return null;
  const joints = sum.map(
    (r): V3 => [
      (r[0] as number) / (r[3] as number),
      (r[1] as number) / (r[3] as number),
      (r[2] as number) / (r[3] as number),
    ],
  );
  return {
    chains: [
      {
        name,
        bone: B.hips,
        joints,
        stiffness: 0.8,
        drag: 0.4,
        gravity: 0,
        radius: 2,
        against: 'legs',
      },
    ],
    at: (i) => onChain(first, count, s[i] as number),
  };
}
