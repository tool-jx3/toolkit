/** 讀自己的模型：GLB、VRM、glTF、FBX、OBJ → 一塊一塊的網格，並猜每一塊是頭髮、頭還是別的。用到才載入。 */
import {
  type Color,
  type Material,
  type Mesh,
  type Object3D,
  type SkinnedMesh,
  type Texture,
  Vector3,
} from 'three';
import type { Front } from './solve/head';
import type { RawMesh } from './solve/surface';

export const ROLES = ['hair', 'head', 'skip'] as const;
export type Role = (typeof ROLES)[number];
export interface Part {
  name: string;
  faces: number;
  /** 猜的 */
  role: Role;
  pos: Float32Array;
  idx: Uint32Array;
  /** 貼圖與材質的顏色 */
  color: Float32Array;
}
export interface Loaded {
  parts: Part[];
  /** 檔案寫明的臉朝哪邊 */
  front: Front;
}
export class ModelError extends Error {}

const HAIR =
  /hair|髮|髪|发型|頭毛|bang|fringe|pony|braid|twintail|ahoge|wig|kami|beard|mustache|moustache|鬍|髭|머리카락|헤어/i;
const HEAD = /face|head|body|skin|neck|scalp|顔|頭|臉|脸|身體|身体|肌|体/i;
const SKIP =
  /eye|brow|lash|iris|mouth|teeth|tongue|cloth|dress|shirt|skirt|shoe|accessor|ribbon|band|pin|服|眉|目|口|リボン|外套|鞋/i;
/** 照名稱猜；認不出來回傳 null。材質的名稱比較準（VRoid 的頭髮常常併在身體裡，只有材質寫著 HAIR） */
export function guessRole(...names: string[]): Role | null {
  for (const n of names) {
    if (/_HAIR\b|HairBack/i.test(n) || (HAIR.test(n) && !/hairband|hairpin|hair_?acc/i.test(n)))
      return 'hair';
    if (SKIP.test(n)) return 'skip';
    if (HEAD.test(n)) return 'head';
  }
  return null;
}

const MOST = 1_500_000;
interface Pixels {
  w: number;
  h: number;
  data: Uint8ClampedArray;
}
const cache = new Map<Texture, Pixels | null>();
function pixels(t: Texture | null | undefined): Pixels | null {
  if (!t) return null;
  const hit = cache.get(t);
  if (hit !== undefined) return hit;
  let out: Pixels | null = null;
  const im = t.image as (CanvasImageSource & { width: number; height: number }) | undefined;
  if (im?.width) {
    const k = Math.min(1, 1024 / Math.max(im.width, im.height));
    const [w, h] = [Math.max(1, Math.round(im.width * k)), Math.max(1, Math.round(im.height * k))];
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    if (g) {
      g.drawImage(im, 0, 0, w, h);
      out = { w, h, data: g.getImageData(0, 0, w, h).data };
    }
  }
  cache.set(t, out);
  return out;
}

const kindOf = (b: Uint8Array): 'glb' | 'gltf' | 'fbx' | 'obj' => {
  const head = new TextDecoder().decode(b.subarray(0, 400));
  if (head.startsWith('glTF')) return 'glb';
  if (/^\s*\{/.test(head)) return 'gltf';
  if (head.startsWith('Kaydara') || /; FBX/.test(head)) return 'fbx';
  return 'obj';
};
async function open(bytes: Uint8Array<ArrayBuffer>): Promise<{ scene: Object3D; front: Front }> {
  const kind = kindOf(bytes);
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  if (kind === 'glb' || kind === 'gltf') {
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    const { MeshoptDecoder } = await import('three/addons/libs/meshopt_decoder.module.js');
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    const g = await loader.parseAsync(buffer, '');
    const used = (g.parser.json.extensionsUsed ?? []) as string[];
    /* VRM 0.x 的臉朝 −z，1.0 朝 +z */
    return {
      scene: g.scene,
      front: used.includes('VRM') ? '-z' : used.includes('VRMC_vrm') ? 'z' : 'auto',
    };
  }
  if (kind === 'fbx') {
    const { FBXLoader } = await import('three/addons/loaders/FBXLoader.js');
    return { scene: new FBXLoader().parse(buffer, ''), front: 'auto' };
  }
  const text = new TextDecoder().decode(bytes);
  if (!/^\s*v\s/m.test(text)) throw new ModelError('bad');
  const { OBJLoader } = await import('three/addons/loaders/OBJLoader.js');
  return { scene: new OBJLoader().parse(text), front: 'auto' };
}

interface Found {
  part: Part;
  /** 名稱認得出來 */
  known: boolean;
}
function partsOf(mesh: Mesh): Found[] {
  const g = mesh.geometry;
  const at = g.getAttribute('position');
  if (!at?.count) return [];
  const uv = g.getAttribute('uv');
  const paint = g.getAttribute('color');
  const mats = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) as (Material & {
    color?: Color;
    map?: Texture | null;
  })[];
  const all = g.index ? g.index.count : at.count;
  const groups =
    mats.length > 1 && g.groups.length ? g.groups : [{ start: 0, count: all, materialIndex: 0 }];
  const v = new Vector3();
  const skinned = (mesh as SkinnedMesh).isSkinnedMesh;
  return groups.flatMap(({ start, count, materialIndex = 0 }) => {
    const m = mats[materialIndex];
    const px = pixels(m?.map);
    const tint = m?.color?.clone().convertLinearToSRGB();
    const to = new Map<number, number>();
    const pos: number[] = [];
    const color: number[] = [];
    const idx: number[] = [];
    const end = Math.min(all, start + count);
    for (let i = start; i < end; i++) {
      const a = g.index ? g.index.getX(i) : i;
      let b = to.get(a);
      if (b === undefined) {
        b = to.size;
        to.set(a, b);
        if (skinned || mesh.morphTargetInfluences?.length) mesh.getVertexPosition(a, v);
        else v.fromBufferAttribute(at, a);
        v.applyMatrix4(mesh.matrixWorld);
        pos.push(v.x, v.y, v.z);
        let c = [1, 1, 1];
        if (px && uv) {
          const wrap = (x: number) => x - Math.floor(x);
          const x = Math.min(px.w - 1, Math.floor(wrap(uv.getX(a)) * px.w));
          const t = wrap(uv.getY(a));
          const y = Math.min(px.h - 1, Math.floor((m?.map?.flipY ? 1 - t : t) * px.h));
          const o = (y * px.w + x) * 4;
          c = [px.data[o]! / 255, px.data[o + 1]! / 255, px.data[o + 2]! / 255];
        } else if (paint) c = [paint.getX(a), paint.getY(a), paint.getZ(a)];
        color.push(c[0]! * (tint?.r ?? 1), c[1]! * (tint?.g ?? 1), c[2]! * (tint?.b ?? 1));
      }
      idx.push(b);
    }
    if (idx.length < 12) return [];
    const [mat, own] = [m?.name ?? '', mesh.name || mesh.parent?.name || ''];
    const role = guessRole(mat, own);
    const part: Part = {
      name: (own && mat && own !== mat ? `${own}・${mat}` : own || mat).slice(0, 80),
      faces: idx.length / 3,
      role: role ?? 'skip',
      pos: Float32Array.from(pos),
      idx: Uint32Array.from(idx),
      color: Float32Array.from(color),
    };
    return [{ part, known: !!role }];
  });
}

export async function readModel(bytes: Uint8Array<ArrayBuffer>): Promise<Loaded> {
  let opened: Awaited<ReturnType<typeof open>>;
  try {
    opened = await open(bytes);
  } catch (e) {
    /* 檔案讀不懂；程式檔載不到的錯照原樣丟 */
    if (/dynamically imported|Failed to fetch|Load failed/i.test((e as Error).message)) throw e;
    throw new ModelError('bad');
  }
  const found: Found[] = [];
  opened.scene.updateMatrixWorld(true);
  opened.scene.traverse((o) => {
    if ((o as Mesh).isMesh) found.push(...partsOf(o as Mesh));
  });
  cache.clear();
  const parts = found.map((f) => f.part);
  if (!parts.length) throw new ModelError('empty');
  if (parts.reduce((n, p) => n + p.faces, 0) > MOST) throw new ModelError('big');
  /* 名稱看不出來：認不出來的都當頭髮；還是沒有就選面最多的那一塊 */
  if (!parts.some((p) => p.role === 'hair'))
    for (const f of found) if (!f.known || found.length === 1) f.part.role = 'hair';
  if (!parts.some((p) => p.role === 'hair'))
    parts.reduce((a, b) => (a.faces >= b.faces ? a : b)).role = 'hair';
  parts.forEach((p, i) => {
    p.name ||= `第 ${i + 1} 塊`;
  });
  return { parts, front: opened.front };
}

export const UPS = ['y', 'z', '-z', '-y'] as const;
export type Up = (typeof UPS)[number];
/** 把指定的那一塊合起來，轉成上面是 +y */
export function mergeParts(
  parts: readonly Part[],
  roles: readonly Role[],
  role: Role,
  up: Up,
): RawMesh | null {
  const list = parts.filter((_, i) => roles[i] === role);
  if (!list.length) return null;
  const pos = new Float32Array(list.reduce((n, p) => n + p.pos.length, 0));
  const color = new Float32Array(pos.length);
  const idx = new Uint32Array(list.reduce((n, p) => n + p.idx.length, 0));
  let v = 0;
  let k = 0;
  for (const p of list) {
    pos.set(p.pos, v);
    color.set(p.color, v);
    for (let i = 0; i < p.idx.length; i++) idx[k + i] = p.idx[i]! + v / 3;
    v += p.pos.length;
    k += p.idx.length;
  }
  if (up !== 'y')
    for (let i = 0; i < pos.length; i += 3) {
      const [y, z] = [pos[i + 1]!, pos[i + 2]!];
      if (up === '-y') {
        pos[i + 1] = -y;
        pos[i + 2] = -z;
      } else {
        const s = up === 'z' ? 1 : -1;
        pos[i + 1] = z * s;
        pos[i + 2] = -y * s;
      }
    }
  return painted(color) ? { pos, idx, color } : { pos, idx };
}
/** 整塊都是同一個灰或白＝檔案裡沒有顏色 */
function painted(c: Float32Array): boolean {
  for (let i = 0; i < c.length; i++) if (Math.abs(c[i]! - c[0]!) > 0.02) return true;
  return false;
}
