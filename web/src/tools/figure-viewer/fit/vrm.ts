/** GLB → VRM 1.0（規格 3.10）：在檔頭寫上哪個節點是哪根骨頭、能不能轉用。純計算 */
import { parseGlb } from '@/core/three/glbInfo';

export interface VrmInfo {
  name: string;
  author: string;
}
const pad = (n: number): number => (4 - (n % 4)) % 4;

/** bones：有哪些骨頭（節點的名字就是 VRM 標準骨架的名字） */
export function toVrm(glb: Uint8Array, bones: readonly string[], info: VrmInfo): Uint8Array {
  const { json, binLength } = parseGlb(glb);
  const doc = json as unknown as {
    nodes: { name?: string }[];
    extensions?: Record<string, unknown>;
    extensionsUsed?: string[];
  };
  const at = new Map(doc.nodes.map((n, i) => [n.name ?? '', i]));
  doc.extensionsUsed = [...new Set([...(doc.extensionsUsed ?? []), 'VRMC_vrm'])];
  doc.extensions = {
    ...doc.extensions,
    VRMC_vrm: {
      specVersion: '1.0',
      meta: {
        name: info.name,
        version: '1.0',
        authors: [info.author.trim() || '（沒有填寫）'],
        licenseUrl: 'https://vrm.dev/licenses/1.0/',
        /* 模型是使用者自己拿來的，不知道原本的條款：一律寫最嚴的 */
        avatarPermission: 'onlyAuthor',
        allowExcessivelyViolentUsage: false,
        allowExcessivelySexualUsage: false,
        commercialUsage: 'personalNonProfit',
        allowPoliticalOrReligiousUsage: false,
        allowAntisocialOrHateUsage: false,
        creditNotation: 'required',
        allowRedistribution: false,
        modification: 'prohibited',
      },
      humanoid: {
        humanBones: Object.fromEntries(
          bones.flatMap((b) => (at.has(b) ? [[b, { node: at.get(b)! }]] : [])),
        ),
      },
    },
  };
  const text = new TextEncoder().encode(JSON.stringify(doc));
  const long = text.length + pad(text.length);
  const bin = glb.subarray(glb.length - binLength - 8);
  const out = new Uint8Array(20 + long + (binLength ? bin.length : 0));
  const view = new DataView(out.buffer);
  view.setUint32(0, 0x46546c67, true);
  view.setUint32(4, 2, true);
  view.setUint32(8, out.length, true);
  view.setUint32(12, long, true);
  view.setUint32(16, 0x4e4f534a, true);
  out.fill(0x20, 20, 20 + long);
  out.set(text, 20);
  if (binLength) out.set(bin, 20 + long);
  return out;
}
