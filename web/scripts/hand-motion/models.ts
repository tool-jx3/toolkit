/** 機械手：原作（Handcraft，MIT）的模型，只取右手，換成自己的檔案格式。 */
import type { HandMesh } from '../../src/tools/hand-motion/mesh';
import { BONE_COUNT } from '../../src/tools/hand-motion/rig';

const NAMES = [
  'lowerarm',
  'hand',
  ...['index', 'middle', 'ring', 'pinky', 'thumb'].flatMap((f) =>
    [1, 2, 3].map((i) => `${f}_0${i}`),
  ),
];
/** 材質 → 哪一塊：0 外殼、1 關節與內裡、2 掌心與指腹、3 金屬、4 點綴 */
const TONES: Record<string, number> = {
  Porcelain: 0,
  Frost: 0,
  Lining: 1,
  Crease: 1,
  Sole: 2,
  Titanium: 3,
  Bronze: 4,
  Signal: 4,
};

export function robotHand(raw: Uint8Array): HandMesh {
  const view = new DataView(raw.buffer, raw.byteOffset);
  const n = view.getUint32(12, true);
  // biome-ignore lint/suspicious/noExplicitAny: glTF 的 JSON
  const doc: any = JSON.parse(new TextDecoder().decode(raw.subarray(20, 20 + n)));
  const bin = raw.byteOffset + 28 + n;
  const read = (i: number): number[] => {
    const a = doc.accessors[i];
    const b = doc.bufferViews[a.bufferView];
    const T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }[
      a.componentType as 5126
    ]!;
    const w = { SCALAR: 1, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type as 'VEC3']!;
    const at = bin + (b.byteOffset ?? 0) + (a.byteOffset ?? 0);
    return Array.from(
      new T(raw.buffer.slice(at, at + a.count * w * T.BYTES_PER_ELEMENT) as ArrayBuffer),
    );
  };
  // biome-ignore lint/suspicious/noExplicitAny: 同上
  const node = doc.nodes.find((v: any) => v.name === 'Shell_r');
  const joints: number[] = doc.skins[node.skin].joints.map((j: number) =>
    NAMES.indexOf(doc.nodes[j].name.replace(/_r$/, '')),
  );
  const inverse = read(doc.skins[node.skin].inverseBindMatrices);
  /* 模型的座標 → 手掌的座標 */
  const palm = joints.indexOf(1);
  const m = inverse.slice(palm * 16, palm * 16 + 16);
  const out = {
    position: [] as number[],
    normal: [] as number[],
    bone: [] as number[],
    weight: [] as number[],
    tone: [] as number[],
    index: [] as number[],
  };
  for (const p of doc.meshes[node.mesh].primitives) {
    const start = out.position.length / 3;
    const [pos, nor, jo, we, idx] = [
      p.attributes.POSITION,
      p.attributes.NORMAL,
      p.attributes.JOINTS_0,
      p.attributes.WEIGHTS_0,
      p.indices,
    ].map(read) as [number[], number[], number[], number[], number[]];
    const name = doc.materials[p.material].name as string;
    for (let i = 0; i < pos.length; i += 3) {
      const [x, y, z] = [pos[i]!, pos[i + 1]!, pos[i + 2]!];
      const [a, b, c] = [nor[i]!, nor[i + 1]!, nor[i + 2]!];
      for (let r = 0; r < 3; r++) {
        out.position.push((m[r]! * x + m[4 + r]! * y + m[8 + r]! * z + m[12 + r]!) * 1000);
        out.normal.push(m[r]! * a + m[4 + r]! * b + m[8 + r]! * c);
      }
      const v = (i / 3) * 4;
      let rest = 255;
      const list = [0, 1, 2, 3]
        .map((k) => [joints[jo[v + k]!]!, we[v + k]!] as const)
        .sort((s, t) => t[1] - s[1]);
      const sum = list.reduce((s, t) => s + t[1], 0) || 1;
      list.forEach(([b2, k], j) => {
        const u = j === 3 ? rest : Math.min(rest, Math.round((k / sum) * 255));
        out.bone.push(u ? b2 : 0);
        out.weight.push(u);
        rest -= u;
      });
      out.tone.push(TONES[name] ?? 0);
    }
    for (const i of idx) out.index.push(start + i);
  }
  if (out.bone.some((b) => b < 0 || b >= BONE_COUNT)) throw new Error('骨頭對不上');
  return {
    position: Float32Array.from(out.position),
    normal: Float32Array.from(out.normal),
    bone: Uint8Array.from(out.bone),
    weight: Uint8Array.from(out.weight),
    tone: Uint8Array.from(out.tone),
    shade: new Uint8Array(out.tone.length).fill(255),
    index: Uint32Array.from(out.index),
  };
}
