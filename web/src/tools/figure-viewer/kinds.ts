/** 看副檔名認單一檔案的模型與動作 */
export type ModelKind = 'vrm' | 'glb' | 'fbx' | 'bvh' | 'vrma';
export const kindOfFile = (name: string): ModelKind | null => {
  const ext = /\.(\w+)$/.exec(name)?.[1]?.toLowerCase();
  if (ext === 'gltf') return 'glb';
  return ext === 'vrm' || ext === 'glb' || ext === 'fbx' || ext === 'bvh' || ext === 'vrma'
    ? ext
    : null;
};
