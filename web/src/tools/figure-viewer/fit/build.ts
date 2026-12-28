/** 沒有骨架的模型 → 有骨架的（規格 3.10）：先轉正、縮成選的身高，再把網格接到新的骨頭上 */
import {
  Bone,
  type BufferAttribute,
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Matrix3,
  Matrix4,
  type Mesh,
  type Object3D,
  Quaternion,
  Skeleton,
  SkinnedMesh,
  Uint16BufferAttribute,
  Vector3,
} from 'three';
import { BONE_PARENT } from '@/tools/motion-capture/humanoid';
import { boundsOf } from '../modelBody';
import type { P3, Shape } from './grid';
import type { Stand } from './joints';
import type { Weights } from './weigh';

const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
/** 轉正、縮到選的身高、腳底在地上、站在正中間 */
export function standUp(outer: Object3D, { tip, yaw, tall }: Stand): void {
  outer.position.set(0, 0, 0);
  outer.scale.setScalar(1);
  outer.quaternion
    .setFromAxisAngle(Y, (yaw * Math.PI) / 2)
    .multiply(new Quaternion().setFromAxisAngle(X, (tip * Math.PI) / 2));
  const box = boundsOf(outer);
  if (box.isEmpty()) return;
  const k = tall / 100 / Math.max(1e-6, box.max.y - box.min.y);
  const mid = box.getCenter(new Vector3());
  outer.scale.setScalar(k);
  outer.position.set(-mid.x * k, -box.min.y * k, -mid.z * k);
  outer.updateMatrixWorld(true);
}

interface Piece {
  mesh: Mesh;
  /** 在接起來的那一大份裡從第幾點開始 */
  from: number;
  count: number;
}
/** 全部的網格接成一份（公尺、已經站好） */
export function shapeOf(root: Object3D): { shape: Shape; pieces: Piece[] } {
  root.updateMatrixWorld(true);
  const pieces: Piece[] = [];
  let [points, corners] = [0, 0];
  root.traverse((o) => {
    const mesh = o as Mesh;
    const at = mesh.isMesh ? mesh.geometry.getAttribute('position') : null;
    if (!at) return;
    pieces.push({ mesh, from: points, count: at.count });
    points += at.count;
    corners += mesh.geometry.index?.count ?? at.count;
  });
  const position = new Float32Array(points * 3);
  const index = new Uint32Array(corners);
  const v = new Vector3();
  let c = 0;
  for (const { mesh, from, count } of pieces) {
    for (let i = 0; i < count; i++)
      mesh
        .getVertexPosition(i, v)
        .applyMatrix4(mesh.matrixWorld)
        .toArray(position, (from + i) * 3);
    const ix = mesh.geometry.index;
    if (ix) for (let i = 0; i < ix.count; i++) index[c++] = from + ix.getX(i);
    else for (let i = 0; i < count; i++) index[c++] = from + i;
  }
  return { shape: { position, index }, pieces };
}

/** 骨頭在 at 的位置，方向都和地面平行 */
function makeBones(at: ReadonlyMap<string, P3>): { root: Bone; bones: Map<string, Bone> } {
  const bones = new Map<string, Bone>();
  for (const [name, p] of at) {
    const b = new Bone();
    b.name = name;
    const up = BONE_PARENT.get(name);
    const from = up ? at.get(up)! : [0, 0, 0];
    b.position.set(p[0] - from[0]!, p[1] - from[1]!, p[2] - from[2]!);
    if (up) bones.get(up)!.add(b);
    bones.set(name, b);
  }
  return { root: bones.get('hips')!, bones };
}

/** 已經有骨架的模型：每一點跟著哪幾根骨頭，照 shapeOf 的順序 */
export function weightsOf(root: Object3D): Weights {
  const { pieces } = shapeOf(root);
  const first = pieces.find((p) => p.mesh instanceof SkinnedMesh)?.mesh as SkinnedMesh | undefined;
  const count = pieces.reduce((s, p) => s + p.count, 0);
  const skinIndex = new Uint16Array(count * 4);
  const skinWeight = new Float32Array(count * 4);
  for (const { mesh, from, count: n } of pieces) {
    const ix = mesh.geometry.getAttribute('skinIndex');
    const w = mesh.geometry.getAttribute('skinWeight');
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 4; k++) {
        skinIndex[(from + i) * 4 + k] = ix?.getComponent(i, k) ?? 0;
        skinWeight[(from + i) * 4 + k] = w ? w.getComponent(i, k) : +!k;
      }
  }
  return { bones: first?.skeleton.bones.map((b) => b.name) ?? [], skinIndex, skinWeight };
}

/** 接上骨架的新模型；材質、貼圖沿用。已經擺了姿勢的，照現在的樣子固定下來 */
export function skinned(root: Object3D, at: ReadonlyMap<string, P3>, w: Weights): Group {
  const { shape, pieces } = shapeOf(root);
  const out = new Group();
  const { root: hips, bones } = makeBones(at);
  out.add(hips);
  out.updateMatrixWorld(true);
  const list = w.bones.map((b) => bones.get(b)!);
  const skeleton = new Skeleton(list);
  for (const { mesh, from, count } of pieces) {
    const old = mesh.geometry;
    const geo = new BufferGeometry();
    for (const [name, a] of Object.entries(old.attributes))
      if (!/^(position|normal|tangent|skin)/.test(name))
        geo.setAttribute(name, a as BufferAttribute);
    geo.setIndex(old.index);
    for (const g of old.groups) geo.addGroup(g.start, g.count, g.materialIndex);
    geo.setAttribute(
      'position',
      new Float32BufferAttribute(shape.position.slice(from * 3, (from + count) * 3), 3),
    );
    const world = mesh.matrixWorld;
    const turn = new Matrix3().getNormalMatrix(world);
    const v = new Vector3();
    const normal = old.getAttribute('normal');
    if (normal) {
      const n = new Float32Array(count * 3);
      const bent = mesh instanceof SkinnedMesh ? mesh : null;
      for (let i = 0; i < count; i++)
        turned(bent, v.fromBufferAttribute(normal, i), i)
          .applyMatrix3(turn)
          .normalize()
          .toArray(n, i * 3);
      geo.setAttribute('normal', new Float32BufferAttribute(n, 3));
    }
    /* 鏡射過的模型，面的朝向要翻回來 */
    if (world.determinant() < 0) flip(geo);
    if (!normal) geo.computeVertexNormals();
    /* 表情的位移：跟著一起轉、一起縮 */
    const linear = new Matrix3().setFromMatrix4(world);
    for (const [name, sets] of Object.entries(old.morphAttributes)) {
      if (name !== 'position' || !sets) continue;
      geo.morphTargetsRelative = true;
      geo.morphAttributes.position = sets.map((m) => {
        const a = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) {
          v.fromBufferAttribute(m, i);
          if (!old.morphTargetsRelative)
            v.sub(new Vector3().fromBufferAttribute(old.getAttribute('position'), i));
          v.applyMatrix3(linear).toArray(a, i * 3);
        }
        const moved = new Float32BufferAttribute(a, 3);
        moved.name = m.name;
        return moved;
      });
    }
    geo.setAttribute(
      'skinIndex',
      new Uint16BufferAttribute(w.skinIndex.slice(from * 4, (from + count) * 4), 4),
    );
    geo.setAttribute(
      'skinWeight',
      new Float32BufferAttribute(w.skinWeight.slice(from * 4, (from + count) * 4), 4),
    );
    const s = new SkinnedMesh(geo, mesh.material);
    s.name = mesh.name || mesh.parent?.name || '';
    if (mesh.morphTargetDictionary) {
      s.morphTargetDictionary = { ...mesh.morphTargetDictionary };
      s.morphTargetInfluences = [...(mesh.morphTargetInfluences ?? [])];
    }
    out.add(s);
    s.bind(skeleton, new Matrix4());
  }
  return out;
}
const from = new Vector3();
/** 骨頭彎了，表面的朝向也要跟著轉 */
function turned(mesh: SkinnedMesh | null, n: Vector3, i: number): Vector3 {
  if (!mesh) return n;
  from.fromBufferAttribute(mesh.geometry.getAttribute('position') as BufferAttribute, i);
  n.multiplyScalar(0.01).add(from);
  mesh.applyBoneTransform(i, n);
  mesh.applyBoneTransform(i, from);
  return n.sub(from).normalize();
}
function flip(geo: BufferGeometry): void {
  const n = geo.index?.count ?? geo.getAttribute('position').count;
  const ix = Array.from({ length: n }, (_, i) => geo.index?.getX(i) ?? i);
  for (let i = 0; i + 2 < n; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2]!, ix[i + 1]!];
  geo.setIndex(ix);
}
