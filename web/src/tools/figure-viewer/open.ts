/** 讀 VRM、GLB、FBX、BVH（規格 3.7）。這個檔案要用 import() 載入 */
import { type AnimationClip, type Group, type Object3D, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { isPlain, kindOfFile } from './kinds';
import { ModelBody } from './modelBody';
import { isHuman } from './rig';

export class OpenError extends Error {}

const baseName = (name: string): string => name.replace(/^.*[/\\]/, '').replace(/\.\w+$/, '');

async function gltf(bytes: ArrayBuffer) {
  return new GLTFLoader().parseAsync(bytes, '');
}
/** VRMA 自己寫了哪個節點是哪根骨頭 */
async function vrmaBones(
  g: Awaited<ReturnType<typeof gltf>>,
): Promise<Map<string, Object3D> | null> {
  const json = g.parser.json as {
    extensions?: {
      VRMC_vrm_animation?: { humanoid?: { humanBones?: Record<string, { node: number }> } };
    };
  };
  const list = json.extensions?.VRMC_vrm_animation?.humanoid?.humanBones;
  if (!list) return null;
  const out = new Map<string, Object3D>();
  for (const [bone, { node }] of Object.entries(list))
    out.set(bone, (await g.parser.getDependency('node', node)) as Object3D);
  return out;
}

export async function readModel(bytes: ArrayBuffer, name: string): Promise<ModelBody> {
  const kind = kindOfFile(name);
  const label = baseName(name);
  try {
    if (kind === 'vrm') {
      const { readVrm } = await import('@/tools/motion-capture/vrm');
      const who = await readVrm(bytes);
      return new ModelBody(
        'vrm',
        who.vrm.meta.metaVersion === '0'
          ? (who.vrm.meta.title ?? label)
          : who.vrm.meta.name || label,
        who.vrm.scene,
        [],
        who,
      );
    }
    if (kind === 'fbx') {
      const { FBXLoader } = await import('three/addons/loaders/FBXLoader.js');
      const g: Group = new FBXLoader().parse(bytes, '');
      return new ModelBody('fbx', label, g, clipsOf(g.animations));
    }
    if (kind === 'bvh') {
      const { BVHLoader } = await import('three/addons/loaders/BVHLoader.js');
      const { skeleton, clip } = new BVHLoader().parse(new TextDecoder().decode(bytes));
      const root = skeleton.bones[0]!;
      /* BVH 的動作寫的是離地多高，骨架自己卻常常把臀放在原點：先讓腳踩在 0 的高度 */
      root.updateMatrixWorld(true);
      const at = new Vector3();
      const low = Math.min(...skeleton.bones.map((b) => b.getWorldPosition(at).y));
      root.position.y -= low;
      return new ModelBody('fbx', label, root, clipsOf([clip]));
    }
    if (isPlain(kind)) {
      const { toGlb } = await import('@/tools/sheet-model/reader');
      const glb = await toGlb(new File([bytes], name));
      const { scene } = await gltf(glb.slice().buffer);
      return new ModelBody('glb', label, scene);
    }
    const g = await gltf(bytes);
    /* VRM 只是改了副檔名的 GLB */
    if (kind === 'glb' && /VRM/.test(Object.keys(g.parser.json.extensions ?? {}).join()))
      if (!g.parser.json.extensions.VRMC_vrm_animation) return readModel(bytes, `${label}.vrm`);
    return new ModelBody('glb', label, g.scene, clipsOf(g.animations), null, await vrmaBones(g));
  } catch (e) {
    throw new OpenError((e as Error).message);
  }
}
const clipsOf = (l: readonly AnimationClip[]): AnimationClip[] =>
  l.filter((c) => c.duration > 0 && c.tracks.length > 0);

/** 動作檔：要有認得出來的骨架，也要有會動的內容 */
export async function readMotion(bytes: ArrayBuffer, name: string): Promise<ModelBody> {
  const b = await readModel(bytes, name);
  if (!isHuman(b.human) || !b.clips.length) {
    b.dispose();
    throw new OpenError(b.clips.length ? 'no human' : 'no motion');
  }
  return b;
}
