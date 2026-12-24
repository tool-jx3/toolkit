/** 讀 3D 檔（規格 3.4）：GLB、VRM 直接讀；glTF、FBX、OBJ、STL、PLY 先換成 GLB 再收進資產庫 */
import {
  Box3,
  type BufferGeometry,
  Group,
  type LoadingManager,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  Vector3,
} from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { type GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { exportGlb, parseGlb } from '@/core/three';

export const ACCEPT = '.glb,.vrm,.gltf,.fbx,.obj,.stl,.ply';
export class ModelFileError extends Error {}

const loader = (): GLTFLoader => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const NOT_YET: Record<string, string> = {
  KHR_draco_mesh_compression:
    '這個檔案用 Draco 壓縮過，這裡讀不了。請在 Blender 匯出時關掉「Compression」。',
  KHR_texture_basisu: '這個檔案的貼圖是 KTX2 格式，這裡讀不了。請換成 PNG 或 JPG 的貼圖再匯出。',
};
export interface Opened {
  root: Object3D;
  /** VRM 檔自己寫好的骨頭 */
  named: Map<string, Object3D>;
  clips: number;
}
type Humanoid = Record<string, { node?: number }> | { bone?: string; node?: number }[] | undefined;
function vrmNodes(json: Record<string, unknown>): Map<number, string> {
  const ext = json.extensions as
    | Record<string, { humanoid?: { humanBones?: Humanoid } }>
    | undefined;
  const list = (ext?.VRMC_vrm ?? ext?.VRM)?.humanoid?.humanBones;
  const out = new Map<number, string>();
  if (Array.isArray(list)) {
    /* 舊版的大拇指從 Proximal 開始 */
    const old: Record<string, string> = {
      ThumbProximal: 'ThumbMetacarpal',
      ThumbIntermediate: 'ThumbProximal',
    };
    for (const b of list)
      if (b.bone && typeof b.node === 'number')
        out.set(
          b.node,
          b.bone.replace(/Thumb(Proximal|Intermediate)$/, (s) => old[s] ?? s),
        );
  } else
    for (const [k, v] of Object.entries(list ?? {}))
      if (typeof v?.node === 'number') out.set(v.node, k);
  return out;
}
export async function openGlb(bytes: Uint8Array): Promise<Opened> {
  let json: Record<string, unknown>;
  try {
    json = parseGlb(bytes).json;
  } catch {
    throw new ModelFileError('這不是 GLB 或 VRM 檔，或檔案不完整。');
  }
  for (const e of (json.extensionsRequired as string[] | undefined) ?? [])
    if (NOT_YET[e]) throw new ModelFileError(NOT_YET[e]);
  let gltf: GLTF;
  try {
    gltf = await loader().parseAsync(bytes.slice().buffer, '');
  } catch (e) {
    throw new ModelFileError(`讀不了這個模型（${(e as Error).message.slice(0, 80)}）。`);
  }
  const nodes = vrmNodes(json);
  const named = new Map<string, Object3D>();
  if (nodes.size)
    gltf.parser.associations.forEach((v, o) => {
      const name = v && 'nodes' in v ? nodes.get(v.nodes as number) : undefined;
      if (name && (o as Object3D).isObject3D) named.set(name, o as Object3D);
    });
  return { root: gltf.scene, named, clips: gltf.animations.length };
}
const meshOf = (g: BufferGeometry): Object3D => {
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  const color = !!g.getAttribute('color');
  return new Group().add(
    new Mesh(
      g,
      new MeshStandardMaterial({
        color: color ? 0xffffff : 0xc9c4bd,
        vertexColors: color,
        roughness: 0.85,
      }),
    ),
  );
};
/** 這幾種檔沒有寫哪邊是上面，3D 軟體常常存成 z 朝上：躺著的人立起來（人的前後一定比身高短） */
function stand(root: Object3D): Object3D {
  const size = new Box3().setFromObject(root).getSize(new Vector3());
  if (size.z > size.y * 1.3) root.rotation.x = -Math.PI / 2;
  return new Group().add(root);
}
/** 使用者放進來的檔 → GLB 的位元組 */
export async function toGlb(file: File): Promise<Uint8Array> {
  const ext = /\.([a-z0-9]+)$/i.exec(file.name)?.[1]?.toLowerCase() ?? '';
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  if (ext === 'glb' || ext === 'vrm') {
    /* 先確定讀得了，讀不了就不要換掉現在的模型 */
    await openGlb(bytes);
    return bytes;
  }
  if (ext === 'blend')
    throw new ModelFileError(
      '.blend 只有 Blender 讀得懂。請在 Blender 用「檔案 → 匯出 → glTF 2.0」存成 .glb 再放進來。',
    );
  let root: Object3D;
  try {
    if (ext === 'gltf') {
      const text = new TextDecoder().decode(bytes);
      if (/"uri"\s*:\s*"(?!data:)/.test(text))
        throw new ModelFileError(
          '這個 .gltf 的貼圖或資料在另外的檔案裡。請改存成 .glb（全部裝在一個檔案）。',
        );
      root = (await loader().parseAsync(text, '')).scene;
    } else if (ext === 'fbx') {
      const { FBXLoader } = await import('three/addons/loaders/FBXLoader.js');
      root = new FBXLoader(undefined as unknown as LoadingManager).parse(buffer, '');
    } else if (ext === 'obj') {
      const { OBJLoader } = await import('three/addons/loaders/OBJLoader.js');
      root = stand(new OBJLoader().parse(new TextDecoder().decode(bytes)));
    } else if (ext === 'stl') {
      const { STLLoader } = await import('three/addons/loaders/STLLoader.js');
      root = stand(meshOf(new STLLoader().parse(buffer)));
    } else if (ext === 'ply') {
      const { PLYLoader } = await import('three/addons/loaders/PLYLoader.js');
      root = stand(meshOf(new PLYLoader().parse(buffer)));
    } else throw new ModelFileError('可以放 GLB、VRM、glTF、FBX、OBJ、STL、PLY。');
    return await exportGlb(root, { onlyVisible: false });
  } catch (e) {
    if (e instanceof ModelFileError) throw e;
    throw new ModelFileError(`讀不了「${file.name}」：${(e as Error).message.slice(0, 80)}`);
  }
}
