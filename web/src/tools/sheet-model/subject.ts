/** 站在畫面中間的模型：換成同樣的大小與方向、分件、統計（規格 3.4、3.7） */
import {
  Box3,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  Group,
  type Material,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  type SkinnedMesh,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { disposeObject } from '@/core/three';
import type { Canvas } from '@/tools/spin-viewer/pictures';
import { facing, findBones, missingBones, Poser } from './bones';
import type { Draft } from './hull';
import type { Skin } from './pierce';
import type { Opened } from './reader';

export interface PartInfo {
  /** 藏起來時記的名字 */
  key: string;
  name: string;
  faces: number;
}
export interface Health {
  faces: number;
  points: number;
  materials: number;
  textures: number;
  bones: number;
  clips: number;
  /** 原本的高度（檔案的單位） */
  height: number;
  /** 骨頭權重加起來不是 1 的點 */
  badWeights: number;
  /** 沒有方向的點（打光會一塊黑） */
  noNormal: number;
  /** 只連著一個面的邊：模型沒有封起來 */
  openEdges: number;
  /** 認不出來的骨頭；沒有骨架是 null */
  missing: string[] | null;
}
export interface Subject {
  /** 身高 1、腳底 0、臉朝 +z */
  group: Group;
  meshes: { key: string; mesh: Mesh }[];
  parts: PartInfo[];
  health: Health;
  poser: Poser | null;
  dispose(): void;
}

function openEdges(g: BufferGeometry): number {
  const p = g.getAttribute('position');
  const index = g.getIndex();
  if (!p) return 0;
  /* 位置一樣的點當成同一個（貼圖的接縫不算破洞） */
  const ids = new Map<string, number>();
  const id = new Uint32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(5)},${p.getY(i).toFixed(5)},${p.getZ(i).toFixed(5)}`;
    let n = ids.get(k);
    if (n === undefined) {
      n = ids.size;
      ids.set(k, n);
    }
    id[i] = n;
  }
  const edges = new Map<number, number>();
  const n = index ? index.count : p.count;
  const at = (i: number) => id[index ? index.getX(i) : i]!;
  for (let t = 0; t + 2 < n; t += 3) {
    const v = [at(t), at(t + 1), at(t + 2)];
    if (v[0] === v[1] || v[1] === v[2] || v[0] === v[2]) continue;
    for (let e = 0; e < 3; e++) {
      const [a, b] = [v[e]!, v[(e + 1) % 3]!];
      const k = Math.min(a, b) * 2 ** 26 + Math.max(a, b);
      edges.set(k, (edges.get(k) ?? 0) + 1);
    }
  }
  let open = 0;
  for (const c of edges.values()) if (c === 1) open++;
  return open;
}
const listOf = (m: Material | Material[]): Material[] => (Array.isArray(m) ? m : [m]);

export function subjectOf(o: Opened): Subject {
  const group = new Group();
  const turn = new Group();
  group.add(turn);
  turn.add(o.root);
  group.updateMatrixWorld(true);
  const bones = findBones(o.root, o.named);
  const missing = missingBones(bones);
  const jointed = bones.size > 0;
  if (jointed) turn.rotation.y = (facing(bones) * Math.PI) / 180;
  group.updateMatrixWorld(true);

  const meshes: Subject['meshes'] = [];
  const parts: PartInfo[] = [];
  const mats = new Set<Material>();
  const maps = new Set<unknown>();
  const joints = new Set<Object3D>();
  const used = new Map<string, number>();
  const h: Health = {
    faces: 0,
    points: 0,
    materials: 0,
    textures: 0,
    bones: 0,
    clips: o.clips,
    height: 0,
    badWeights: 0,
    noNormal: 0,
    openEdges: 0,
    missing: null,
  };
  o.root.traverse((x) => {
    const m = x as Mesh;
    if (!m.isMesh) return;
    m.frustumCulled = false;
    const g = m.geometry;
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    const faces = Math.floor((g.getIndex()?.count ?? g.getAttribute('position').count) / 3);
    const first = listOf(m.material)[0];
    const base = first?.name || m.name || '沒有名字';
    const n = (used.get(base) ?? 0) + 1;
    used.set(base, n);
    const key = n > 1 ? `${base} (${n})` : base;
    meshes.push({ key, mesh: m });
    parts.push({ key, name: key, faces });
    h.faces += faces;
    h.points += g.getAttribute('position').count;
    for (const v of listOf(m.material)) {
      mats.add(v);
      for (const t of Object.values(v))
        if ((t as { isTexture?: boolean } | null)?.isTexture) maps.add(t);
    }
    const nor = g.getAttribute('normal');
    for (let i = 0; i < nor.count; i++)
      if (nor.getX(i) ** 2 + nor.getY(i) ** 2 + nor.getZ(i) ** 2 < 0.01) h.noNormal++;
    const s = m as SkinnedMesh;
    if (s.isSkinnedMesh) {
      for (const b of s.skeleton.bones) joints.add(b);
      const w = g.getAttribute('skinWeight');
      for (let i = 0; w && i < w.count; i++) {
        const sum = w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i);
        if (Math.abs(sum - 1) > 0.02) h.badWeights++;
      }
      if (s.morphTargetInfluences) s.morphTargetInfluences.fill(0);
    }
    if (h.faces < 400_000) h.openEdges += openEdges(g);
  });
  h.materials = mats.size;
  h.textures = maps.size;
  h.bones = joints.size;
  /* 有的模型一根骨頭掛一個零件，沒有蒙皮，也擺得了姿勢 */
  const rigged = joints.size > 0 || jointed;
  h.missing = rigged ? missing : null;

  const box = new Box3().setFromObject(turn, true);
  const size = box.getSize(new Vector3());
  h.height = size.y;
  const k = size.y > 1e-9 ? 1 / size.y : 1;
  const mid = box.getCenter(new Vector3());
  /* 有骨架的照骨盆置中，拿東西的手才不會讓中心跑掉 */
  const hips = bones.get('hips')?.getWorldPosition(new Vector3());
  turn.scale.multiplyScalar(k);
  turn.position.set(-(hips?.x ?? mid.x) * k, -box.min.y * k, -(hips?.z ?? mid.z) * k);
  group.updateMatrixWorld(true);
  const poser = rigged && !missing.length ? new Poser(bones, group) : null;
  return {
    group,
    meshes,
    parts,
    health: h,
    poser,
    dispose: () => disposeObject(group),
  };
}

/** 捏好的草模 */
export function draftSubject(d: Draft, atlas: Canvas): Subject {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(d.position, 3));
  g.setAttribute('normal', new BufferAttribute(d.normal, 3));
  g.setAttribute('uv', new BufferAttribute(d.uv, 2));
  g.setIndex(new BufferAttribute(d.index, 1));
  const map = new CanvasTexture(atlas);
  map.flipY = false;
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  const material = new MeshBasicMaterial({ map, name: '草模' });
  const mesh = new Mesh(g, material);
  mesh.name = '草模';
  mesh.frustumCulled = false;
  const s = subjectOf({ root: new Group().add(mesh), named: new Map(), clips: 0 });
  /* 草模本來就在對的位置：不要再縮放、置中，才和設定圖對得準 */
  const turn = s.group.children[0]!;
  turn.position.set(0, 0, 0);
  turn.scale.set(1, 1, 1);
  s.group.updateMatrixWorld(true);
  s.health.height = 1;
  return s;
}

const tint = new Color();
/** 一件一個顏色 */
export const partColor = (i: number): string =>
  `#${tint.setHSL((i * 0.381966) % 1, 0.62, 0.5 + 0.12 * (((i * 7) % 3) - 1)).getHexString()}`;

/** 現在的樣子（骨頭帶到的位置），給找穿模用 */
export function skinOf(s: Subject, hidden: ReadonlySet<string>): Skin {
  s.group.updateWorldMatrix(true, true);
  const list = s.meshes.filter((m) => !hidden.has(m.key));
  const points = list.reduce((n, m) => n + m.mesh.geometry.getAttribute('position').count, 0);
  const faces = list.reduce(
    (n, { mesh: { geometry: g } }) => n + (g.getIndex()?.count ?? g.getAttribute('position').count),
    0,
  );
  const out: Skin = {
    position: new Float32Array(points * 3),
    normal: new Float32Array(points * 3),
    index: new Uint32Array(faces),
    facePart: new Uint16Array(Math.floor(faces / 3)),
    pointPart: new Uint16Array(points),
  };
  const v = new Vector3();
  const inv = s.group.matrixWorld.clone().invert();
  let [from, at] = [0, 0];
  for (const { key, mesh } of list) {
    const part = s.parts.findIndex((p) => p.key === key);
    const g = mesh.geometry;
    const n = g.getAttribute('position').count;
    for (let i = 0; i < n; i++) {
      mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld).applyMatrix4(inv);
      out.position.set([v.x, v.y, v.z], (from + i) * 3);
      out.pointPart[from + i] = part;
    }
    const index = g.getIndex();
    const count = index?.count ?? n;
    for (let i = 0; i < count; i++) out.index[at + i] = from + (index ? index.getX(i) : i);
    out.facePart.fill(part, at / 3, (at + count) / 3);
    /* 朝外的方向照擺好的樣子重算；同一個位置的點（貼圖接縫）加在一起 */
    const sum = new Map<string, number[]>();
    const keyOf = (i: number) =>
      `${g.getAttribute('position').getX(i).toFixed(5)},${g.getAttribute('position').getY(i).toFixed(5)},${g.getAttribute('position').getZ(i).toFixed(5)}`;
    const keys = Array.from({ length: n }, (_, i) => keyOf(i));
    const p = out.position;
    for (let t = at; t + 2 < at + count; t += 3) {
      const [a, b, c] = [out.index[t]! * 3, out.index[t + 1]! * 3, out.index[t + 2]! * 3];
      const [ux, uy, uz] = [p[b]! - p[a]!, p[b + 1]! - p[a + 1]!, p[b + 2]! - p[a + 2]!];
      const [wx, wy, wz] = [p[c]! - p[a]!, p[c + 1]! - p[a + 1]!, p[c + 2]! - p[a + 2]!];
      const add = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx];
      for (const q of [a, b, c]) {
        const id = keys[q / 3 - from]!;
        const now = sum.get(id);
        if (now) for (let e = 0; e < 3; e++) now[e]! += add[e]!;
        else sum.set(id, [...add]);
      }
    }
    for (let i = 0; i < n; i++) {
      const q = sum.get(keys[i]!) ?? [0, 1, 0];
      const l = Math.hypot(q[0]!, q[1]!, q[2]!) || 1;
      out.normal.set([q[0]! / l, q[1]! / l, q[2]! / l], (from + i) * 3);
    }
    from += n;
    at += count;
  }
  return out;
}
