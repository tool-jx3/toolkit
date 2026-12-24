/** 最小的 VRM 1.0 檔：必要的骨頭，每一根掛一個方塊。測讀檔、套動作用，不用收別人的模型 */
const TREE: [string, string | null, [number, number, number]][] = [
  ['hips', null, [0, 0.9, 0]],
  ['spine', 'hips', [0, 0.12, 0]],
  ['chest', 'spine', [0, 0.14, 0]],
  ['neck', 'chest', [0, 0.24, 0]],
  ['head', 'neck', [0, 0.08, 0]],
  ...(['left', 'right'] as const).flatMap((s): [string, string, [number, number, number]][] => {
    const k = s === 'left' ? 1 : -1;
    return [
      [`${s}UpperArm`, 'chest', [0.16 * k, 0.2, 0]],
      [`${s}LowerArm`, `${s}UpperArm`, [0.24 * k, 0, 0]],
      [`${s}Hand`, `${s}LowerArm`, [0.22 * k, 0, 0]],
      [`${s}UpperLeg`, 'hips', [0.09 * k, -0.05, 0]],
      [`${s}LowerLeg`, `${s}UpperLeg`, [0, -0.4, 0]],
      [`${s}Foot`, `${s}LowerLeg`, [0, -0.38, 0]],
    ];
  }),
];

export function tinyVrm(name = '方塊人'): Uint8Array {
  const r = 0.05;
  const corners = [0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => [
    i & 1 ? r : -r,
    i & 2 ? r : -r,
    i & 4 ? r : -r,
  ]);
  const faces = [
    0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6, 0, 1, 4, 1, 5, 4, 2, 6, 3, 3, 6, 7, 0, 4, 2, 2, 4, 6, 1, 3,
    5, 3, 7, 5,
  ];
  const bin = new Uint8Array(96 + 72);
  bin.set(new Uint8Array(new Float32Array(corners).buffer), 0);
  bin.set(new Uint8Array(new Uint16Array(faces).buffer), 96);
  const at = new Map(TREE.map(([b], i) => [b, i]));
  const json = {
    asset: { version: '2.0' },
    extensionsUsed: ['VRMC_vrm'],
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: TREE.map(([bone, , translation]) => {
      const children = TREE.flatMap(([b, up]) => (up === bone ? [at.get(b)!] : []));
      return { name: bone, translation, mesh: 0, ...(children.length ? { children } : null) };
    }),
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1, material: 0 }] }],
    materials: [{ pbrMetallicRoughness: { baseColorFactor: [0.9, 0.2, 0.2, 1] } }],
    accessors: [
      {
        bufferView: 0,
        componentType: 5126,
        count: 8,
        type: 'VEC3',
        min: [-r, -r, -r],
        max: [r, r, r],
      },
      { bufferView: 1, componentType: 5123, count: 36, type: 'SCALAR' },
    ],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: 96 },
      { buffer: 0, byteOffset: 96, byteLength: 72 },
    ],
    buffers: [{ byteLength: bin.length }],
    extensions: {
      VRMC_vrm: {
        specVersion: '1.0',
        meta: {
          name,
          authors: ['測試'],
          licenseUrl: 'https://vrm.dev/licenses/1.0/',
          avatarPermission: 'everyone',
          commercialUsage: 'personalNonProfit',
          creditNotation: 'required',
          allowRedistribution: false,
        },
        humanoid: { humanBones: Object.fromEntries(TREE.map(([b], i) => [b, { node: i }])) },
      },
    },
  };
  const text = new TextEncoder().encode(JSON.stringify(json));
  const head = Math.ceil(text.length / 4) * 4;
  const out = new Uint8Array(12 + 8 + head + 8 + bin.length).fill(0x20);
  const v = new DataView(out.buffer);
  v.setUint32(0, 0x46546c67, true);
  v.setUint32(4, 2, true);
  v.setUint32(8, out.length, true);
  v.setUint32(12, head, true);
  v.setUint32(16, 0x4e4f534a, true);
  out.set(text, 20);
  v.setUint32(20 + head, bin.length, true);
  v.setUint32(24 + head, 0x004e4942, true);
  out.set(bin, 28 + head);
  return out;
}
