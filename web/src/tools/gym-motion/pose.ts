/** 某一刻的骨架與器材（規格 3.2）：前後兩格補順、兩種做法混在一起、從骨盆一節一節算出去。純計算，長度公分。 */
import { Quaternion, Vector3 } from 'three';
import { type Form, JOINT_COUNT } from './codec';

/** 還沒接起來的樣子：每個關節相對父關節 */
export interface Local {
  turn: Float32Array;
  move: Float32Array;
  bar: Float32Array | null;
  parts: Float32Array | null;
  rigid: Float32Array | null;
}
/** 每個關節：把站直時的點搬到現在位置的旋轉與位移；spot＝關節現在在哪裡 */
export interface Pose {
  q: Quaternion[];
  p: Vector3[];
  spot: Vector3[];
  bar: Vector3 | null;
  parts: Float32Array | null;
  rigid: { p: Vector3; q: Quaternion }[];
}
export interface Frame {
  joints: readonly string[];
  /** 父關節；-1＝骨盆 */
  parents: readonly number[];
}

/* ---------- 補順 ---------- */

/** 通過四點的平滑曲線在中間兩點之間的比重 */
const weights = (t: number): [number, number, number, number] => [
  ((2 - t) * t - 1) * t * 0.5,
  ((3 * t - 5) * t * t + 2) * 0.5,
  ((4 - 3 * t) * t + 1) * t * 0.5,
  (t - 1) * t * t * 0.5,
];
const unit = (v: Float32Array, at: number) => {
  const n = Math.hypot(v[at]!, v[at + 1]!, v[at + 2]!, v[at + 3]!) || 1;
  for (let c = 0; c < 4; c++) v[at + c]! /= n;
};
/** 四個數一組的旋轉：要和中間那一格同一邊才加得起來。turnsAt＝第 i 個數是不是一組旋轉的開頭 */
function curve(
  list: Float32Array,
  keys: readonly number[],
  w: readonly number[],
  width: number,
  turnAt: (i: number) => boolean,
): Float32Array {
  const out = new Float32Array(width);
  for (let i = 0; i < width; ) {
    const turn = turnAt(i);
    const n = turn ? 4 : 1;
    const mid = keys[1]! * width + i;
    for (let k = 0; k < 4; k++) {
      const at = keys[k]! * width + i;
      let s = w[k]!;
      if (turn) {
        let dot = 0;
        for (let c = 0; c < 4; c++) dot += list[at + c]! * list[mid + c]!;
        if (dot < 0) s = -s;
      }
      for (let c = 0; c < n; c++) out[i + c]! += list[at + c]! * s;
    }
    if (turn) unit(out, i);
    i += n;
  }
  return out;
}
const never = () => false;
const isTurn = (i: number) => i % 4 === 0;
const rigidTurn = (i: number) => i % 7 === 3;
/** 一輪的第幾成（0～1，會繞回來） */
export function sample(f: Form, phase: number): Local {
  const n = f.count - 1;
  const x = (phase - Math.floor(phase)) * n;
  const i = Math.min(n - 1, Math.floor(x));
  const w = weights(x - i);
  const keys = [(i + n - 1) % n, i, (i + 1) % n, (i + 2) % n];
  const get = (list: Float32Array | null, turn: (i: number) => boolean) =>
    list && curve(list, keys, w, list.length / f.count, turn);
  /* 兩端縮成一點的繩子是「這時候沒有」：不補順，不然會冒出一小段 */
  const parts = get(f.parts, never);
  if (parts && f.parts) {
    const width = parts.length;
    const gone = (key: number, at: number) => {
      const o = key * width + at;
      const v = f.parts!;
      return Math.hypot(v[o]! - v[o + 3]!, v[o + 1]! - v[o + 4]!, v[o + 2]! - v[o + 5]!) < 0.05;
    };
    for (let at = 0; at < width; at += 6)
      if (keys.some((k) => gone(k, at))) {
        const near = x - i < 0.5 ? keys[1]! : keys[2]!;
        parts.set(f.parts.subarray(near * width + at, near * width + at + 6), at);
      }
  }
  return {
    turn: get(f.turn, isTurn)!,
    move: get(f.move, never)!,
    bar: get(f.bar, never),
    parts,
    rigid: get(f.rigid, rigidTurn),
  };
}

/** 混兩種樣子；k＝第二種佔幾成 */
export function blend(a: Local, b: Local, k: number): Local {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const mix = (
    u: Float32Array | null,
    v: Float32Array | null,
    turn: (i: number) => boolean,
  ): Float32Array | null => {
    if (!u || !v) return u;
    const both = new Float32Array(u.length * 2);
    both.set(u);
    both.set(v, u.length);
    return curve(both, [0, 0, 1, 1], [0, 1 - k, k, 0], u.length, turn);
  };
  return {
    turn: mix(a.turn, b.turn, isTurn)!,
    move: mix(a.move, b.move, never)!,
    bar: mix(a.bar, b.bar, never),
    parts: mix(a.parts, b.parts, never),
    rigid: mix(a.rigid, b.rigid, rigidTurn),
  };
}

/* ---------- 接起來 ---------- */

export function lay(l: Local, { joints, parents }: Frame, pivots: readonly Vector3[]): Pose {
  const q: Quaternion[] = [];
  const p: Vector3[] = [];
  const spot: Vector3[] = [];
  for (let j = 0; j < JOINT_COUNT; j++) {
    const own = new Quaternion().fromArray(l.turn, j * 4);
    const move = new Vector3().fromArray(l.move, j * 3);
    const up = parents[j]!;
    if (up < 0) {
      q.push(own);
      p.push(move);
      spot.push(pivots[j]!.clone().applyQuaternion(own).add(move));
      continue;
    }
    const turn = q[up]!.clone().multiply(own);
    q.push(turn);
    if (joints[j]!.startsWith('grip')) {
      /* 手有自己的一組軸：位置就是手心 */
      const at = move.applyQuaternion(q[up]!).add(p[up]!);
      p.push(at);
      spot.push(at.clone());
      continue;
    }
    const at = pivots[j]!.clone().add(move).applyQuaternion(q[up]!).add(p[up]!);
    spot.push(at);
    p.push(at.clone().sub(pivots[j]!.clone().applyQuaternion(turn)));
  }
  const rigid: Pose['rigid'] = [];
  for (let i = 0; l.rigid && i < l.rigid.length; i += 7)
    rigid.push({
      p: new Vector3().fromArray(l.rigid, i),
      q: new Quaternion().fromArray(l.rigid, i + 3),
    });
  return { q, p, spot, bar: l.bar && new Vector3().fromArray(l.bar), parts: l.parts, rigid };
}
