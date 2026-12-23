/**
 * 人偶的外形（規格 3.3）：一圈一圈的橫切面接成一節，像畫室用的關節人偶。全部是本站自己定的尺寸。
 * 每一節的原點是它的關節，方向和立正時的地面座標相同。
 */
import {
  BufferAttribute,
  BufferGeometry,
  CapsuleGeometry,
  Quaternion,
  SphereGeometry,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  type Body,
  type Bone,
  type Fingers,
  fingerBones,
  type Joint,
  type Metrics,
  type Side,
  signOf,
} from './skeleton';

/** 一圈橫切面：高度、半寬、前緣、後緣（z）、左右偏移、有多方（2＝橢圓） */
export type Ring = readonly [
  y: number,
  w: number,
  front: number,
  back: number,
  x?: number,
  n?: number,
];

const catmull = (a: number, b: number, c: number, d: number, t: number) =>
  b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));

/**
 * 橫切面接成一個封閉的形狀（由下往上寫；由上往下也可以）。cap：兩端圓頭的厚度。
 */
export function loft(
  rings: readonly Ring[],
  { around = 28, steps = 5, cap = [1, 1] as readonly [number, number] } = {},
): BufferGeometry {
  const list = rings[0]![0] < rings.at(-1)![0] ? rings : [...rings].reverse();
  const caps = list === rings ? cap : [cap[1], cap[0]];
  const full = list.map((r) => [r[0], r[1], r[2], r[3], r[4] ?? 0, r[5] ?? 2.15]);
  const rows: number[][] = [];
  for (let i = 0; i < full.length - 1; i++) {
    const a = full[Math.max(0, i - 1)]!;
    const b = full[i]!;
    const c = full[i + 1]!;
    const d = full[Math.min(full.length - 1, i + 2)]!;
    for (let s = 0; s < steps; s++)
      rows.push(b.map((_, k) => catmull(a[k]!, b[k]!, c[k]!, d[k]!, s / steps)));
  }
  rows.push(full.at(-1)!);
  const end = (row: number[], thick: number, dir: number) => {
    const out: number[][] = [];
    const mid = (row[2]! + row[3]!) / 2;
    for (const t of [0.25, 0.5, 0.75, 0.92]) {
      const k = Math.cos((t * Math.PI) / 2);
      out.push([
        row[0]! + dir * thick * Math.sin((t * Math.PI) / 2),
        row[1]! * k,
        mid + (row[2]! - mid) * k,
        mid + (row[3]! - mid) * k,
        row[4]!,
        row[5]!,
      ]);
    }
    return out;
  };
  const all = [
    ...end(rows[0]!, caps[0]!, -1).reverse(),
    ...rows,
    ...end(rows.at(-1)!, caps[1]!, 1),
  ];
  const pos: number[] = [];
  for (const [y, w, f, b, x, n] of all as [number, number, number, number, number, number][]) {
    const mid = (f + b) / 2;
    const half = (f - b) / 2;
    for (let i = 0; i < around; i++) {
      const a = (i / around) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      pos.push(
        x + Math.sign(c) * Math.abs(c) ** (2 / n) * w,
        y,
        mid + Math.sign(s) * Math.abs(s) ** (2 / n) * half,
      );
    }
  }
  const index: number[] = [];
  const rowsN = all.length;
  for (let r = 0; r < rowsN - 1; r++)
    for (let i = 0; i < around; i++) {
      const a = r * around + i;
      const b = r * around + ((i + 1) % around);
      index.push(a, a + around, b, b, a + around, b + around);
    }
  const bottom = pos.length / 3;
  const last = (rowsN - 1) * around;
  const centre = (row: number[], y: number) => pos.push(row[4]!, y, (row[2]! + row[3]!) / 2);
  centre(all[0]!, rows[0]![0]! - caps[0]!);
  centre(all.at(-1)!, rows.at(-1)![0]! + caps[1]!);
  for (let i = 0; i < around; i++) {
    const j = (i + 1) % around;
    index.push(bottom, i, j, bottom + 1, last + j, last + i);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** 左右相反（面的方向也要跟著反） */
export function flipped<T extends BufferGeometry>(g: T): T {
  const out = g.clone();
  const p = out.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setX(i, -p.getX(i));
  const ix = out.getIndex();
  if (ix)
    for (let i = 0; i < ix.count; i += 3) {
      const a = ix.getX(i);
      ix.setX(i, ix.getX(i + 1));
      ix.setX(i + 1, a);
    }
  out.computeVertexNormals();
  return out;
}
export const ball = (r: number, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1): BufferGeometry =>
  new SphereGeometry(r, 26, 18).scale(sx, sy, sz).translate(x, y, z);
/** 往前長的形狀（腳掌）：[z, 半寬, 上緣, 下緣]；做好再轉成往 +z */
const forward = (rings: readonly Ring[], cap: readonly [number, number]): BufferGeometry =>
  loft(
    rings.map(([z, w, top, bottom, x, n]) => [z, w, -bottom, -top, x, n] as const),
    { cap },
  ).rotateX(Math.PI / 2);
const bare = (g: BufferGeometry): BufferGeometry => {
  g.deleteAttribute('uv');
  return g;
};
export const join = (list: BufferGeometry[]): BufferGeometry =>
  mergeGeometries(list.map((g) => bare(g.index ? g.toNonIndexed() : g))) as BufferGeometry;
/** 兩點之間的圓棒 */
export function rod(b: Bone): BufferGeometry {
  const d = b.b.clone().sub(b.a);
  const len = d.length();
  const g = new CapsuleGeometry(b.r, len, 5, 12);
  g.translate(0, len / 2, 0);
  const up = new Vector3(0, 1, 0);
  const dir = d.normalize();
  const axis = up.clone().cross(dir);
  if (axis.lengthSq() < 1e-9) {
    if (dir.y < 0) g.rotateX(Math.PI);
  } else g.applyQuaternion(quat(up, dir));
  return g.translate(b.a.x, b.a.y, b.a.z);
}
const quat = (a: Vector3, b: Vector3) => new Quaternion().setFromUnitVectors(a, b);

/** 一塊外形：skin＝身體、joint＝關節的球（顏色深一點） */
export interface Piece {
  joint: Joint;
  part: string;
  tone: 'skin' | 'joint';
  geometry: BufferGeometry;
}

/** 身體（不含手指）：照身材做一次，之後只轉關節 */
export function bodyPieces(b: Body, m: Metrics): Piece[] {
  const out: Piece[] = [];
  const add = (
    joint: Joint,
    part: string,
    geometry: BufferGeometry,
    tone: Piece['tone'] = 'skin',
  ) => out.push({ joint, part, tone, geometry });
  const hip = b.hip / 100;
  const waist = b.waist / 100;
  const chest = b.chest / 100;
  const sh = b.shoulder / 100;
  const t = b.limb / 100;
  const wide = (rings: readonly Ring[], w: number, d: number): Ring[] =>
    rings.map(([y, a, f, k, x, n]) => [y, a * w, f * d, k * d, x, n]);
  const depth = (k: number) => 0.35 + 0.65 * k;

  add(
    'hips',
    'pelvis',
    loft(
      wide(
        [
          [-11, 4.6, 4.4, -4.6],
          [-8, 9.6, 7.4, -8.4],
          [-4, 15.2, 9.0, -10.6],
          [0, 16.4, 9.3, -10.6],
          [4, 15.0, 9.0, -9.0],
          [7.5, 12.8, 8.2, -7.2],
        ],
        hip,
        depth(hip),
      ),
      { cap: [1.2, 2.2] },
    ),
  );
  add(
    'waist',
    'belly',
    loft(
      wide(
        [
          [-3, 11.4, 7.6, -6.8],
          [2, 12.2, 8.6, -7.4],
          [6, 12.0, 8.7, -7.3],
          [11, 12.4, 8.7, -7.8],
          [15, 11.6, 8.0, -7.6],
        ],
        waist,
        depth(waist),
      ),
      { cap: [2, 2] },
    ),
  );
  /* 胸口：下面照胸圍，上面照肩寬 */
  const top = 0.45 * chest + 0.55 * sh;
  const cd = depth(chest);
  add(
    'chest',
    'chest',
    loft(
      [
        [-2.5, 11.8 * chest, 7.4 * cd, -7.4 * cd],
        [3, 13.9 * chest, 9.6 * cd, -9.0 * cd],
        [10, 15.4 * chest, 11.0 * cd, -10.0 * cd],
        [17, 16.4 * chest, 10.9 * cd, -10.6 * cd],
        [22.5, 16.4 * top, 9.4 * cd, -10.0 * cd],
        [26.8, 14.6 * top, 7.0 * cd, -8.6 * cd],
        [29.4, 9.8 * top, 4.8, -7.0],
        [32.4, 6.0 * top, 3.9, -6.0],
      ],
      { cap: [2, 1.4] },
    ),
  );
  add(
    'neck',
    'neck',
    loft([
      [-4, 6.0 * (0.4 + 0.6 * t), 5.0, -5.4],
      [0, 5.3 * (0.4 + 0.6 * t), 4.7, -5.0],
      [5, 4.9 * (0.4 + 0.6 * t), 5.0, -4.3],
      [10, 4.9 * (0.4 + 0.6 * t), 5.6, -3.7],
    ]),
  );
  const h = b.head / 100;
  /* 頭很大的時候（Q 版）臉要圓、下巴短，照比例放大會像馬臉 */
  const round = Math.min(1, Math.max(0, (b.head - 125) / 80));
  const jaw = (narrow: number, wide: number) => narrow + (wide - narrow) * round;
  const head = loft(
    [
      [jaw(-1.4, -0.2), jaw(2.3, 4.2), jaw(8.3, 7.4), jaw(3.2, 0), 0, 2.3],
      [jaw(0.6, 1), jaw(4.2, 6.1), jaw(9.2, 8.7), jaw(-0.6, -3.4), 0, 2.3],
      [4, jaw(6.0, 7.4), 9.7, jaw(-5.8, -7), 0, 2.3],
      [8, 7.1, 9.8, -8.8, 0, 2.2],
      [12, 7.6, 9.9, -10, 0, 2.15],
      [16, 7.2, 9.2, -9.8],
      [19.3, 5.5, 6.9, -7.8],
      [21.2, 3.0, 3.8, -4.6],
    ],
    { around: 36, cap: [0.7, 0.7] },
  );
  const nose = loft(
    [
      [5.6, 1.35, 10.9, 8.6],
      [6.6, 1.3, 11.6, 8.6],
      [9, 0.8, 10.9, 8.8],
      [11.5, 0.6, 10.0, 8.9],
    ],
    { around: 12, cap: [0.4, 0.3] },
  );
  const ears = [1, -1].map((s) => ball(1, 7.3 * s, 7.6, -1, 0.75, 2.9, 1.7));
  const across = h * (1 + round * 0.14);
  add('head', 'head', join([head]).scale(across, h, h));
  add('head', 'nose', join([nose]).scale(h, h, h * (1 - round * 0.06)));
  add('head', 'ears', join(ears).scale(across, h, h));

  const arm = m.upper;
  const fore = m.fore;
  const thigh = m.thigh;
  const shin = m.shin;
  const limb = (rings: readonly Ring[]) => wide(rings, t, t);
  const L: [string, string, BufferGeometry, Piece['tone']?][] = [
    ['arm', 'shoulder', ball(4.9 * (0.3 + 0.7 * t), 0, 0, 0, 1, 1.02, 1), 'joint'],
    [
      'arm',
      'upper',
      loft(
        limb([
          [-2, 4.3, 4.6, -4.6, 0.3],
          [-0.24 * arm, 4.5, 4.8, -4.7, 0.3],
          [-0.55 * arm, 4.0, 4.4, -4.1],
          [-0.86 * arm, 3.5, 3.6, -3.6],
          [-0.97 * arm, 3.4, 3.4, -3.4],
        ]),
        { cap: [1.5, 1.5] },
      ),
    ],
    ['fore', 'elbow', ball(3.75 * t), 'joint'],
    [
      'fore',
      'fore',
      loft(
        limb([
          [-1.5, 3.4, 3.4, -3.4],
          [-0.2 * fore, 3.9, 4.2, -3.8],
          [-0.42 * fore, 3.7, 4.0, -3.5],
          [-0.75 * fore, 2.7, 3.1, -2.8],
          [-0.95 * fore, 2.2, 2.8, -2.6],
        ]),
        { cap: [1.2, 1] },
      ),
    ],
    [
      'thigh',
      'thigh',
      loft(
        limb([
          [0.5, 7.4, 7.6, -7.8, 0.4],
          [-5, 8.3, 8.6, -8.7, 0.2],
          [-0.3 * thigh, 7.9, 8.8, -8.1],
          [-0.6 * thigh, 6.5, 7.3, -6.7],
          [-0.86 * thigh, 5.3, 5.6, -5.7],
          [-0.97 * thigh, 5.1, 5.2, -5.4],
        ]),
        { cap: [5, 1.8] },
      ),
    ],
    ['shin', 'knee', ball(5.2 * t, 0, 0, 0.3, 1, 1.05, 1), 'joint'],
    [
      'shin',
      'shin',
      loft(
        limb([
          [-2.5, 4.8, 4.9, -5.0],
          [-0.18 * shin, 5.2, 4.7, -6.4],
          [-0.33 * shin, 5.2, 4.4, -6.8],
          [-0.58 * shin, 4.0, 3.8, -4.8],
          [-0.84 * shin, 2.9, 3.0, -3.4],
          [-0.96 * shin, 3.0, 3.1, -3.4],
        ]),
        { cap: [1.6, 1.2] },
      ),
    ],
    [
      'foot',
      'foot',
      forward(
        [
          [-6.2, 2.4, -2.9, -7.0, 0, 2.6],
          [-3.5, 3.3, -0.4, -7.4, 0, 2.6],
          [0, 3.5, 1.4, -7.5, 0, 2.5],
          [4, 3.7, -0.6, -7.5, 0.1, 2.6],
          [8, 4.3, -2.9, -7.5, 0.2, 2.7],
          [12.5, 4.8, -4.0, -7.5, 0.2, 2.8],
        ],
        [0.9, 0.6],
      ),
    ],
    [
      'toe',
      'toe',
      forward(
        [
          [-0.8, 4.7, 1.4, -1.9, 0.2, 2.8],
          [2.5, 4.5, 1.0, -1.9, 0, 2.8],
          [5, 3.4, 0.4, -1.9, -0.4, 2.6],
        ],
        [0.5, 1.2],
      ),
    ],
  ];
  for (const [limbName, part, g, tone] of L) {
    add(`${limbName}L` as Joint, part, g, tone);
    add(`${limbName}R` as Joint, part, flipped(g), tone);
  }
  return out;
}

/** 手掌與手指（照手指的彎曲做；換了才重做） */
export function handPieces(f: Fingers, side: Side, size: number): Piece[] {
  const joint = `hand${side}` as Joint;
  const s = signOf(side);
  const palm = loft(
    [
      [-9.4, 1.35, 3.95, -3.6, 0, 2.7],
      [-6.5, 1.75, 4.2, -3.7, -0.15, 2.6],
      [-3, 1.85, 3.7, -3.3, -0.1, 2.5],
      [0.4, 1.8, 2.7, -2.5, 0, 2.2],
    ],
    { cap: [0.9, 0.8], around: 20 },
  );
  const heel = ball(1, -0.95, -3.6, 2.5, 1.35, 2.7, 1.45);
  const out: Piece[] = [
    {
      joint,
      part: 'palm',
      tone: 'skin',
      geometry: join([s > 0 ? palm : flipped(palm), s > 0 ? heel : heel.translate(1.9, 0, 0)]),
    },
  ];
  for (const [name, bones] of Object.entries(fingerBones(f, side)))
    out.push({ joint, part: name, tone: 'skin', geometry: join(bones.map(rod)) });
  for (const p of out) p.geometry.scale(size, size, size);
  return out;
}
