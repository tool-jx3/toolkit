/** 身體的皮跟著骨頭動（規格 3.3）：手臂轉的時候用雙四元數混，其他照比重平均；法線每次重算。長度公分。 */
import { BufferAttribute, BufferGeometry, Quaternion, Vector3 } from 'three';
import { type Body, JOINT_COUNT, PULLS, type Skin } from './codec';
import type { Pose } from './pose';

const MATRIX = 12;
const DUAL = 8;
const matrices = new Float64Array(JOINT_COUNT * MATRIX);
const duals = new Float64Array(JOINT_COUNT * DUAL);

/** 每根骨頭：把站直時的點搬過去的旋轉與位移 */
function carry(pose: Pose, skin: Skin): void {
  for (let j = 0; j < JOINT_COUNT; j++) {
    const grip = skin.grips.find((g) => g.joint === j);
    let q = pose.q[j]!;
    let p = pose.p[j]!;
    if (grip) {
      q = q.clone().multiply(new Quaternion(...grip.q).invert());
      p = p.clone().sub(new Vector3(...grip.p).applyQuaternion(q));
    }
    const { x, y, z, w } = q;
    matrices.set(
      [
        1 - 2 * (y * y + z * z),
        2 * (x * y - z * w),
        2 * (x * z + y * w),
        p.x,
        2 * (x * y + z * w),
        1 - 2 * (x * x + z * z),
        2 * (y * z - x * w),
        p.y,
        2 * (x * z - y * w),
        2 * (y * z + x * w),
        1 - 2 * (x * x + y * y),
        p.z,
      ],
      j * MATRIX,
    );
    duals.set(
      [
        x,
        y,
        z,
        w,
        0.5 * (p.x * w + p.y * z - p.z * y),
        0.5 * (p.y * w + p.z * x - p.x * z),
        0.5 * (p.z * w + p.x * y - p.y * x),
        -0.5 * (p.x * x + p.y * y + p.z * z),
      ],
      j * DUAL,
    );
  }
}

/** 哪些點用雙四元數：碰到手臂、而且跟著兩根以上的骨頭 */
const twisty = new WeakMap<Skin, Uint8Array>();
function twistOf(skin: Skin, joints: readonly string[]): Uint8Array {
  let out = twisty.get(skin);
  if (out) return out;
  const arm = joints.map((n) => /^(upper|fore)/.test(n));
  const n = skin.rest.length / 3;
  out = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    let pulls = 0;
    let any = false;
    for (let k = i * PULLS; k < (i + 1) * PULLS; k++)
      if (skin.weight[k]) {
        pulls++;
        any ||= arm[skin.bone[k]!]!;
      }
    out[i] = any && pulls > 1 ? 1 : 0;
  }
  twisty.set(skin, out);
  return out;
}

/* ---------- 腿的粗細 ---------- */

/** 大腿、小腿各自往骨頭的軸靠近或遠離；腳掌與骨盆不變，中間照比重接起來 */
export function sizedLegs(
  skin: Skin,
  size: number,
  joints: readonly string[],
  pivots: readonly Vector3[],
): Skin {
  const parts = (['L', 'R'] as const).flatMap((side) => {
    const at = (name: string) => joints.indexOf(name + side);
    const [thigh, shin, foot] = [at('thigh'), at('shin'), at('foot')];
    return [
      { bone: thigh, a: pivots[thigh]!, b: pivots[shin]! },
      { bone: shin, a: pivots[shin]!, b: pivots[foot]! },
    ];
  });
  const { bone, weight } = skin;
  const rest = Float32Array.from(skin.rest);
  const p = new Vector3();
  const near = new Vector3();
  const move = new Vector3();
  for (let i = 0, n = rest.length / 3; i < n; i++) {
    p.fromArray(skin.rest, i * 3);
    move.set(0, 0, 0);
    for (let k = i * PULLS; k < (i + 1) * PULLS; k++) {
      const part = weight[k] ? parts.find((v) => v.bone === bone[k]) : undefined;
      if (!part) continue;
      near.copy(part.b).sub(part.a);
      const t = near.dot(p.clone().sub(part.a)) / near.lengthSq();
      near.multiplyScalar(t).add(part.a);
      move.addScaledVector(near.sub(p), weight[k]! / 255);
    }
    p.addScaledVector(move, 1 - size).toArray(rest, i * 3);
  }
  return { ...skin, rest };
}

/** 皮上每一點現在在哪裡 */
export function bend(skin: Skin, pose: Pose, joints: readonly string[], out: Float32Array): void {
  carry(pose, skin);
  const twist = twistOf(skin, joints);
  const { rest, bone, weight } = skin;
  const m = new Float64Array(MATRIX);
  const b = new Float64Array(DUAL);
  for (let i = 0, n = rest.length / 3; i < n; i++) {
    const x = rest[i * 3]!;
    const y = rest[i * 3 + 1]!;
    const z = rest[i * 3 + 2]!;
    const from = i * PULLS;
    if (!twist[i]) {
      m.fill(0);
      for (let k = from; k < from + PULLS; k++) {
        const w = weight[k]! / 255;
        if (!w) continue;
        const o = bone[k]! * MATRIX;
        for (let c = 0; c < MATRIX; c++) m[c]! += matrices[o + c]! * w;
      }
      for (let r = 0; r < 3; r++)
        out[i * 3 + r] = m[r * 4]! * x + m[r * 4 + 1]! * y + m[r * 4 + 2]! * z + m[r * 4 + 3]!;
      continue;
    }
    b.fill(0);
    let first = -1;
    for (let k = from; k < from + PULLS; k++) {
      let w = weight[k]! / 255;
      if (!w) continue;
      const o = bone[k]! * DUAL;
      if (first < 0) first = o;
      let dot = 0;
      for (let c = 0; c < 4; c++) dot += duals[o + c]! * duals[first + c]!;
      if (dot < 0) w = -w;
      for (let c = 0; c < DUAL; c++) b[c]! += duals[o + c]! * w;
    }
    const s = 1 / Math.hypot(b[0]!, b[1]!, b[2]!, b[3]!);
    const [qx, qy, qz, qw, dx, dy, dz, dw] = b as unknown as number[];
    const ux = 2 * (qy! * z - qz! * y);
    const uy = 2 * (qz! * x - qx! * z);
    const uz = 2 * (qx! * y - qy! * x);
    const k = s * s;
    out[i * 3] =
      x +
      k * (qw! * ux + qy! * uz - qz! * uy + 2 * (qw! * dx! - dw! * qx! + qy! * dz! - qz! * dy!));
    out[i * 3 + 1] =
      y +
      k * (qw! * uy + qz! * ux - qx! * uz + 2 * (qw! * dy! - dw! * qy! + qz! * dx! - qx! * dz!));
    out[i * 3 + 2] =
      z +
      k * (qw! * uz + qx! * uy - qy! * ux + 2 * (qw! * dz! - dw! * qz! + qx! * dy! - qy! * dx!));
  }
}

export function bodyGeometry(body: Body): BufferGeometry {
  const g = new BufferGeometry();
  const n = body.drawn;
  g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  g.setAttribute('uv', new BufferAttribute(body.uv, 2));
  g.setAttribute('part', new BufferAttribute(new Float32Array(n).fill(1), 1));
  g.setIndex(new BufferAttribute(body.index, 1));
  return g;
}

/** 照骨架擺好整個身體 */
export function dress(
  body: Body,
  skin: Skin,
  pose: Pose,
  joints: readonly string[],
  g: BufferGeometry,
): void {
  const spots = new Float32Array(body.points * 3);
  bend(skin, pose, joints, spots);
  const normal = new Float32Array(body.points * 3);
  const { index, weld } = body;
  for (let i = 0; i < index.length; i += 3) {
    const a = weld[index[i]!]! * 3;
    const b = weld[index[i + 1]!]! * 3;
    const c = weld[index[i + 2]!]! * 3;
    const ux = spots[b]! - spots[a]!;
    const uy = spots[b + 1]! - spots[a + 1]!;
    const uz = spots[b + 2]! - spots[a + 2]!;
    const vx = spots[c]! - spots[a]!;
    const vy = spots[c + 1]! - spots[a + 1]!;
    const vz = spots[c + 2]! - spots[a + 2]!;
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    for (const o of [a, b, c]) {
      normal[o]! += nx;
      normal[o + 1]! += ny;
      normal[o + 2]! += nz;
    }
  }
  for (let i = 0; i < normal.length; i += 3) {
    const k = 1 / (Math.hypot(normal[i]!, normal[i + 1]!, normal[i + 2]!) || 1);
    normal[i]! *= k;
    normal[i + 1]! *= k;
    normal[i + 2]! *= k;
  }
  const pos = g.attributes.position!;
  const nor = g.attributes.normal!;
  for (let i = 0; i < body.drawn; i++) {
    const o = weld[i]! * 3;
    pos.setXYZ(i, spots[o]!, spots[o + 1]!, spots[o + 2]!);
    nor.setXYZ(i, normal[o]!, normal[o + 1]!, normal[o + 2]!);
  }
  pos.needsUpdate = true;
  nor.needsUpdate = true;
  g.boundingBox = null;
  g.boundingSphere = null;
}
