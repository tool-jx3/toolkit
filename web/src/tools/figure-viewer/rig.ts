/**
 * 把動作套到任何一種人的骨架上（規格 3.5）。純計算。
 *
 * 動作一律用「T 字站姿、每一節的座標軸都和地面平行」的世界方向表示（影片動作捕捉的 VRM 標準骨架）。
 * 每個模型的站姿不一樣（DAZ 的手斜斜放下、Mixamo 是 T 字），先算出「從它的站姿轉到 T 字」要轉多少（fix），
 * 之後 骨頭的方向＝動作的方向 × fix × 原本的方向。
 */
import { type Object3D, Quaternion, Vector3 } from 'three';
import { BONES, type HumanPose, parentIn, type Rest } from '@/tools/motion-capture/humanoid';
import type { Body } from './body';

/** 每根骨頭朝哪邊（T 字是沒有轉）；hips＝骨盆的位置（公尺） */
export interface Pose {
  world: Map<string, Quaternion>;
  hips: Vector3;
}
export interface Rig {
  body: Body;
  /** 轉成 T 字之後每根骨頭在哪裡（公尺） */
  rest: Rest;
  /** 原本的站姿每根骨頭在哪裡 */
  stand: Rest;
  fix: Map<string, Quaternion>;
  /** 原本朝哪邊 */
  home: Map<string, Quaternion>;
  /** 每一節伸出去的方向（原本的站姿） */
  along: Map<string, Vector3>;
}

const NEXT: Record<string, string> = {
  UpperArm: 'LowerArm',
  LowerArm: 'Hand',
  Hand: 'MiddleProximal',
  UpperLeg: 'LowerLeg',
  LowerLeg: 'Foot',
  IndexProximal: 'IndexIntermediate',
  IndexIntermediate: 'IndexDistal',
  MiddleProximal: 'MiddleIntermediate',
  MiddleIntermediate: 'MiddleDistal',
  RingProximal: 'RingIntermediate',
  RingIntermediate: 'RingDistal',
  LittleProximal: 'LittleIntermediate',
  LittleIntermediate: 'LittleDistal',
};
const CORE = [
  'hips',
  'spine',
  'head',
  'leftUpperArm',
  'leftLowerArm',
  'leftHand',
  'rightUpperArm',
  'rightLowerArm',
  'rightHand',
  'leftUpperLeg',
  'leftLowerLeg',
  'leftFoot',
  'rightUpperLeg',
  'rightLowerLeg',
  'rightFoot',
];
export const isHuman = (has: { has(bone: string): boolean }): boolean =>
  CORE.every((b) => has.has(b));

/** 讀出骨架；手腳不齊（動物、道具）是 null。呼叫後節點停在原本的站姿 */
export function makeRig(body: Body): Rig | null {
  if (!isHuman(body.human)) return null;
  body.toRest();
  body.scene.updateMatrixWorld(true);
  const stand = new Map<string, Vector3>();
  const home = new Map<string, Quaternion>();
  for (const bone of BONES) {
    const n = body.human.get(bone);
    if (!n) continue;
    stand.set(bone, n.getWorldPosition(new Vector3()));
    home.set(bone, n.getWorldQuaternion(new Quaternion()));
  }
  const fix = new Map<string, Quaternion>();
  const along = new Map<string, Vector3>();
  for (const bone of stand.keys()) {
    const side = /^(left|right)(.+)$/.exec(bone);
    const p = parentIn(stand, bone);
    const limb = !!side && /Arm|Hand|Leg|Thumb|Index|Middle|Ring|Little/.test(bone);
    /* 肩膀、骨盆不改；從上臂、大腿開始一節一節接著轉 */
    const q = limb && p && !/UpperArm|UpperLeg/.test(bone) ? fix.get(p)!.clone() : new Quaternion();
    const next = side && NEXT[side[2]!];
    const to = next && stand.get(`${side[1]}${next}`);
    const last = p && stand.get(bone)!.clone().sub(stand.get(p)!);
    const dir = to ? to.clone().sub(stand.get(bone)!) : last ? last.clone() : new Vector3(0, 1, 0);
    if (dir.lengthSq() < 1e-10) dir.set(0, 1, 0);
    dir.normalize();
    along.set(bone, dir);
    if (limb && !/Thumb/.test(bone) && (to || !/Hand/.test(bone))) {
      const want = /Leg/.test(bone)
        ? new Vector3(0, -1, 0)
        : new Vector3(side[1] === 'left' ? 1 : -1, 0, 0);
      q.premultiply(new Quaternion().setFromUnitVectors(dir.clone().applyQuaternion(q), want));
    }
    fix.set(bone, q);
  }
  const rest = new Map<string, Vector3>();
  for (const [bone, at] of stand) {
    const p = parentIn(stand, bone);
    rest.set(
      bone,
      p ? at.clone().sub(stand.get(p)!).applyQuaternion(fix.get(p)!).add(rest.get(p)!) : at.clone(),
    );
  }
  /* 腿轉直之後人會變高：整個往上，腳踝離地一樣高 */
  const up =
    ['leftFoot', 'rightFoot'].reduce((s, b) => s + stand.get(b)!.y - rest.get(b)!.y, 0) / 2;
  for (const v of rest.values()) v.y += up;
  return { body, rest, stand, fix, home, along };
}

/** 相對父骨頭的轉法 → 世界方向 */
export function worldPose({ turns, hips }: HumanPose, rest: Rest): Pose {
  const world = new Map<string, Quaternion>();
  for (const bone of BONES) {
    const t = turns.get(bone);
    if (!t) continue;
    const p = parentIn(rest, bone);
    world.set(bone, p && world.has(p) ? world.get(p)!.clone().multiply(t) : t.clone());
  }
  return { world, hips };
}

/** q 拆成「甩過去」×「繞著 axis 扭」 */
export function splitTwist(q: Quaternion, axis: Vector3): { swing: Quaternion; twist: Quaternion } {
  const d = q.x * axis.x + q.y * axis.y + q.z * axis.z;
  const twist = new Quaternion(axis.x * d, axis.y * d, axis.z * d, q.w);
  if (twist.lengthSq() < 1e-12) twist.identity();
  else twist.normalize();
  return { swing: q.clone().multiply(twist.clone().invert()), twist };
}

const v = new Vector3();
/** 照這個樣子擺；沒寫到的骨頭（手指、多出來的）留著現在的角度 */
export function applyPose(rig: Rig, pose: Pose): void {
  const { body, fix, home, along } = rig;
  const bones = new Map([...body.human].map(([bone, n]) => [n, bone]));
  const facing = new Map<Object3D, Quaternion>();
  body.scene.updateMatrixWorld(true);
  const turn = (o: Object3D | null): Quaternion => {
    if (!o) return new Quaternion();
    let q = facing.get(o);
    if (!q) {
      q = o.getWorldQuaternion(new Quaternion());
      facing.set(o, q);
    }
    return q;
  };
  for (const n of body.nodes) {
    const up = turn(n.parent);
    const bone = bones.get(n);
    const w = bone && pose.world.get(bone);
    if (bone && w) {
      const want = w.clone().multiply(fix.get(bone)!).multiply(home.get(bone)!);
      n.quaternion.copy(up).invert().multiply(want);
      const t = body.twist.get(bone);
      if (t) {
        const { swing, twist } = splitTwist(n.quaternion, along.get(bone)!);
        n.quaternion.copy(swing);
        t.quaternion.copy(twist);
      }
    }
    facing.set(n, up.clone().multiply(n.quaternion));
  }
  placeHips(rig, pose.hips);
}
/** 整個人移到骨盆在這裡（世界座標） */
export function placeHips({ body }: Rig, at: Vector3): void {
  const root = body.human.get('hips')!;
  root.parent?.updateMatrixWorld(true);
  root.position.copy(root.parent ? root.parent.worldToLocal(v.copy(at)) : at);
  body.scene.updateMatrixWorld(true);
}
/** 反過來：現在擺成什麼樣子 */
export function readPose({ body, fix, home }: Rig): Pose {
  body.scene.updateMatrixWorld(true);
  const world = new Map<string, Quaternion>();
  for (const [bone, f] of fix) {
    const n = body.twist.get(bone) ?? body.human.get(bone)!;
    world.set(
      bone,
      n
        .getWorldQuaternion(new Quaternion())
        .multiply(home.get(bone)!.clone().invert())
        .multiply(f.clone().invert()),
    );
  }
  return { world, hips: body.human.get('hips')!.getWorldPosition(new Vector3()) };
}
/** 這個樣子每根骨頭在哪裡 */
export function placesOf(rig: Pick<Rig, 'rest'>, { world, hips }: Pose): Map<string, Vector3> {
  const { rest } = rig;
  const out = new Map<string, Vector3>();
  for (const [bone, at] of rest) {
    const p = parentIn(rest, bone);
    out.set(
      bone,
      p
        ? at
            .clone()
            .sub(rest.get(p)!)
            .applyQuaternion(world.get(p) ?? new Quaternion())
            .add(out.get(p)!)
        : hips.clone(),
    );
  }
  return out;
}
