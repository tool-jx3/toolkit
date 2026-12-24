/**
 * 人偶 → 布會碰到的身體；從「穿衣服的姿勢」慢慢動到想要的姿勢（規格 3.2）。純計算。
 * 全部用人偶自己的座標（還沒乘身高），所以體型再小，格子的數目都一樣。
 */
import { BufferGeometry, Matrix4, type Quaternion, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  type Block,
  blockOf,
  type Lathe,
  latheDistance,
  latheOf,
  type Mover,
  POSE_SIZE,
} from '@/core/cloth';
import type { Figure, Thing } from '@/core/doll/doc';
import { standing } from '@/core/doll/figures';
import { bodyPieces, handPieces } from '@/core/doll/flesh';
import { sceneryParts } from '@/core/doll/props';
import {
  type Body,
  JOINTS,
  type Joint,
  type Joints,
  limbOf,
  type Metrics,
  metricsOf,
  type Placement,
  parentOf,
  toQuat,
  zeroJoints,
} from '@/core/doll/skeleton';
import { splitParts } from './split';

const SKIP = new Set(['nose', 'ears']);
/** 軀幹 0、左手 1、右手 2、左腳 3、右腳 4 */
const limbId = (j: Joint): number => {
  const l = limbOf(j);
  const arm = l === 'arm' || l === 'fore' || l === 'hand';
  const leg = l === 'thigh' || l === 'shin' || l === 'foot' || l === 'toe';
  return arm || leg ? (arm ? 1 : 3) + (j.endsWith('R') ? 1 : 0) : 0;
};
export interface Rig {
  body: Body;
  m: Metrics;
  movers: Mover[];
}
export function rigOf(f: Pick<Figure, 'body' | 'hands'>): Rig {
  const m = metricsOf(f.body);
  const movers: Mover[] = [];
  for (const p of bodyPieces(f.body, m)) {
    if (SKIP.has(p.part)) continue;
    movers.push({
      shape: latheOf(p.geometry, p.part === 'foot' || p.part === 'toe' ? 2 : 1),
      bone: JOINTS.indexOf(p.joint),
      limb: limbId(p.joint),
    });
    p.geometry.dispose();
  }
  for (const side of ['L', 'R'] as const) {
    /* 手指太細，整隻手當成一塊 */
    const list = handPieces(f.hands[side], side, f.body.hand / 100);
    const whole = mergeGeometries(
      list.map((p) => {
        const g = new BufferGeometry();
        g.setAttribute('position', p.geometry.getAttribute('position'));
        const index = p.geometry.getIndex();
        return index ? g.setIndex(index).toNonIndexed() : g;
      }),
    );
    movers.push({
      shape: latheOf(whole),
      bone: JOINTS.indexOf(`hand${side}`),
      limb: limbId(`hand${side}`),
    });
    whole.dispose();
    for (const p of list) p.geometry.dispose();
  }
  return { body: f.body, m, movers };
}

/** 一個姿勢：骨盆在哪裡、每個關節自己轉多少 */
export interface Stance {
  at: Vector3;
  turn: Record<Joint, Quaternion>;
}
export function stanceOf(f: Figure): Stance {
  const { place } = standing(f);
  return { at: place.hips.p.clone(), turn: turnsOf(f.joints) };
}
export const turnsOf = (joints: Joints): Record<Joint, Quaternion> =>
  Object.fromEntries(JOINTS.map((j) => [j, toQuat(j, joints[j])])) as Record<Joint, Quaternion>;
export function between(a: Stance, b: Stance, t: number): Stance {
  return {
    at: a.at.clone().lerp(b.at, t),
    turn: Object.fromEntries(
      JOINTS.map((j) => [j, a.turn[j].clone().slerp(b.turn[j], t)]),
    ) as Stance['turn'],
  };
}
export function placeStance(m: Metrics, s: Stance): Placement {
  const out = {} as Placement;
  for (const j of JOINTS) {
    const parent = parentOf(j);
    if (!parent) {
      out[j] = { p: s.at.clone(), q: s.turn[j].clone() };
      continue;
    }
    const base = out[parent];
    out[j] = {
      p: m.offset[j].clone().applyQuaternion(base.q).add(base.p),
      q: base.q.clone().multiply(s.turn[j]),
    };
  }
  return out;
}
export function writePose(p: Placement, out: Float32Array): Float32Array {
  JOINTS.forEach((j, i) => {
    const { p: at, q } = p[j];
    out.set([q.x, q.y, q.z, q.w, at.x, at.y, at.z, 1], i * POSE_SIZE);
  });
  return out;
}

/** 穿衣服時的姿勢：手往旁邊張開多少度（0＝平舉、90＝垂下）、腳張開一點 */
export function dressing(f: Pick<Figure, 'body' | 'hands'>, down: number): Figure {
  const joints = zeroJoints();
  joints.armL = [0, 0, 90 - down];
  joints.armR = [0, 0, 90 - down];
  joints.thighL = [0, 0, 7];
  joints.thighR = [0, 0, 7];
  return {
    ...({ id: '', pose: '', x: 0, z: 0, turn: 0, lift: 0, hip: [0, 0], bond: null } as const),
    hip: [0, 0],
    joints,
    hands: f.hands,
    held: {} as Figure['held'],
    body: f.body,
    color: '',
    propColor: '',
  };
}

/** 量身：某個姿勢下，任何一點離身體多遠 */
export class Fitting {
  private readonly parts: { shape: Lathe; inv: Matrix4 }[];
  constructor(
    readonly rig: Rig,
    readonly place: Placement,
    skip?: (j: Joint) => boolean,
  ) {
    this.parts = rig.movers.flatMap((v) => {
      const j = JOINTS[v.bone]!;
      if (skip?.(j)) return [];
      const inv = new Matrix4().compose(place[j].p, place[j].q, new Vector3(1, 1, 1)).invert();
      return [{ shape: v.shape, inv }];
    });
  }
  private readonly v = new Vector3();
  private readonly out = [0, 0, 0, 0];
  distance(x: number, y: number, z: number): number {
    let best = Infinity;
    for (const { shape, inv } of this.parts) {
      this.v.set(x, y, z).applyMatrix4(inv);
      if (latheDistance(shape, this.v.x, this.v.y, this.v.z, this.out))
        best = Math.min(best, this.out[0]!);
    }
    return best;
  }
  /** 從外面往中心走，碰到身體前停下來：這個方向上離中心多遠 */
  reach(x: number, y: number, z: number, dx: number, dz: number, pad: number, most = 60): number {
    for (let r = most; r > 0; r -= 0.5)
      if (this.distance(x + dx * r, y, z + dz * r) < pad) return r + 0.5;
    return 0;
  }
}

/** 家具 → 凸的塊（換成人偶自己的座標） */
export function blocksOf(
  things: readonly Thing[],
  f: Figure | null,
  body?: Placement,
): Block[] {
  const inverse = f ? standing(f).inverse : new Matrix4();
  return things.flatMap((t) => {
    const m = new Matrix4()
      .makeRotationY((t.turn * Math.PI) / 180)
      .scale(new Vector3(t.size / 100, (t.size * t.tall) / 1e4, t.size / 100))
      .setPosition(t.x, t.raise, t.z)
      .premultiply(inverse);
    const blocks = sceneryParts(t.kind).flatMap((p) =>
      splitParts(p.geometry).map((g) => {
        const b = blockOf(g, m);
        g.dispose();
        return b;
      }),
    );
    const from = body && approach(blocks, body);
    return from ? blocks.map((b) => ({ ...b, from })) : blocks;
  });
}
/**
 * 家具從哪裡過來：椅子從背後推過來，桌子、牆從它自己的那一邊過來，裙子才不會被往上掀；躺著的床從下面升上來。
 */
function approach(
  blocks: readonly Block[],
  { hips, chest }: Placement,
): readonly [number, number, number] {
  if (chest.p.clone().sub(hips.p).normalize().y < 0.5) return [0, -110, 0];
  const low = (c: 0 | 2) => Math.min(...blocks.map((b) => b.low[c]));
  const high = (c: 0 | 2) => Math.max(...blocks.map((b) => b.high[c]));
  const under = ([0, 2] as const).every((c) => {
    const v = c ? hips.p.z : hips.p.x;
    return v > low(c) - 4 && v < high(c) + 4;
  });
  const to = under
    ? new Vector3(0, 0, -1).applyQuaternion(hips.q).setY(0)
    : new Vector3((low(0) + high(0)) / 2 - hips.p.x, 0, (low(2) + high(2)) / 2 - hips.p.z);
  to.normalize().multiplyScalar(150);
  return [to.x, 0, to.z];
}
