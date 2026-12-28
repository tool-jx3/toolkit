/** 看副檔名認單一檔案的模型與動作 */
export type ModelKind = 'vrm' | 'glb' | 'fbx' | 'obj' | 'stl' | 'ply' | 'bvh' | 'vrma';
const KINDS: readonly string[] = ['vrm', 'glb', 'fbx', 'obj', 'stl', 'ply', 'bvh', 'vrma'];
export const kindOfFile = (name: string): ModelKind | null => {
  const ext = /\.(\w+)$/.exec(name)?.[1]?.toLowerCase() ?? '';
  if (ext === 'gltf') return 'glb';
  return KINDS.includes(ext) ? (ext as ModelKind) : null;
};
/** 只有形狀、不會有骨架的檔案 */
export const isPlain = (k: ModelKind | null): boolean => k === 'obj' || k === 'stl' || k === 'ply';
/** 角色可以放的檔案 */
export const MODEL_ACCEPT = '.vrm,.glb,.gltf,.fbx,.obj,.stl,.ply';
