/**
 * 一整塊的身體跟著關節彎（規格 3.12）：每個點記住受哪幾個關節影響，換姿勢時用雙四元數混合，
 * 彎的地方才不會塌掉。手臂、大腿的扭轉沿著整段慢慢轉過去。純計算。
 */
import { Quaternion, Vector3 } from 'three';
import type { Field } from '@/core/sdf';
import {
  type Bone,
  type Fingers,
  fingerBones,
  JOINTS,
  type Joint,
  type Metrics,
  type Placement,
  parentOf,
  SIDES,
  type Side,
} from './skeleton';

/** 只擺、不扭的一節：上臂、前臂、大腿的開頭跟著它 */
const TWISTED = ['armL', 'armR', 'foreL', 'foreR', 'thighL', 'thighR'] as const;
type Twisted = (typeof TWISTED)[number];
const BONES = JOINTS.length + TWISTED.length;
/** 手指接在後面：左手 15 節、右手 15 節 */
const KNUCKLES = 15;
const TOTAL = BONES + KNUCKLES * 2;
const knuckleOf = (s: Side, finger: number, segment: number) =>
  BONES + (s === 'L' ? 0 : KNUCKLES) + finger * 3 + segment;
const boneOf = (j: Joint) => JOINTS.indexOf(j);
const calmOf = (j: Twisted) => JOINTS.length + TWISTED.indexOf(j);

export interface Skin {
  position: Float32Array;
  normal: Float32Array;
  index: Uint32Array;
  /** 每個點四個：第幾節、多少 */
  bones: Uint8Array;
  weights: Float32Array;
  /** 肩膀、胯下：彎完再抹平一次，皺成一團的地方才會散開 */
  ease: Ease | null;
}
/** 要抹平的點、它的鄰居、原本凸出來多少 */
interface Ease {
  at: Uint32Array;
  /** 第 i 個點的鄰居在 `next` 的 `from[i]`～`from[i + 1]` */
  from: Uint32Array;
  next: Uint32Array;
  bump: Float32Array;
  /** 用到這些點的三角形：抹平後重算方向 */
  faces: Uint32Array;
}
const step = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** 離身體、離手臂多遠：腋下要分得開，手舉起來才不會把側腹一起拉上去 */
export interface Fields {
  core: Field;
  arm: Record<Side, Field>;
}
/** 每個點受哪些關節影響 */
function influence(v: Vector3, m: Metrics, at: Placement, far: Fields, w: Float64Array): void {
  w.fill(0);
  const give = (i: number, k: number) => {
    w[i] = w[i]! + k;
  };
  const hips = at.hips.p;
  const y = v.y - hips.y;
  const d = new Vector3();
  let rest = 1;
  for (const s of SIDES) {
    /* 手：沿著手臂的距離、離手臂多遠 */
    const j = `arm${s}` as const;
    const down = new Vector3(0, -1, 0).applyQuaternion(at[j].q);
    d.copy(v).sub(at[j].p);
    const along = d.dot(down);
    let a = step(-6.5, 6.5, along);
    /* 上臂比遠近，再過去只要在手臂那一側（腳也在手臂的下面） */
    const out = Math.abs(v.x) - Math.abs(at[j].p.x) - along * Math.abs(down.x) * 0.5;
    if (along > m.upper) a = out > 0 && v.x * at[j].p.x > 0 ? a : 0;
    else if (a > 0) a *= step(-1.6, 1.6, far.core(v.x, v.y, v.z) - far.arm[s](v.x, v.y, v.z));
    if (a <= 0) continue;
    rest -= a;
    const elbow = step(-4.5, 4.5, along - m.upper);
    const wrist = step(-2.6, 2.6, along - m.upper - m.fore);
    const up = a * (1 - elbow);
    const t = step(0.05, 0.9, along / m.upper);
    give(calmOf(j), up * (1 - t));
    give(boneOf(j), up * t);
    const fore = a * elbow * (1 - wrist);
    const u = step(0, 0.95, (along - m.upper) / m.fore);
    give(calmOf(`fore${s}`), fore * (1 - u));
    give(boneOf(`fore${s}`), fore * u);
    give(boneOf(`hand${s}`), a * wrist);
  }
  if (rest <= 0.0005) return;
  /* 腳 */
  const side = step(-2.6, 2.6, v.x);
  let core = 0;
  for (const s of SIDES) {
    const part = rest * (s === 'L' ? side : 1 - side);
    if (part <= 0) continue;
    const j = `thigh${s}` as const;
    const down = new Vector3(0, -1, 0).applyQuaternion(at[j].q);
    d.copy(v).sub(at[j].p);
    const along = d.dot(down);
    const l = part * step(-6, 9, along);
    core += part - l;
    if (l <= 0) continue;
    const knee = step(-6, 6, along - m.thigh);
    const ankle = step(-4, 3, along - m.thigh - m.shin);
    const t = step(0.05, 0.9, along / m.thigh);
    give(calmOf(j), l * (1 - knee) * (1 - t));
    give(boneOf(j), l * (1 - knee) * t);
    give(boneOf(`shin${s}`), l * knee * (1 - ankle));
    const front = v
      .clone()
      .sub(at[`toe${s}`].p)
      .dot(new Vector3(0, 0, 1));
    const toe = step(-1.6, 1.6, front);
    give(boneOf(`foot${s}`), l * knee * ankle * (1 - toe));
    give(boneOf(`toe${s}`), l * knee * ankle * toe);
  }
  if (core <= 0) return;
  /* 軀幹：由下往上 */
  const waist = step(1, 14, y);
  const chest = step(13, 27, y);
  const neck = step(44, 54, y - Math.max(0, v.z) * 0.25);
  const head = step(-4.5, 1.5, v.y - at.head.p.y + (v.z - at.head.p.z) * 0.42);
  give(boneOf('hips'), core * (1 - waist));
  give(boneOf('waist'), core * waist * (1 - chest));
  const c = core * waist * chest * (1 - neck);
  for (const s of SIDES) {
    const x = v.x * (s === 'L' ? 1 : -1);
    const k = 0.75 * step(4, 15, x) * step(36, 45, y);
    give(boneOf(`clav${s}`), c * k);
    if (x > 0 || (x === 0 && s === 'L')) give(boneOf('chest'), c * (1 - k));
  }
  const n = core * waist * chest * neck;
  give(boneOf('neck'), n * (1 - head));
  give(boneOf('head'), n * head);
}

/** 手上的點跟著哪幾節手指（分給手掌的那一份） */
function grasp(
  v: Vector3,
  side: Side,
  hand: { p: Vector3; q: Quaternion },
  size: number,
  fingers: readonly (readonly Bone[])[],
  w: Float64Array,
): void {
  const palm = w[boneOf(`hand${side}`)]!;
  if (palm <= 0) return;
  const p = v.clone().sub(hand.p).applyQuaternion(hand.q.clone().invert()).divideScalar(size);
  /* 離哪一根手指近 */
  const list = fingers.map((bones) => {
    let best = Number.POSITIVE_INFINITY;
    let along = 0;
    let from = 0;
    bones.forEach(({ a, b, r }, i) => {
      const d = b.clone().sub(a);
      const len = d.length();
      const t = p.clone().sub(a).dot(d.divideScalar(len));
      const near = Math.max(i ? 0 : -3, Math.min(len, t));
      const gap = p.distanceTo(a.clone().addScaledVector(d, near)) - r;
      if (gap < best) {
        best = gap;
        along = from + (i < bones.length - 1 ? Math.min(len, t) : t);
      }
      from += len;
    });
    return { gap: best, along };
  });
  const least = Math.min(...list.map((f) => f.gap));
  const share = list.map((f) => Math.exp(-(f.gap - least) / 0.22));
  const sum = share.reduce((a, b) => a + b, 0);
  let used = 0;
  list.forEach(({ along }, g) => {
    const k = (share[g]! / sum) * palm;
    if (k < 0.02 * palm) return;
    const [a, b] = fingers[g]!.map(({ a, b }) => a.distanceTo(b)) as [number, number, number];
    const root = step(-1.3, 1.2, along);
    const mid = step(-0.7, 0.7, along - a);
    const tip = step(-0.6, 0.6, along - a - b);
    w[knuckleOf(side, g, 0)] = k * root * (1 - mid);
    w[knuckleOf(side, g, 1)] = k * root * mid * (1 - tip);
    w[knuckleOf(side, g, 2)] = k * root * mid * tip;
    used += k * root;
  });
  w[boneOf(`hand${side}`)] = palm - used;
}

export function bindSkin(
  mesh: { position: Float32Array; normal: Float32Array; index: Uint32Array },
  m: Metrics,
  at: Placement,
  far: Fields,
  hand?: { side: Side; size: number; fingers: Fingers },
): Skin {
  const n = mesh.position.length / 3;
  const bones = new Uint8Array(n * 4);
  const weights = new Float32Array(n * 4);
  const w = new Float64Array(TOTAL);
  const bent = hand && Object.values(fingerBones(hand.fingers, hand.side));
  const v = new Vector3();
  for (let i = 0; i < n; i++) {
    influence(v.fromArray(mesh.position, i * 3), m, at, far, w);
    if (hand && bent) grasp(v, hand.side, at[`hand${hand.side}`], hand.size, bent, w);
    let sum = 0;
    for (let k = 0; k < 4; k++) {
      let best = 0;
      for (let b = 1; b < TOTAL; b++) if (w[b]! > w[best]!) best = b;
      bones[i * 4 + k] = best;
      weights[i * 4 + k] = w[best]!;
      sum += w[best]!;
      w[best] = -1;
    }
    for (let k = 0; k < 4; k++) weights[i * 4 + k]! /= sum;
  }
  const { position, normal, index } = mesh;
  return { position, normal, index, bones, weights, ease: easeOf(position, index, bones, weights) };
}

const ROUNDS = 24;
/** 轉的方向也抹平幾次，起伏加回去時才不會一格一格的 */
const CALM = 6;
/** 最後再輕輕抹幾次：拉得很開的地方才不會看得到三角形 */
const POLISH = 4;
const ROOTS = new Set(
  SIDES.flatMap((s) => [`arm${s}`, `thigh${s}`] as const).flatMap((j) => [boneOf(j), calmOf(j)]),
);
const TRUNK = new Set((['hips', 'waist', 'chest', 'clavL', 'clavR'] as const).map(boneOf));
/** 找出肩膀與胯下：同時受手腳與身體影響的點，再往外幾圈 */
function easeOf(
  position: Float32Array,
  index: Uint32Array,
  bones: Uint8Array,
  weights: Float32Array,
): Ease | null {
  const n = position.length / 3;
  const on = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    let [limb, core] = [0, 0];
    for (let k = 0; k < 4; k++) {
      const b = bones[i * 4 + k]!;
      if (ROOTS.has(b)) limb += weights[i * 4 + k]!;
      else if (TRUNK.has(b)) core += weights[i * 4 + k]!;
    }
    if (limb > 0.02 && core > 0.02) on[i] = 1;
  }
  for (let ring = 0; ring < 6; ring++) {
    const old = on.slice();
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = [index[i]!, index[i + 1]!, index[i + 2]!];
      if (old[a] || old[b] || old[c]) on[a] = on[b] = on[c] = 1;
    }
  }
  /* 切掉一半的那些點沒有鄰居 */
  const used = new Uint8Array(n);
  for (const i of index) used[i] = 1;
  const at: number[] = [];
  const order = new Int32Array(n).fill(-1);
  for (let i = 0; i < n; i++)
    if (on[i] && used[i]) {
      order[i] = at.length;
      at.push(i);
    }
  if (!at.length) return null;
  const near: number[][] = at.map(() => []);
  const faces: number[] = [];
  for (let i = 0; i < index.length; i += 3) {
    const f = [index[i]!, index[i + 1]!, index[i + 2]!] as const;
    if (!f.some((v) => on[v])) continue;
    faces.push(...f);
    for (let k = 0; k < 3; k++) {
      const o = order[f[k]!]!;
      if (o < 0) continue;
      for (const v of [f[(k + 1) % 3]!, f[(k + 2) % 3]!])
        if (!near[o]!.includes(v)) near[o]!.push(v);
    }
  }
  const from = new Uint32Array(at.length + 1);
  near.forEach((v, i) => {
    from[i + 1] = from[i]! + v.length;
  });
  const ease: Ease = {
    at: Uint32Array.from(at),
    from,
    next: Uint32Array.from(near.flat()),
    bump: new Float32Array(at.length * 3),
    faces: Uint32Array.from(faces),
  };
  const calm = position.slice();
  relax(ease, calm);
  at.forEach((v, i) => {
    for (let r = 0; r < 3; r++) ease.bump[i * 3 + r] = position[v * 3 + r]! - calm[v * 3 + r]!;
  });
  return ease;
}
/** 每個點往鄰居的中間靠，重複很多次 */
function relax({ at, from, next }: Ease, p: Float32Array, rounds = ROUNDS): void {
  const out = new Float32Array(at.length * 3);
  for (let round = 0; round < rounds; round++) {
    for (let i = 0; i < at.length; i++) {
      let [x, y, z] = [0, 0, 0];
      const end = from[i + 1]!;
      for (let k = from[i]!; k < end; k++) {
        const o = next[k]! * 3;
        x += p[o]!;
        y += p[o + 1]!;
        z += p[o + 2]!;
      }
      const w = 1 / (end - from[i]!);
      out[i * 3] = x * w;
      out[i * 3 + 1] = y * w;
      out[i * 3 + 2] = z * w;
    }
    for (let i = 0; i < at.length; i++) {
      const o = at[i]! * 3;
      p[o] = out[i * 3]!;
      p[o + 1] = out[i * 3 + 1]!;
      p[o + 2] = out[i * 3 + 2]!;
    }
  }
}
/** 每個點轉的方向和鄰居平均 */
function calmTurns({ at, from, next }: Ease, q: Float32Array): void {
  const out = new Float32Array(at.length * 4);
  for (let round = 0; round < CALM; round++) {
    for (let i = 0; i < at.length; i++) {
      const o = at[i]! * 4;
      let [x, y, z, w] = [q[o]!, q[o + 1]!, q[o + 2]!, q[o + 3]!];
      const end = from[i + 1]!;
      for (let k = from[i]!; k < end; k++) {
        const j = next[k]! * 4;
        const dot =
          q[o]! * q[j]! + q[o + 1]! * q[j + 1]! + q[o + 2]! * q[j + 2]! + q[o + 3]! * q[j + 3]!;
        const s = dot < 0 ? -1 : 1;
        x += s * q[j]!;
        y += s * q[j + 1]!;
        z += s * q[j + 2]!;
        w += s * q[j + 3]!;
      }
      const l = 1 / Math.sqrt(x * x + y * y + z * z + w * w);
      out[i * 4] = x * l;
      out[i * 4 + 1] = y * l;
      out[i * 4 + 2] = z * l;
      out[i * 4 + 3] = w * l;
    }
    for (let i = 0; i < at.length; i++) q.set(out.subarray(i * 4, i * 4 + 4), at[i]! * 4);
  }
}
/** 抹平、把原本的起伏轉到現在的方向加回去，再重算這一帶的方向 */
function settle(ease: Ease, turns: Float32Array, p: Float32Array, normal: Float32Array): void {
  relax(ease, p);
  calmTurns(ease, turns);
  const { at, bump, faces } = ease;
  for (let i = 0; i < at.length; i++) {
    const o = at[i]! * 3;
    const t = at[i]! * 4;
    const [a, b, c, d] = [turns[t]!, turns[t + 1]!, turns[t + 2]!, turns[t + 3]!];
    const [x, y, z] = [bump[i * 3]!, bump[i * 3 + 1]!, bump[i * 3 + 2]!];
    const tx = 2 * (b * z - c * y);
    const ty = 2 * (c * x - a * z);
    const tz = 2 * (a * y - b * x);
    p[o] = p[o]! + x + d * tx + b * tz - c * ty;
    p[o + 1] = p[o + 1]! + y + d * ty + c * tx - a * tz;
    p[o + 2] = p[o + 2]! + z + d * tz + a * ty - b * tx;
  }
  relax(ease, p, POLISH);
  const sum = new Map<number, [number, number, number]>();
  for (let i = 0; i < at.length; i++) sum.set(at[i]!, [0, 0, 0]);
  for (let i = 0; i < faces.length; i += 3) {
    const [a, b, c] = [faces[i]! * 3, faces[i + 1]! * 3, faces[i + 2]! * 3];
    const [ux, uy, uz] = [p[b]! - p[a]!, p[b + 1]! - p[a + 1]!, p[b + 2]! - p[a + 2]!];
    const [vx, vy, vz] = [p[c]! - p[a]!, p[c + 1]! - p[a + 1]!, p[c + 2]! - p[a + 2]!];
    const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    for (let k = 0; k < 3; k++) {
      const s = sum.get(faces[i + k]!);
      if (!s) continue;
      s[0] += nx;
      s[1] += ny;
      s[2] += nz;
    }
  }
  for (const [i, [x, y, z]] of sum) {
    const l = Math.hypot(x, y, z);
    if (l > 0) normal.set([x / l, y / l, z / l], i * 3);
  }
}

/** 左右相反的一份（左手 → 右手） */
export function flipSkin(s: Skin): Skin {
  const swap = Uint8Array.from({ length: TOTAL }, (_, i) => {
    if (i >= BONES) return i < BONES + KNUCKLES ? i + KNUCKLES : i - KNUCKLES;
    if (i >= JOINTS.length) return JOINTS.length + ((i - JOINTS.length) ^ 1);
    const j = JOINTS[i]!;
    const other = j.endsWith('L') ? `${j.slice(0, -1)}R` : `${j.slice(0, -1)}L`;
    return j.endsWith('L') || j.endsWith('R') ? boneOf(other as Joint) : i;
  });
  const turn = (v: Float32Array) => v.map((x, i) => (i % 3 ? x : -x));
  const index = s.index.slice();
  for (let i = 0; i < index.length; i += 3) {
    index[i] = s.index[i + 1]!;
    index[i + 1] = s.index[i]!;
  }
  return {
    position: turn(s.position),
    normal: turn(s.normal),
    index,
    bones: s.bones.map((b) => swap[b]!),
    weights: s.weights,
    ease: null,
  };
}

/** 手的大小與手指：做身體時的、現在的 */
export interface Hands {
  size: number;
  bind: Fingers;
  now: Record<Side, Fingers>;
}
/** 每一節從做身體時的姿勢到現在的姿勢：8 個數字的雙四元數 */
export function movesOf(bind: Placement, now: Placement, hands: Hands): Float64Array {
  const out = new Float64Array(TOTAL * 8);
  const set = (i: number, q0: Quaternion, p0: Vector3, q1: Quaternion, p1: Vector3) => {
    const q = q1.clone().multiply(q0.clone().invert());
    const t = p1.clone().sub(p0.clone().applyQuaternion(q));
    out.set(
      [
        q.x,
        q.y,
        q.z,
        q.w,
        0.5 * (t.x * q.w + t.y * q.z - t.z * q.y),
        0.5 * (-t.x * q.z + t.y * q.w + t.z * q.x),
        0.5 * (t.x * q.y - t.y * q.x + t.z * q.w),
        -0.5 * (t.x * q.x + t.y * q.y + t.z * q.z),
      ],
      i * 8,
    );
  };
  JOINTS.forEach((j, i) => {
    set(i, bind[j].q, bind[j].p, now[j].q, now[j].p);
  });
  /* 不扭的那一節：從原來的方向走最近的路轉到現在的方向 */
  for (const j of TWISTED) {
    const parent = parentOf(j)!;
    const from = bind[parent].q.clone().invert().multiply(bind[j].q);
    const to = now[parent].q.clone().invert().multiply(now[j].q);
    const swing = new Quaternion().setFromUnitVectors(
      new Vector3(0, -1, 0).applyQuaternion(from),
      new Vector3(0, -1, 0).applyQuaternion(to),
    );
    set(
      calmOf(j),
      bind[j].q,
      bind[j].p,
      now[parent].q.clone().multiply(swing).multiply(from),
      now[j].p,
    );
  }
  for (const s of SIDES) {
    const [h0, h1] = [bind[`hand${s}`], now[`hand${s}`]];
    const from = Object.values(fingerBones(hands.bind, s));
    const to = Object.values(fingerBones(hands.now[s], s));
    from.forEach((bones, g) => {
      /* 一節一節接著轉，才不會自己扭 */
      const q = new Quaternion();
      bones.forEach((b, i) => {
        const c = to[g]![i]!;
        const d0 = b.b.clone().sub(b.a).normalize().applyQuaternion(q);
        const d1 = c.b.clone().sub(c.a).normalize();
        q.premultiply(new Quaternion().setFromUnitVectors(d0, d1));
        set(
          knuckleOf(s, g, i),
          h0.q,
          b.a.clone().multiplyScalar(hands.size).applyQuaternion(h0.q).add(h0.p),
          h1.q.clone().multiply(q),
          c.a.clone().multiplyScalar(hands.size).applyQuaternion(h1.q).add(h1.p),
        );
      });
    });
  }
  return out;
}
/** 雙四元數彎的地方會鼓出去、一般的混合會凹進來，各取一些剛好 */
const PULL = 0.55;
/** 算出現在每個點的位置與方向 */
export function moveSkin(
  s: Skin,
  moves: Float64Array,
  position: Float32Array,
  normal: Float32Array,
): void {
  const n = s.position.length / 3;
  /* 每一節的 3 × 4 矩陣 */
  const mat = new Float64Array(TOTAL * 12);
  for (let i = 0; i < TOTAL; i++) {
    const [x, y, z, w, e, f, g, h] = moves.subarray(i * 8, i * 8 + 8) as unknown as number[];
    mat.set(
      [
        1 - 2 * (y! * y! + z! * z!),
        2 * (x! * y! - w! * z!),
        2 * (x! * z! + w! * y!),
        2 * (w! * e! - h! * x! + y! * g! - z! * f!),
        2 * (x! * y! + w! * z!),
        1 - 2 * (x! * x! + z! * z!),
        2 * (y! * z! - w! * x!),
        2 * (w! * f! - h! * y! + z! * e! - x! * g!),
        2 * (x! * z! - w! * y!),
        2 * (y! * z! + w! * x!),
        1 - 2 * (x! * x! + y! * y!),
        2 * (w! * g! - h! * z! + x! * f! - y! * e!),
      ],
      i * 12,
    );
  }
  const { ease } = s;
  const turns = new Float32Array(ease ? n * 4 : 0);
  for (let i = 0; i < n; i++) {
    let [a, b, c, d, e, f, g, h] = [0, 0, 0, 0, 0, 0, 0, 0];
    const first = s.bones[i * 4]! * 8;
    for (let k = 0; k < 4; k++) {
      let w = s.weights[i * 4 + k]!;
      if (w === 0) break;
      const o = s.bones[i * 4 + k]! * 8;
      if (
        k &&
        moves[o]! * moves[first]! +
          moves[o + 1]! * moves[first + 1]! +
          moves[o + 2]! * moves[first + 2]! +
          moves[o + 3]! * moves[first + 3]! <
          0
      )
        w = -w;
      a += w * moves[o]!;
      b += w * moves[o + 1]!;
      c += w * moves[o + 2]!;
      d += w * moves[o + 3]!;
      e += w * moves[o + 4]!;
      f += w * moves[o + 5]!;
      g += w * moves[o + 6]!;
      h += w * moves[o + 7]!;
    }
    const l = 1 / Math.sqrt(a * a + b * b + c * c + d * d);
    a *= l;
    b *= l;
    c *= l;
    d *= l;
    e *= l;
    f *= l;
    g *= l;
    h *= l;
    if (ease) {
      turns[i * 4] = a;
      turns[i * 4 + 1] = b;
      turns[i * 4 + 2] = c;
      turns[i * 4 + 3] = d;
    }
    const turn = (x: number, y: number, z: number, out: Float32Array, move: boolean) => {
      const tx = 2 * (b * z - c * y);
      const ty = 2 * (c * x - a * z);
      const tz = 2 * (a * y - b * x);
      out[i * 3] = x + d * tx + b * tz - c * ty + (move ? 2 * (d * e - h * a + b * g - c * f) : 0);
      out[i * 3 + 1] =
        y + d * ty + c * tx - a * tz + (move ? 2 * (d * f - h * b + c * e - a * g) : 0);
      out[i * 3 + 2] =
        z + d * tz + a * ty - b * tx + (move ? 2 * (d * g - h * c + a * f - b * e) : 0);
    };
    const q = i * 3;
    turn(s.position[q]!, s.position[q + 1]!, s.position[q + 2]!, position, true);
    turn(s.normal[q]!, s.normal[q + 1]!, s.normal[q + 2]!, normal, false);
    if (s.weights[i * 4]! > 0.995) continue;
    const x = s.position[q]!;
    const y = s.position[q + 1]!;
    const z = s.position[q + 2]!;
    for (let r = 0; r < 3; r++) {
      let v = 0;
      for (let k = 0; k < 4; k++) {
        const o = s.bones[i * 4 + k]! * 12 + r * 4;
        v +=
          s.weights[i * 4 + k]! * (mat[o]! * x + mat[o + 1]! * y + mat[o + 2]! * z + mat[o + 3]!);
      }
      position[q + r] = position[q + r]! * (1 - PULL) + v * PULL;
    }
  }
  if (ease) settle(ease, turns, position, normal);
}
