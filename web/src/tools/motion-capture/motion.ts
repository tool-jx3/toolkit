/**
 * 抓下來的關節點 → 一段順的動作（規格 3.2）。純計算。
 *
 * 動作用人偶的骨架表示：每一格 21 個關節的旋轉（四元數，相對父關節；骨盆的含面向）、
 * 骨盆在地上的位置與離地多高（公分，標準身高 172）、手指、臉。套到誰身上在 actor/ 裡。
 */
import { MathUtils, Quaternion, Vector3 } from 'three';
import { hand } from '@/core/doll/hands';
import { guessPitch, handFingers, poseFromPerson, type Spot } from '@/core/doll/photo';
import {
  FINGER_KEYS,
  type Fingers,
  fromQuat,
  JOINTS,
  type Joint,
  type Joints,
  type Metrics,
  metricsOf,
  parentOf,
  SIDES,
  type Side,
  STANDARD,
  toQuat,
} from '@/core/doll/skeleton';
import { FACE_KEYS, type Take, type TakeFrame } from './take';

export const JOINT_COUNT = JOINTS.length;
export const FINGER_COUNT = FINGER_KEYS.length * 2;
export const FACE_COUNT = FACE_KEYS.length;

export interface Clip {
  fps: number;
  count: number;
  /** 每格 21 × 4 */
  turns: Float32Array;
  /** 每格 x、z、離地 */
  root: Float32Array;
  /** 每格左手 7 個、右手 7 個 */
  fingers: Float32Array;
  /** 每格 10 個；沒有抓臉是 null */
  face: Float32Array | null;
}
export interface SolveOptions {
  /** 0～100 */
  smooth: number;
  /** 鏡頭往下拍的角度（度）；null＝自己判斷 */
  pitch: number | null;
  /** 腳踩在地上時不要滑 */
  lock: boolean;
  /** 跳起來 */
  jump: boolean;
  fingers: boolean;
}

/* ---------- 平滑 ---------- */

/** 高斯平均，每格可以有不同的份量：看不清楚的格跟著前後看得清楚的格走。data 每格 size 個數字 */
export function smooth(
  data: Float32Array,
  size: number,
  sigma: number,
  weight?: (n: number, i: number) => number,
  /** 每格屬於第幾段：不同段的不要混在一起 */
  part?: ArrayLike<number>,
): Float32Array {
  const count = data.length / size;
  const reach = Math.ceil(sigma * 3);
  if (sigma < 0.05 || count < 2) return data.slice();
  const g = Array.from({ length: reach + 1 }, (_, k) => Math.exp(-(k * k) / (2 * sigma * sigma)));
  const out = new Float32Array(data.length);
  for (let n = 0; n < count; n++)
    for (let i = 0; i < size; i++) {
      let sum = 0;
      let all = 0;
      for (let k = -reach; k <= reach; k++) {
        const m = n + k;
        if (m < 0 || m >= count || (part && part[m] !== part[n])) continue;
        const w = g[Math.abs(k)]! * (weight ? weight(m, i) : 1);
        sum += w * data[m * size + i]!;
        all += w;
      }
      out[n * size + i] = all > 1e-9 ? sum / all : data[n * size + i]!;
    }
  return out;
}
/** 只跳一兩格的雜訊：換成前後五格的中間值 */
export function despike(data: Float32Array, size: number): Float32Array {
  const count = data.length / size;
  const out = data.slice();
  const five = [0, 0, 0, 0, 0];
  for (let i = 0; i < size; i++)
    for (let n = 2; n < count - 2; n++) {
      for (let k = 0; k < 5; k++) five[k] = data[(n + k - 2) * size + i]!;
      five.sort((a, b) => a - b);
      out[n * size + i] = five[2]!;
    }
  return out;
}
/** 四元數的平滑：先轉到同一邊再平均 */
export function smoothTurns(q: Float32Array, joints: number, sigma: number): Float32Array {
  const size = joints * 4;
  const src = q.slice();
  align(src, joints);
  return unit(smooth(src, size, sigma));
}
/** q 和 −q 是同一個方向：和前一格同一邊，才能平均與補間 */
function align(q: Float32Array, joints: number): void {
  const size = joints * 4;
  for (let at = size; at < q.length; at += 4) {
    const p = at - size;
    const dot =
      q[at]! * q[p]! + q[at + 1]! * q[p + 1]! + q[at + 2]! * q[p + 2]! + q[at + 3]! * q[p + 3]!;
    if (dot < 0) for (let k = 0; k < 4; k++) q[at + k] = -q[at + k]!;
  }
}
function unit(q: Float32Array): Float32Array {
  for (let at = 0; at < q.length; at += 4) {
    const l = Math.hypot(q[at]!, q[at + 1]!, q[at + 2]!, q[at + 3]!) || 1;
    for (let k = 0; k < 4; k++) q[at + k]! /= l;
  }
  return q;
}

/* ---------- 關節點 ---------- */

const POINTS = 33;
/** 沒找到人的格用前後的格補；全部都沒有時是 null */
function filled(frames: readonly (TakeFrame | null)[]): TakeFrame[] | null {
  const have = frames.flatMap((f, i) => (f ? [i] : []));
  if (!have.length) return null;
  let k = 0;
  return frames.map((f, n) => {
    if (f) return f;
    while (k < have.length - 1 && have[k + 1]! < n) k++;
    const a = have[k]!;
    const b = have[k + 1];
    const A = frames[a]!;
    if (n < a || b === undefined) return { ...A, hands: { L: null, R: null }, face: null };
    const B = frames[b]!;
    const t = (n - a) / (b - a);
    const mix = (p: Spot[], q: Spot[]) =>
      p.map((v, i) => ({
        x: v.x + (q[i]!.x - v.x) * t,
        y: v.y + (q[i]!.y - v.y) * t,
        z: v.z + (q[i]!.z - v.z) * t,
        v: Math.min(v.v, q[i]!.v),
      }));
    return {
      image: mix(A.image, B.image),
      world: mix(A.world, B.world),
      span: A.span + (B.span - A.span) * t,
      hands: { L: null, R: null },
      face: null,
      cut: false,
    };
  });
}

/** 沒拍到腿的格（半身的鏡頭、坐在桌子後面），模型會亂猜：兩隻腳踝都看不清楚就讓腿站直 */
function hideLegs(frames: readonly TakeFrame[], fps: number): TakeFrame[] {
  const blind = Float32Array.from(frames, (f) =>
    Math.max(f.image[27]!.v, f.image[28]!.v) < 0.3 ? 1 : 0,
  );
  let part = 0;
  const parts = frames.map((f) => (f.cut ? ++part : part));
  /* 看前後差不多半秒，腿才不會一下站直一下彎 */
  const soft = smooth(blind, 1, 0.15 * fps, undefined, parts);
  /* 25 之後都是膝蓋以下；移到畫面外就是「沒看到」 */
  const drop = (list: Spot[], image: boolean) =>
    list.map((s, i) => (i < 25 ? s : { ...s, v: 0, y: image ? Math.max(s.y, 1.01) : s.y }));
  return frames.map((f, n) =>
    soft[n]! > 0.5 ? { ...f, image: drop(f.image, true), world: drop(f.world, false) } : f,
  );
}

/** 手指只和手的形狀有關：每段影片只算一次 */
const fingerCache = new WeakMap<Take, Record<Side, (Fingers | null)[]>>();
function fingersOf(take: Take): Record<Side, (Fingers | null)[]> {
  const hit = fingerCache.get(take);
  if (hit) return hit;
  const of = (s: Side) =>
    take.frames.map((f) => (f?.hands[s] ? handFingers(f.hands[s]!, s) : null));
  const made = { L: of('L'), R: of('R') };
  fingerCache.set(take, made);
  return made;
}

/** 整段一起猜鏡頭的角度：看得出來的格取中間值 */
export function pitchOf(take: Take): number {
  const step = Math.max(1, Math.floor(take.frames.length / 120));
  const list: number[] = [];
  for (let i = 0; i < take.frames.length; i += step) {
    const f = take.frames[i];
    const v = f && guessPitch(f);
    if (v) list.push(v);
  }
  if (list.length < 5) return 0;
  list.sort((a, b) => a - b);
  return list[Math.floor(list.length / 2)]!;
}

const RAD = MathUtils.DEG2RAD;
const UP = new Vector3(0, 1, 0);
const X = new Vector3(1, 0, 0);

/** 找不到人時回傳 null */
export function solve(take: Take, o: SolveOptions): Clip | null {
  const { fps } = take;
  const found = filled(take.frames);
  if (!found) return null;
  const frames = hideLegs(found, fps);
  const count = frames.length;
  const real = take.frames;
  const pitch = o.pitch ?? pitchOf(take);
  /* 強度 0～100 → 秒 */
  const s = 0.012 + (o.smooth / 100) ** 1.5 * 0.16;

  /* 1. 關節點以骨盆為中心，去掉雜訊、平滑；遠近最不準，抹得比較多 */
  const raw = new Float32Array(count * POINTS * 3);
  const sure = new Float32Array(count * POINTS);
  frames.forEach((f, n) => {
    const w = f.world;
    const [cx, cy, cz] = (['x', 'y', 'z'] as const).map((k) => (w[23]![k] + w[24]![k]) / 2) as [
      number,
      number,
      number,
    ];
    for (let i = 0; i < POINTS; i++) {
      const at = (n * POINTS + i) * 3;
      raw[at] = w[i]!.x - cx;
      raw[at + 1] = w[i]!.y - cy;
      raw[at + 2] = w[i]!.z - cz;
      sure[n * POINTS + i] = real[n] ? 0.03 + w[i]!.v ** 2 : 0.01;
    }
  });
  const calm = despike(raw, POINTS * 3);
  const weight = (n: number, i: number) => sure[n * POINTS + Math.floor(i / 3)]!;
  /* 換鏡頭前後的關節點不混在一起（下面混的是角度） */
  let part = 0;
  const parts = frames.map((f) => (f.cut ? ++part : part));
  const flat = smooth(calm, POINTS * 3, s * fps, weight, parts);
  const deep = smooth(calm, POINTS * 3, s * 1.9 * fps, weight, parts);

  /* 2. 每一格換成人偶的角度 */
  const fingers = o.fingers ? fingersOf(take) : null;
  const turns = new Float32Array(count * JOINT_COUNT * 4);
  const q = new Quaternion();
  const tilt = new Quaternion().setFromAxisAngle(X, pitch * RAD);
  frames.forEach((f, n) => {
    const world = f.world.map((v, i) => {
      const at = (n * POINTS + i) * 3;
      return { x: flat[at]!, y: flat[at + 1]!, z: deep[at + 2]!, v: v.v };
    });
    const pose = poseFromPerson(
      { image: f.image, world, hands: f.hands },
      {
        pitch,
        body: STANDARD,
        fingers: { L: fingers?.L[n] ?? RELAX, R: fingers?.R[n] ?? RELAX },
      },
    );
    const local = JOINTS.map((j) => toQuat(j, pose.joints[j]));
    /* 骨盆含面向：人轉一圈時，角度才會連著 */
    local[0]!.premultiply(new Quaternion().setFromAxisAngle(UP, -pose.yaw * RAD));
    if (f.face) turnHead(local, q.set(...f.face.turn).premultiply(tilt));
    local.forEach((v, j) => {
      v.toArray(turns, (n * JOINT_COUNT + j) * 4);
    });
  });
  const calmTurns = smoothTurns(turns, JOINT_COUNT, s * 0.9 * fps);

  const clip: Clip = {
    fps,
    count,
    turns: calmTurns,
    root: new Float32Array(count * 3),
    fingers: fingerTrack(fingers, count, s * 1.6 * fps),
    face: faceTrack(real, s * 0.6 * fps),
  };
  clip.root = rootTrack(take, frames, clip, pitch, o);
  return clip;
}
const RELAX = hand('relax');

const NECK = JOINTS.indexOf('neck');
const HEAD = JOINTS.indexOf('head');
/** 有看到臉時，頭的方向用臉的：比鼻子和耳朵準 */
function turnHead(local: Quaternion[], want: Quaternion): void {
  const chest = local[0]!.clone().multiply(local[1]!).multiply(local[2]!);
  const rel = chest.invert().multiply(want);
  const neck = new Quaternion().slerp(rel, 0.45);
  local[NECK] = neck;
  local[HEAD] = neck.clone().invert().multiply(rel);
}

function fingerTrack(
  list: Record<Side, (Fingers | null)[]> | null,
  count: number,
  sigma: number,
): Float32Array {
  const size = FINGER_COUNT;
  const out = new Float32Array(count * size);
  const seen = SIDES.map((s) => (n: number) => !!list?.[s][n]);
  for (let n = 0; n < count; n++)
    SIDES.forEach((s, k) => {
      const f = list?.[s][n] ?? RELAX;
      FINGER_KEYS.forEach((key, i) => {
        out[n * size + k * FINGER_KEYS.length + i] = f[key];
      });
    });
  /* 沒看到手的格只有一點點份量：短的空檔跟著前後，長的放鬆 */
  return list
    ? smooth(out, size, Math.max(1.2, sigma), (n, i) =>
        seen[i < FINGER_KEYS.length ? 0 : 1]!(n) ? 1 : 0.02,
      )
    : out;
}
function faceTrack(real: readonly (TakeFrame | null)[], sigma: number): Float32Array | null {
  if (!real.some((f) => f?.face)) return null;
  const out = new Float32Array(real.length * FACE_COUNT);
  real.forEach((f, n) => {
    f?.face?.values.forEach((v, i) => {
      out[n * FACE_COUNT + i] = v;
    });
  });
  return smooth(out, FACE_COUNT, Math.max(0.6, sigma), (n) => (real[n]?.face ? 1 : 0.01));
}

/* ---------- 走動 ---------- */

const m0 = metricsOf(STANDARD);
/** 每個關節的位置（骨盆在原點，公分）；out 每格 21 × 3 */
export function placeFrame(
  clip: Pick<Clip, 'turns'>,
  n: number,
  metrics: Metrics = m0,
  only?: ReadonlySet<Joint>,
): Map<Joint, { p: Vector3; q: Quaternion }> {
  const out = new Map<Joint, { p: Vector3; q: Quaternion }>();
  JOINTS.forEach((j, i) => {
    if (only && !only.has(j)) return;
    const q = new Quaternion().fromArray(clip.turns, (n * JOINT_COUNT + i) * 4);
    const parent = parentOf(j);
    const base = parent && out.get(parent);
    if (!base) out.set(j, { p: new Vector3(), q });
    else
      out.set(j, {
        p: metrics.offset[j].clone().applyQuaternion(base.q).add(base.p),
        q: base.q.clone().multiply(q),
      });
  });
  return out;
}
const LEGS = new Set<Joint>([
  'hips',
  'thighL',
  'thighR',
  'shinL',
  'shinR',
  'footL',
  'footR',
  'toeL',
  'toeR',
]);
/** 影片的寬當成人站遠一公尺時看到幾公尺（一般手機、相機的廣角） */
const FOCAL = 1.15;

function rootTrack(
  take: Take,
  frames: readonly TakeFrame[],
  clip: Clip,
  pitch: number,
  o: SolveOptions,
): Float32Array {
  const { count, fps } = clip;
  const out = new Float32Array(count * 3);
  /* 影片上看到的位置：左右照畫面，遠近照人的大小 */
  const seen = new Float32Array(count * 3);
  frames.forEach((f, n) => {
    const span = f.span * 100;
    const hip = (f.image[23]!.x + f.image[24]!.x) / 2;
    seen[n * 3] = (hip - 0.5) * span;
    seen[n * 3 + 1] = -span * FOCAL;
    /* 最低的腳在畫面上多低 */
    const low = Math.max(...[27, 28, 29, 30, 31, 32].map((i) => f.image[i]!.y));
    seen[n * 3 + 2] = ((low * take.height) / take.width) * span;
  });
  /* 換鏡頭時接著上一個鏡頭的位置，人不會突然跳到別的地方 */
  for (let n = 1; n < count; n++) {
    if (!frames[n]!.cut) continue;
    const by = [0, 1, 2].map((k) => seen[n * 3 + k]! - seen[(n - 1) * 3 + k]!);
    for (let i = n; i < count; i++) for (const k of [0, 1, 2]) seen[i * 3 + k]! -= by[k]!;
  }
  const view = despike(seen, 3);
  /* 骨盆在畫面外的格，位置是猜的 */
  const hipSeen = frames.map((f) => {
    const { x, y, v } = f.image[23]!;
    return v > 0.5 && x > 0 && x < 1 && y > 0 && y < 1 ? 1 : 0.02;
  });
  const slow = smooth(view, 3, 0.35 * fps, (n) => hipSeen[n]!);

  /* 腳踩著的時候，身體往前就是腳往後：把腳的移動反過來 */
  const feet = Array.from({ length: count }, (_, n) => {
    const at = placeFrame(clip, n, m0, LEGS);
    return SIDES.map((s) => {
      const a = at.get(`foot${s}`)!.p;
      const b = at.get(`toe${s}`)!.p;
      return { p: a.clone().add(b).multiplyScalar(0.5), low: Math.min(a.y - 6, b.y) };
    });
  });
  const walk = new Float32Array(count * 2);
  for (let n = 1; n < count; n++) {
    const [now, before] = [feet[n]!, feet[n - 1]!];
    const ground = Math.min(now[0]!.low, now[1]!.low);
    let dx = 0;
    let dz = 0;
    let all = 1e-6;
    SIDES.forEach((_, k) => {
      const lift = now[k]!.low - ground;
      const w = Math.exp(-((lift / 3.5) ** 2));
      dx -= w * (now[k]!.p.x - before[k]!.p.x);
      dz -= w * (now[k]!.p.z - before[k]!.p.z);
      all += w;
    });
    /* 一秒 5 公尺以上是看錯，不是走路 */
    const far = Math.hypot(dx, dz) / all;
    const k = frames[n]!.cut ? 0 : Math.min(1, 500 / fps / Math.max(far, 1e-6)) / all;
    walk[n * 2] = walk[n * 2 - 2]! + dx * k;
    walk[n * 2 + 1] = walk[n * 2 - 1]! + dz * k;
  }
  /* 腳的走法決定快的變化，畫面上的位置決定慢的：不會越走越歪 */
  const off = new Float32Array(count * 2);
  for (let n = 0; n < count; n++) {
    off[n * 2] = slow[n * 3]! - walk[n * 2]!;
    off[n * 2 + 1] = slow[n * 3 + 1]! - walk[n * 2 + 1]!;
  }
  const drift = smooth(off, 2, 0.8 * fps);
  for (let n = 0; n < count; n++) {
    const keep = o.lock ? walk : null;
    out[n * 3] = keep ? keep[n * 2]! + drift[n * 2]! : slow[n * 3]!;
    out[n * 3 + 1] = keep ? keep[n * 2 + 1]! + drift[n * 2 + 1]! : slow[n * 3 + 1]!;
  }
  /* 以整段的中間當原點 */
  for (const k of [0, 1]) {
    const mean = out.reduce((s, v, i) => (i % 3 === k ? s + v : s), 0) / count;
    for (let n = 0; n < count; n++) out[n * 3 + k]! -= mean;
  }
  if (o.jump && Math.abs(pitch) < 40) {
    const lift = jumps(frames, view, fps);
    for (let n = 0; n < count; n++) out[n * 3 + 2] = lift[n]!;
  }
  return out;
}

/** 兩隻腳都離開「剛才踩的那條線」多高：前後 0.6 秒裡最低的地方當地面 */
function jumps(frames: readonly TakeFrame[], view: Float32Array, fps: number): Float32Array {
  const count = frames.length;
  const reach = Math.round(0.6 * fps);
  const ground = new Float32Array(count);
  for (let n = 0; n < count; n++) {
    let before = -Infinity;
    let after = -Infinity;
    for (let k = 0; k <= reach; k++) {
      if (n - k >= 0) before = Math.max(before, view[(n - k) * 3 + 2]!);
      if (n + k < count) after = Math.max(after, view[(n + k) * 3 + 2]!);
    }
    /* 前後都要踩回去才算跳；只有一邊比較低是走近或蹲下 */
    ground[n] = Math.min(before, after);
  }
  const level = smooth(ground, 1, 0.12 * fps);
  const out = new Float32Array(count);
  for (let n = 0; n < count; n++) {
    const f = frames[n]!;
    const clear = [27, 28].every((i) => f.image[i]!.v > 0.6 && f.image[i]!.y < 1);
    out[n] = clear ? MathUtils.clamp(level[n]! - view[n * 3 + 2]! - 5, 0, 90) : 0;
  }
  return smooth(out, 1, 0.04 * fps);
}

/* ---------- 剪、接、反過來 ---------- */

export interface Cut {
  /** 從第幾格到第幾格（不含） */
  from: number;
  to: number;
  /** 頭尾接起來：用幾格慢慢換過去；0＝不接 */
  blend: number;
  mirror: boolean;
  /** 站在原地 */
  stay: boolean;
}
const swap = (j: Joint): Joint =>
  j.endsWith('L') && j !== 'neck'
    ? (`${j.slice(0, -1)}R` as Joint)
    : j.endsWith('R')
      ? (`${j.slice(0, -1)}L` as Joint)
      : j;

export function cutClip(src: Clip, c: Cut): Clip {
  const from = MathUtils.clamp(Math.round(c.from), 0, src.count - 1);
  const to = MathUtils.clamp(Math.round(c.to), from + 1, src.count);
  const full = to - from;
  const blend = MathUtils.clamp(Math.round(c.blend), 0, Math.floor(full / 2));
  const count = full - blend;
  const take = (data: Float32Array, size: number): Float32Array =>
    data.slice(from * size, to * size);
  let turns = take(src.turns, JOINT_COUNT * 4);
  const root = take(src.root, 3);
  let fingers = take(src.fingers, FINGER_COUNT);
  let face = src.face && take(src.face, FACE_COUNT);

  if (c.stay) {
    /* 留下重心的擺動，拿掉慢慢走開的部分 */
    const slow = smooth(root, 3, 0.9 * src.fps);
    for (let n = 0; n < full; n++) for (const k of [0, 1]) root[n * 3 + k]! -= slow[n * 3 + k]!;
  } else if (blend) {
    /* 循環：頭尾站的位置差多少，平均分到整段 */
    for (const k of [0, 1]) {
      const gap = root[count * 3 + k]! - root[k]!;
      for (let n = 0; n < full; n++) root[n * 3 + k]! -= (gap * n) / count;
    }
  }
  align(turns, JOINT_COUNT);
  const mix = (data: Float32Array, size: number, quats = false): Float32Array => {
    const out = data.slice(0, count * size);
    for (let n = 0; n < blend; n++) {
      const t = MathUtils.smootherstep((n + 1) / (blend + 1), 0, 1);
      for (let i = 0; i < size; i += quats ? 4 : 1) {
        const a = (count + n) * size + i;
        const b = n * size + i;
        let sign = 1;
        if (quats) {
          let dot = 0;
          for (let k = 0; k < 4; k++) dot += data[a + k]! * data[b + k]!;
          if (dot < 0) sign = -1;
        }
        for (let k = 0; k < (quats ? 4 : 1); k++)
          out[b + k] = data[a + k]! * sign * (1 - t) + data[b + k]! * t;
      }
    }
    return quats ? unit(out) : out;
  };
  if (blend) {
    turns = mix(turns, JOINT_COUNT * 4, true);
    root.set(mix(root, 3));
    fingers = mix(fingers, FINGER_COUNT);
    if (face) face = mix(face, FACE_COUNT);
  }
  const out: Clip = {
    fps: src.fps,
    count,
    turns: turns.slice(0, count * JOINT_COUNT * 4),
    root: root.slice(0, count * 3),
    fingers: fingers.slice(0, count * FINGER_COUNT),
    face: face?.slice(0, count * FACE_COUNT) ?? null,
  };
  return c.mirror ? mirrorClip(out) : out;
}

export function mirrorClip(c: Clip): Clip {
  const out = {
    ...c,
    turns: c.turns.slice(),
    root: c.root.slice(),
    fingers: c.fingers.slice(),
    face: c.face?.slice() ?? null,
  };
  const half = FINGER_KEYS.length;
  for (let n = 0; n < c.count; n++) {
    JOINTS.forEach((j, i) => {
      const a = (n * JOINT_COUNT + i) * 4;
      const b = (n * JOINT_COUNT + JOINTS.indexOf(swap(j))) * 4;
      out.turns[a] = c.turns[b]!;
      out.turns[a + 1] = -c.turns[b + 1]!;
      out.turns[a + 2] = -c.turns[b + 2]!;
      out.turns[a + 3] = c.turns[b + 3]!;
    });
    out.root[n * 3] = -c.root[n * 3]!;
    for (let i = 0; i < half; i++) {
      const at = n * FINGER_COUNT;
      out.fingers[at + i] = c.fingers[at + half + i]!;
      out.fingers[at + half + i] = c.fingers[at + i]!;
    }
    if (out.face && c.face) {
      const at = n * FACE_COUNT;
      out.face[at] = c.face[at + 1]!;
      out.face[at + 1] = c.face[at]!;
      out.face[at + 8] = -c.face[at + 8]!;
    }
  }
  return out;
}

/* ---------- 某一個時間的樣子 ---------- */

export interface Moment {
  /** 21 個關節，相對父關節 */
  turns: Quaternion[];
  root: [number, number, number];
  hands: Record<Side, Fingers>;
  face: number[] | null;
}
/** at 是第幾格，可以有小數；loop＝超過最後一格接回第一格 */
export function momentAt(c: Clip, at: number, loop: boolean): Moment {
  const t = loop
    ? MathUtils.euclideanModulo(at, c.count)
    : MathUtils.clamp(at, 0, Math.max(0, c.count - 1));
  const a = Math.min(c.count - 1, Math.floor(t));
  const b = a + 1 < c.count ? a + 1 : loop ? 0 : a;
  const k = t - a;
  const line = (data: Float32Array, size: number, i: number) =>
    data[a * size + i]! + (data[b * size + i]! - data[a * size + i]!) * k;
  const fingers = (side: number) =>
    Object.fromEntries(
      FINGER_KEYS.map((key, i) => [
        key,
        line(c.fingers, FINGER_COUNT, side * FINGER_KEYS.length + i),
      ]),
    ) as unknown as Fingers;
  const other = new Quaternion();
  return {
    turns: JOINTS.map((_, i) =>
      new Quaternion()
        .fromArray(c.turns, (a * JOINT_COUNT + i) * 4)
        .slerp(other.fromArray(c.turns, (b * JOINT_COUNT + i) * 4), k),
    ),
    root: [line(c.root, 3, 0), line(c.root, 3, 1), line(c.root, 3, 2)],
    hands: { L: fingers(0), R: fingers(1) },
    face: c.face && Array.from({ length: FACE_COUNT }, (_, i) => line(c.face!, FACE_COUNT, i)),
  };
}
/** 人偶的角度（度） */
export const jointsOf = (m: Moment): Joints =>
  Object.fromEntries(JOINTS.map((j, i) => [j, fromQuat(j, m.turns[i]!)])) as unknown as Joints;
export const lengthOf = (c: Clip): number => c.count / c.fps;
