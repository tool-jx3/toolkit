/** 手的皮跟著骨頭動（規格 3.4）：雙四元數混合，手腕轉、手指彎到底也不會變細。 */
import { BufferAttribute, BufferGeometry, Quaternion } from 'three';
import type { HandMesh } from './mesh';
import { BIND_JOINTS, BONE_COUNT, type Bone, layBones } from './rig';

/** 每根骨頭 8 個數：旋轉、位移的對偶 */
const DUAL = 8;
const rest = layBones(BIND_JOINTS, new Quaternion());
const inverse = rest.map((b) => {
  const q = b.q.clone().invert();
  return { q, p: b.p.clone().negate().applyQuaternion(q) };
});
const table = new Float64Array(BONE_COUNT * DUAL);
const q = new Quaternion();
function duals(list: readonly Bone[]): void {
  list.forEach((b, i) => {
    q.copy(b.q).multiply(inverse[i]!.q);
    const p = inverse[i]!.p.clone().applyQuaternion(b.q).add(b.p);
    const o = i * DUAL;
    table[o] = q.x;
    table[o + 1] = q.y;
    table[o + 2] = q.z;
    table[o + 3] = q.w;
    table[o + 4] = 0.5 * (p.x * q.w + p.y * q.z - p.z * q.y);
    table[o + 5] = 0.5 * (p.y * q.w + p.z * q.x - p.x * q.z);
    table[o + 6] = 0.5 * (p.z * q.w + p.x * q.y - p.y * q.x);
    table[o + 7] = -0.5 * (p.x * q.x + p.y * q.y + p.z * q.z);
  });
}
/** 一隻手的幾何：右手的寫法、在手掌的座標裡 */
export function handGeometry(m: HandMesh): BufferGeometry {
  const g = new BufferGeometry();
  const n = m.position.length;
  g.setAttribute('position', new BufferAttribute(new Float32Array(n), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(n), 3));
  g.setIndex(new BufferAttribute(m.index, 1));
  return g;
}
/** 照骨頭擺好；plump＝沿著表面胖多少 mm（−2～3） */
export function skin(m: HandMesh, list: readonly Bone[], plump: number, g: BufferGeometry): void {
  duals(list);
  const pos = g.attributes.position!.array as Float32Array;
  const nor = g.attributes.normal!.array as Float32Array;
  const { position, normal, bone, weight } = m;
  const n = position.length / 3;
  const b = new Float64Array(DUAL);
  for (let i = 0; i < n; i++) {
    const w0 = i * 4;
    const first = bone[w0]! * DUAL;
    if (weight[w0] === 255) for (let k = 0; k < DUAL; k++) b[k] = table[first + k]!;
    else {
      b.fill(0);
      for (let j = 0; j < 4; j++) {
        const w = weight[w0 + j]!;
        if (!w) continue;
        const o = bone[w0 + j]! * DUAL;
        /* 同一個方向才混，不然會繞遠路 */
        const same =
          table[o]! * table[first]! +
          table[o + 1]! * table[first + 1]! +
          table[o + 2]! * table[first + 2]! +
          table[o + 3]! * table[first + 3]!;
        const k2 = same < 0 ? -w : w;
        for (let k = 0; k < DUAL; k++) b[k]! += table[o + k]! * k2;
      }
      const s = 1 / Math.hypot(b[0]!, b[1]!, b[2]!, b[3]!);
      for (let k = 0; k < DUAL; k++) b[k]! *= s;
    }
    const [x, y, z, w, dx, dy, dz, dw] = b as unknown as number[];
    const i3 = i * 3;
    const [nx, ny, nz] = [normal[i3]!, normal[i3 + 1]!, normal[i3 + 2]!];
    const [px, py, pz] = [
      position[i3]! + nx * plump,
      position[i3 + 1]! + ny * plump,
      position[i3 + 2]! + nz * plump,
    ];
    let [tx, ty, tz] = [2 * (y! * pz - z! * py), 2 * (z! * px - x! * pz), 2 * (x! * py - y! * px)];
    pos[i3] = px + w! * tx + y! * tz - z! * ty + 2 * (w! * dx! - dw! * x! + y! * dz! - z! * dy!);
    pos[i3 + 1] =
      py + w! * ty + z! * tx - x! * tz + 2 * (w! * dy! - dw! * y! + z! * dx! - x! * dz!);
    pos[i3 + 2] =
      pz + w! * tz + x! * ty - y! * tx + 2 * (w! * dz! - dw! * z! + x! * dy! - y! * dx!);
    tx = 2 * (y! * nz - z! * ny);
    ty = 2 * (z! * nx - x! * nz);
    tz = 2 * (x! * ny - y! * nx);
    nor[i3] = nx + w! * tx + y! * tz - z! * ty;
    nor[i3 + 1] = ny + w! * ty + z! * tx - x! * tz;
    nor[i3 + 2] = nz + w! * tz + x! * ty - y! * tx;
  }
  g.attributes.position!.needsUpdate = true;
  g.attributes.normal!.needsUpdate = true;
  g.boundingSphere = null;
  g.boundingBox = null;
}
