/**
 * 自己做的一份最小的 DAZ 素材（不是任何商品的檔案）：一個用管子接成的人、一件上衣、一頂帽子、
 * 姿勢檔、材質檔。照 DAZ 公開的格式說明寫，骨頭的名字與站姿和 Genesis 8 一樣，用來測試「3D 角色檢視器」。
 */
import { crc32, deflateSync } from 'node:zlib';
import { gzipSync, strToU8, zipSync } from 'fflate';

type V3 = [number, number, number];
const xyz = (v: V3) =>
  (['x', 'y', 'z'] as const).map((id, i) => ({ id, type: 'float', name: id, value: v[i] }));

/** 單一顏色的 PNG */
function solidPng(size: number, rgba: readonly number[]): Uint8Array {
  const chunk = (type: string, data: Uint8Array) => {
    const out = Buffer.alloc(12 + data.length);
    out.writeUInt32BE(data.length, 0);
    out.write(type, 4, 'latin1');
    out.set(data, 8);
    out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0);
  head.writeUInt32BE(size, 4);
  head.set([8, 6, 0, 0, 0], 8);
  const row = [0, ...Array.from({ length: size }, () => rgba).flat()];
  return Uint8Array.from(
    Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk('IHDR', head),
      chunk('IDAT', deflateSync(Buffer.from(Array.from({ length: size }, () => row).flat()))),
      chunk('IEND', new Uint8Array()),
    ]),
  );
}

/** 名字、父節點、位置（公分）、座標軸 */
const HALF: [string, string, V3, V3][] = [
  ['Collar', 'chestUpper', [3, 145, -2], [0, 0, 0]],
  ['ShldrBend', '*Collar', [14, 143, -3], [0, 0, -45]],
  ['ShldrTwist', '*ShldrBend', [23, 134, -3], [0, 0, -45]],
  ['ForearmBend', '*ShldrTwist', [33, 124, -3], [0, 0, -45]],
  ['ForearmTwist', '*ForearmBend', [41, 116, -2], [0, 0, -45]],
  ['Hand', '*ForearmTwist', [50, 107, -1], [0, 0, -45]],
  ['Mid1', '*Hand', [56, 101, -1], [0, 0, -45]],
  ['ThighBend', 'pelvis', [8, 96, 0], [0, 0, 0]],
  ['ThighTwist', '*ThighBend', [9, 75, 0], [0, 0, 0]],
  ['Shin', '*ThighTwist', [10, 52, 0], [0, 0, 0]],
  ['Foot', '*Shin', [11, 8, -2], [0, 0, 0]],
  ['Toe', '*Foot', [12, 2, 8], [0, 0, 0]],
];
const CENTER: [string, string | null, V3, V3][] = [
  ['Test8', null, [0, 0, 0], [0, 0, 0]],
  ['hip', 'Test8', [0, 105, 0], [0, 0, 0]],
  ['pelvis', 'hip', [0, 103, 0], [0, 0, 0]],
  ['abdomenLower', 'hip', [0, 106, 0], [0, 0, 0]],
  ['abdomenUpper', 'abdomenLower', [0, 115, 0], [0, 0, 0]],
  ['chestLower', 'abdomenUpper', [0, 124, 0], [0, 0, 0]],
  ['chestUpper', 'chestLower', [0, 137, -1], [0, 0, 0]],
  ['neckLower', 'chestUpper', [0, 148, -2], [0, 0, 0]],
  ['neckUpper', 'neckLower', [0, 152, -1], [0, 0, 0]],
  ['head', 'neckUpper', [0, 157, 0], [0, 0, 0]],
];
export const DAZ_BONES: [string, string | null, V3, V3][] = [
  ...CENTER,
  ...(['l', 'r'] as const).flatMap((s) =>
    HALF.map(([n, up, at, o]): [string, string, V3, V3] => {
      const k = s === 'l' ? 1 : -1;
      return [
        s + n,
        up.startsWith('*') ? s + up.slice(1) : up,
        [at[0] * k, at[1], at[2]],
        [o[0], o[1], o[2] * k],
      ];
    }),
  ),
];
const AT = new Map(DAZ_BONES.map(([n, , at]) => [n, at]));

/* ---------- 管子 ---------- */

interface Ring {
  at: V3;
  size: number;
  bones: [string, number][];
}
interface Tube {
  rings: Ring[];
  mat: number;
}
const SIDES = 8;
function tubes(list: Tube[]) {
  const points: V3[] = [];
  const polys: number[][] = [];
  const weights = new Map<string, [number, number][]>();
  const uvs: [number, number][] = [];
  const seams: [number, number, number][] = [];
  for (const t of list) {
    const first = points.length;
    t.rings.forEach((r, i) => {
      const a = t.rings[Math.max(0, i - 1)]!.at;
      const b = t.rings[Math.min(t.rings.length - 1, i + 1)]!.at;
      const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1;
      const [dx, dy] = [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
      for (let k = 0; k < SIDES; k++) {
        const q = (k / SIDES) * Math.PI * 2;
        /* 圈面和管子的方向垂直：一個軸在 xy 平面上，另一個是 z */
        const c = Math.cos(q) * r.size;
        const at = points.push([
          r.at[0] + -dy * c,
          r.at[1] + dx * c,
          r.at[2] + Math.sin(q) * r.size,
        ]);
        for (const [bone, w] of r.bones) {
          const l = weights.get(bone) ?? [];
          l.push([at - 1, w]);
          weights.set(bone, l);
        }
        uvs.push([k / SIDES, i / (t.rings.length - 1)]);
      }
    });
    for (let i = 0; i + 1 < t.rings.length; i++)
      for (let k = 0; k < SIDES; k++) {
        const v = (r: number, s: number) => first + r * SIDES + (s % SIDES);
        const face = [v(i, k), v(i, k + 1), v(i + 1, k + 1), v(i + 1, k)];
        polys.push([0, t.mat, ...face]);
        /* 繞一圈回來的那一面：貼圖座標要用 1，不是 0 */
        if (k === SIDES - 1)
          for (const [n, r] of [
            [1, i],
            [2, i + 1],
          ] as const) {
            uvs.push([1, r / (t.rings.length - 1)]);
            seams.push([polys.length - 1, face[n]!, -uvs.length]);
          }
      }
  }
  /* 座標表：前面一定是一點一個，接縫的排在後面 */
  const own: [number, number][] = [];
  const extra: [number, number][] = [];
  const back = new Map(seams.map((s) => [-s[2] - 1, s]));
  uvs.forEach((u, i) => {
    const s = back.get(i);
    if (s) s[2] = points.length + extra.push(u) - 1;
    else own.push(u);
  });
  return { points, polys, weights, uvs: [...own, ...extra], seams };
}
const lerp = (a: V3, b: V3, t: number): V3 => a.map((v, i) => v + (b[i]! - v) * t) as V3;
/** 一根一根骨頭接起來，關節兩邊各分一半 */
function limb(bones: string[], end: V3, sizes: number[], grow = 0): Ring[] {
  const out: Ring[] = [];
  const at = [...bones.map((b) => AT.get(b)!), end];
  bones.forEach((b, i) => {
    const before = bones[i - 1];
    out.push({
      at: at[i]!,
      size: sizes[i]! + grow,
      bones: before
        ? [
            [before, 0.5],
            [b, 0.5],
          ]
        : [[b, 1]],
    });
    for (const t of [0.33, 0.66])
      out.push({
        at: lerp(at[i]!, at[i + 1]!, t),
        size: sizes[i]! + (sizes[i + 1]! - sizes[i]!) * t + grow,
        bones: [[b, 1]],
      });
  });
  out.push({ at: end, size: 0.5, bones: [[bones.at(-1)!, 1]] });
  return out;
}
const side = (s: string, v: V3): V3 => [s === 'l' ? v[0] : -v[0], v[1], v[2]];
const body = tubes([
  {
    mat: 0,
    rings: limb(
      ['pelvis', 'abdomenLower', 'abdomenUpper', 'chestLower', 'chestUpper', 'neckLower', 'head'],
      [0, 176, 0],
      [13, 12, 11, 12, 11, 5, 8, 8],
    ),
  },
  ...['l', 'r'].flatMap((s): Tube[] => [
    {
      mat: 1,
      rings: limb(
        ['ShldrBend', 'ShldrTwist', 'ForearmBend', 'ForearmTwist', 'Hand', 'Mid1'].map(
          (b) => s + b,
        ),
        side(s, [62, 95, -1]),
        [5, 4.5, 4, 3.6, 3, 2, 1],
      ),
    },
    {
      mat: 1,
      rings: limb(
        ['ThighBend', 'ThighTwist', 'Shin', 'Foot', 'Toe'].map((b) => s + b),
        side(s, [13, 1, 16]),
        [8, 7, 5.5, 4, 2, 1],
      ),
    },
  ]),
]);
const shirt = tubes([
  {
    mat: 0,
    rings: limb(
      ['pelvis', 'abdomenLower', 'abdomenUpper', 'chestLower', 'chestUpper'],
      [0, 146, 0],
      [13, 12, 11, 12, 11, 6],
      1,
    ),
  },
]);

/* ---------- 檔案 ---------- */

const geometry = (id: string, m: ReturnType<typeof tubes>, mats: string[], uv: string) => ({
  id,
  name: id,
  type: 'polygon_mesh',
  vertices: { count: m.points.length, values: m.points },
  polygon_groups: { count: 1, values: ['all'] },
  polygon_material_groups: { count: mats.length, values: mats },
  polylist: { count: m.polys.length, values: m.polys },
  default_uv_set: uv,
});
const uvSet = (m: ReturnType<typeof tubes>) => ({
  id: 'Base UVs',
  vertex_count: m.points.length,
  uvs: { count: m.uvs.length, values: m.uvs },
  polygon_vertex_indices: m.seams,
});
const skin = (m: ReturnType<typeof tubes>, geo: string, root: string) => ({
  id: 'SkinBinding',
  parent: `#${geo}`,
  skin: {
    node: `#${root}`,
    geometry: `#${geo}`,
    vertex_count: m.points.length,
    joints: [...m.weights].map(([bone, w]) => ({
      id: bone,
      node: `#${bone}`,
      node_weights: { count: w.length, values: w },
    })),
  },
});
const node = ([id, parent, at, orient]: (typeof DAZ_BONES)[number], root = false) => ({
  id,
  name: id,
  type: root ? 'figure' : 'bone',
  label: id,
  ...(parent ? { parent: `#${parent}` } : {}),
  rotation_order: 'XYZ',
  center_point: xyz(at),
  end_point: xyz(at),
  orientation: xyz(orient),
});
const slider = (id: string, label: string, group: string, extra: object) => ({
  modifier_library: [
    {
      id,
      name: id,
      parent: '/data/Test/Test8/Test8.dsf#geometry',
      group,
      channel: {
        id: 'value',
        type: 'float',
        name: id,
        label,
        value: 0,
        min: 0,
        max: 1,
        clamped: true,
      },
      ...extra,
    },
  ],
});
const T = '/data/Test/Test8';
const url = (id: string, prop: string) => `${id}:${T}/Test8.dsf#${id}?${prop}`;
const ref = (id: string) => `${T}/Morphs/Test/${id}.dsf#${id}`;
/** 變胖：每個點往外 2 公分（身體的那一段），肩膀往外 3 公分 */
const wide = body.points.flatMap(([x, , z], i) => {
  const l = Math.hypot(x, z);
  return Math.abs(x) < 15 && l > 1 ? [[i, (x / l) * 2, 0, (z / l) * 2]] : [];
});
const elbow = body.weights.get('lForearmBend')!.map(([i]) => [i, 0, 0, 1.5]);

const FILES: Record<string, object> = {
  'data/Test/Test8/Test8.dsf': {
    asset_info: { id: `${T}/Test8.dsf`, type: 'figure' },
    geometry_library: [
      geometry('geometry', body, ['Torso', 'Limbs'], `${T}/UV Sets/Base.dsf#Base%20UVs`),
    ],
    node_library: DAZ_BONES.map((b, i) => node(b, i === 0)),
    modifier_library: [skin(body, 'geometry', 'Test8')],
  },
  'data/Test/Test8/UV Sets/Base.dsf': { uv_set_library: [uvSet(body)] },
  'data/Test/Test8/Morphs/Test/FBMHeavy.dsf': slider('FBMHeavy', '體重', '/Actor', {
    morph: { vertex_count: body.points.length, deltas: { count: wide.length, values: wide } },
    formulas: [
      {
        output: url('lShldrBend', 'center_point/x'),
        operations: [
          { op: 'push', url: `Test8:${ref('FBMHeavy')}?value` },
          { op: 'push', val: 3 },
          { op: 'mult' },
        ],
      },
    ],
  }),
  'data/Test/Test8/Morphs/Test/HeadBig.dsf': slider('HeadBig', '頭大小', '/Actor/Head', {
    formulas: [
      {
        output: url('head', 'scale/general'),
        operations: [
          { op: 'push', url: `Test8:${ref('HeadBig')}?value` },
          { op: 'push', val: 0.5 },
          { op: 'mult' },
        ],
      },
    ],
  }),
  /* 手肘彎 90 度時整個修正，中間按比例 */
  'data/Test/Test8/Morphs/Test/pJCMElbow.dsf': slider('pJCMElbow', 'pJCMElbow', '/Hidden', {
    morph: { vertex_count: body.points.length, deltas: { count: elbow.length, values: elbow } },
    formulas: [
      {
        output: `Test8:${ref('pJCMElbow')}?value`,
        operations: [
          { op: 'push', url: url('lForearmBend', 'rotation/y') },
          { op: 'push', val: [-90, 1, 0, 0, 0] },
          { op: 'push', val: [0, 0, 0, 0, 0] },
          { op: 'push', val: 2 },
          { op: 'spline_tcb' },
        ],
      },
    ],
  }),
  'data/Test/Shirt/Shirt.dsf': {
    geometry_library: [
      geometry('geometry', shirt, ['Cloth'], '/data/Test/Shirt/UV.dsf#Base%20UVs'),
    ],
    node_library: [
      node(['Shirt', null, [0, 0, 0], [0, 0, 0]], true),
      ...DAZ_BONES.slice(1, 7).map(([id, up, at, o]) =>
        node([id, up === 'Test8' ? 'Shirt' : up, at, o]),
      ),
      node(['tie', 'chestUpper', [0, 137, 12], [0, 0, 0]]),
    ],
    modifier_library: [skin(shirt, 'geometry', 'Shirt')],
  },
  'data/Test/Shirt/UV.dsf': { uv_set_library: [uvSet(shirt)] },
  'data/Test/Hat/Hat.dsf': {
    geometry_library: [
      {
        ...geometry(
          'geometry',
          {
            ...body,
            points: [
              [-9, 170, -9],
              [9, 170, -9],
              [9, 170, 9],
              [-9, 170, 9],
              [0, 186, 0],
            ],
            polys: [
              [0, 0, 0, 4, 1],
              [0, 0, 1, 4, 2],
              [0, 0, 2, 4, 3],
              [0, 0, 3, 4, 0],
              [0, 0, 0, 1, 2, 3],
            ],
          },
          ['Felt'],
          '',
        ),
      },
    ],
    node_library: [node(['Hat', null, [0, 170, 0], [0, 0, 0]], true)],
  },
  'People/Test8/Girl.duf': {
    asset_info: { type: 'character' },
    image_library: [
      {
        id: 'torso',
        map: [
          { url: '/Runtime/Textures/Test/Torso.png' },
          { url: '/Runtime/Textures/Test/Mark.png', transparency: 0.5, operation: 'alpha_blend' },
        ],
      },
    ],
    material_library: [
      { id: 'Torso', diffuse: { channel: { id: 'diffuse', value: [1, 1, 1], image: '#torso' } } },
      {
        id: 'Limbs',
        diffuse: { channel: { id: 'diffuse', value: [0.9, 0.7, 0.6] } },
        extra: [
          {
            type: 'studio_material_channels',
            channels: [{ channel: { id: 'Glossy Roughness', value: 0.35 } }],
          },
        ],
      },
    ],
    scene: {
      nodes: [
        {
          id: 'Test8',
          url: `${T}/Test8.dsf#Test8`,
          label: 'Girl',
          geometries: [{ id: 'geometry-1', url: `${T}/Test8.dsf#geometry` }],
        },
      ],
      materials: [
        { id: 'Torso-1', url: '#Torso', geometry: '#geometry-1', groups: ['Torso'] },
        { id: 'Limbs-1', url: '#Limbs', geometry: '#geometry-1', groups: ['Limbs'] },
      ],
      modifiers: [
        {
          id: 'FBMHeavy-1',
          url: ref('FBMHeavy'),
          parent: '#geometry-1',
          channel: { id: 'value', type: 'float', current_value: 0 },
        },
      ],
    },
  },
  'People/Test8/Clothing/Shirt.duf': {
    asset_info: { type: 'wearable' },
    scene: {
      nodes: [
        {
          id: 'Shirt',
          url: '/data/Test/Shirt/Shirt.dsf#Shirt',
          label: 'Shirt',
          parent: 'name://@selection:',
          conform_target: 'name://@selection:',
          geometries: [{ id: 'g', url: '/data/Test/Shirt/Shirt.dsf#geometry' }],
        },
      ],
      materials: [
        {
          id: 'Cloth-1',
          geometry: '#g',
          groups: ['Cloth'],
          diffuse: { channel: { id: 'diffuse', value: [0.2, 0.4, 0.8] } },
        },
      ],
    },
  },
  'People/Test8/Hair/Hat.duf': {
    asset_info: { type: 'wearable' },
    scene: {
      nodes: [
        {
          id: 'Hat',
          url: '/data/Test/Hat/Hat.dsf#Hat',
          label: 'Hat',
          parent: 'name://@selection/head:',
          geometries: [{ id: 'g', url: '/data/Test/Hat/Hat.dsf#geometry' }],
        },
      ],
    },
  },
  'People/Test8/Poses/Bend.duf': {
    asset_info: { type: 'preset_pose' },
    scene: {
      animations: [
        { url: 'name://@selection/lForearmBend:?rotation/y/value', keys: [[0, -90]] },
        { url: 'name://@selection/hip:?translation/y/value', keys: [[0, -5]] },
      ],
    },
  },
  'People/Test8/Materials/Red.duf': {
    asset_info: { type: 'preset_material' },
    scene: {
      animations: [
        { url: 'name://@selection#materials/Cloth:?diffuse/value', keys: [[0, [0.8, 0.1, 0.1]]] },
      ],
    },
  },
  'Light Presets/Sun.duf': { asset_info: { type: 'preset_light' }, scene: {} },
};

export const DAZ_POINTS = body.points.length;
export const GIRL = 'People/Test8/Girl.duf';
/** 每個檔案：duf 照 DAZ 的習慣壓過（gzip），dsf 有的壓有的沒有 */
export function dazFiles(): Record<string, Uint8Array> {
  const out: Record<string, Uint8Array> = {};
  Object.entries(FILES).forEach(([path, v], i) => {
    const raw = strToU8(JSON.stringify({ file_version: '0.6.0.0', ...v }));
    out[path] = path.endsWith('.duf') || i % 2 ? gzipSync(raw) : raw;
  });
  out['Runtime/Textures/Test/Torso.png'] = solidPng(8, [220, 180, 160, 255]);
  out['Runtime/Textures/Test/Mark.png'] = solidPng(8, [40, 60, 200, 255]);
  out['People/Test8/Girl.png'] = solidPng(8, [220, 180, 160, 255]);
  return out;
}
/** 商品下載下來的樣子：ZIP，外面多一層 Content */
export function dazZip(): Uint8Array<ArrayBuffer> {
  return zipSync(
    Object.fromEntries(Object.entries(dazFiles()).map(([p, v]) => [`Content/${p}`, v])),
  ) as Uint8Array<ArrayBuffer>;
}
