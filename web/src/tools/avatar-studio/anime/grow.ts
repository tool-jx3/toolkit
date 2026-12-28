/** 資料檔＋尺寸 → 一個人的身體：點、法線、骨頭、表情。改寫自 anime-body 的 body_gen（Apache-2.0）。單位公尺、T 字站姿。 */
import { fitSizes, type Sizes } from './sizes';
import { AMOUNTS, BODY_MOVES, BREAST_MOVES, faceAmounts, Solver } from './solve';
import { Change, Grid } from './space';
import type { Tables } from './table';

const FACE_MOVES = 13;
export type PartName =
  | 'head'
  | 'mouth'
  | 'body'
  | 'white'
  | 'iris'
  | 'glint'
  | 'teeth'
  | 'tongue'
  | 'lash'
  | 'fold'
  | 'lower'
  | 'brow';
/** 每個人都一樣的部分 */
export interface Common {
  count: number;
  triangles: Uint32Array;
  /** 每一塊從第幾個三角形開始；picture：0 身體、1 頭、2 五官 */
  parts: { name: PartName; picture: number; from: number; to: number }[];
  uv: Float32Array;
  /** 臉上要往哪個方向算影子（最後一個是份量） */
  shade: Float32Array;
  boneIndex: Uint8Array;
  boneWeight: Float32Array;
  boneName: string[];
  boneParent: Uint32Array;
  expressionName: string[];
  expressionStart: Uint32Array;
  expressionPoint: Uint32Array;
  skinColour: Float32Array;
  skinNumber: Float32Array;
  pictures: Record<PictureName, Uint8Array>;
}
export const PICTURES = [
  'colour_body',
  'colour_head',
  'colour_parts',
  'normal_body_70k',
  'normal_head_70k',
  'normal_parts_70k',
  'light',
  'matcap',
] as const;
export type PictureName = (typeof PICTURES)[number];
export interface Person {
  points: Float32Array;
  normals: Float32Array;
  tangents: Float32Array;
  bones: Float64Array;
  expressionMove: Float32Array;
}

export class Library {
  readonly common: Common;
  private readonly points: Float32Array;
  private readonly normals: Float32Array;
  private readonly tangents: Float32Array;
  private readonly bones: Float64Array;
  private readonly expressionMove: Float32Array;
  private readonly movement: Float64Array;
  private readonly faceMovement: Float64Array;
  private readonly breastMovement: Float64Array;
  private readonly grid: Grid;
  private readonly faceGrid: Grid;
  private readonly breastGrid: Grid;
  private readonly faceTurn: Float64Array;
  private readonly solver: Solver;
  constructor(t: Tables) {
    const count = t.u32('points_70k')[0] as number;
    this.points = t.f32('points', 3);
    this.normals = t.f32('normals', 3);
    this.tangents = t.f32('tangents_70k', 4);
    this.bones = t.f64('bone_place', 3);
    this.expressionMove = t.f32('expression_move', 3);
    const names = t.names('part_name') as PartName[];
    const picture = t.u8('part_picture');
    const from = t.u32('parts_70k');
    this.common = {
      count,
      triangles: t.u32('triangles_70k', 3),
      parts: names.map((name, i) => ({
        name,
        picture: picture[i] as number,
        from: from[i] as number,
        to: from[i + 1] as number,
      })),
      uv: t.f32('uv', 2).slice(0, count * 2),
      shade: t.f32('shade', 4).slice(0, count * 4),
      boneIndex: t.u8('bone_index', 4).slice(0, count * 4),
      boneWeight: t.f32('bone_weight', 4).slice(0, count * 4),
      boneName: t.names('bone_name'),
      boneParent: t.u32('bone_parent'),
      expressionName: t.names('expression_name'),
      expressionStart: t.u32('expression_start'),
      expressionPoint: t.u32('expression_point'),
      skinColour: t.f32('skin_colour', 3),
      skinNumber: t.f32('skin_number'),
      pictures: Object.fromEntries(PICTURES.map((p) => [p, t.u8(p)])) as Common['pictures'],
    };
    this.grid = new Grid(t, 'grid');
    this.faceGrid = new Grid(t, 'face_grid');
    this.breastGrid = new Grid(t, 'breast_grid');
    this.movement = t.f64('movement', 3 * BODY_MOVES);
    this.breastMovement = t.f64('breast_movement', 3 * BREAST_MOVES);
    this.faceMovement = t.f64('face_movement', 3 * FACE_MOVES);
    this.faceTurn = t.f64('face_turn');
    const single = (grid: Grid, table: Float64Array, w: number, m: number) =>
      grid.spread((k, c) => table[(k * 3 + c) * w + m] as number);
    this.solver = new Solver(t, this.points, [
      ...Array.from({ length: BODY_MOVES }, (_, m) =>
        single(this.grid, this.movement, BODY_MOVES, m),
      ),
      ...Array.from({ length: BREAST_MOVES }, (_, m) =>
        single(this.breastGrid, this.breastMovement, BREAST_MOVES, m),
      ),
    ]);
  }
  private change(sizes: Sizes): Change {
    const s = fitSizes(sizes);
    const a = this.solver.solve(s);
    const mix = (grid: Grid, table: Float64Array, by: ArrayLike<number>) => {
      const w = by.length;
      return grid.spread((k, c) => {
        let v = 0;
        for (let m = 0; m < w; m++) v += (table[(k * 3 + c) * w + m] as number) * (by[m] as number);
        return v;
      });
    };
    const fields = [mix(this.grid, this.movement, a.subarray(0, BODY_MOVES))];
    const breast = a.subarray(BODY_MOVES, AMOUNTS);
    if (breast.some((v) => v !== 0)) fields.push(mix(this.breastGrid, this.breastMovement, breast));
    const face = faceAmounts(s, this.faceTurn);
    if (face.some((v) => v !== 0)) fields.push(mix(this.faceGrid, this.faceMovement, face));
    return new Change(fields);
  }
  build(sizes: Sizes): Person {
    const change = this.change(sizes);
    const { count, expressionPoint } = this.common;
    const points = new Float32Array(count * 3);
    const normals = new Float32Array(count * 3);
    const tangents = new Float32Array(count * 4);
    const d = new Float64Array(3);
    const j = new Float64Array(9);
    const J = (i: number) => j[i] as number;
    for (let i = 0; i < count; i++) {
      const [x, y, z] = this.points.subarray(i * 3, i * 3 + 3) as unknown as [
        number,
        number,
        number,
      ];
      change.turn(x, y, z, d, j);
      points.set([x + (d[0] as number), y + (d[1] as number), z + (d[2] as number)], i * 3);
      const [a, b, c] = this.normals.subarray(i * 3, i * 3 + 3) as unknown as [
        number,
        number,
        number,
      ];
      /* 面的方向照餘因子轉 */
      let nx =
        a * (J(4) * J(8) - J(5) * J(7)) +
        b * (J(7) * J(2) - J(8) * J(1)) +
        c * (J(1) * J(5) - J(2) * J(4));
      let ny =
        a * (J(5) * J(6) - J(3) * J(8)) +
        b * (J(8) * J(0) - J(6) * J(2)) +
        c * (J(2) * J(3) - J(0) * J(5));
      let nz =
        a * (J(3) * J(7) - J(4) * J(6)) +
        b * (J(6) * J(1) - J(7) * J(0)) +
        c * (J(0) * J(4) - J(1) * J(3));
      const n = Math.hypot(nx, ny, nz) || 1;
      nx /= n;
      ny /= n;
      nz /= n;
      normals.set([nx, ny, nz], i * 3);
      const [u, v, w, hand] = this.tangents.subarray(i * 4, i * 4 + 4) as unknown as [
        number,
        number,
        number,
        number,
      ];
      let tx = u * J(0) + v * J(3) + w * J(6);
      let ty = u * J(1) + v * J(4) + w * J(7);
      let tz = u * J(2) + v * J(5) + w * J(8);
      const off = tx * nx + ty * ny + tz * nz;
      tx -= off * nx;
      ty -= off * ny;
      tz -= off * nz;
      const l = Math.hypot(tx, ty, tz) || 1;
      tangents.set([tx / l, ty / l, tz / l, hand], i * 4);
    }
    const bones = this.bones.slice();
    for (let i = 0; i < bones.length; i += 3) {
      change.at(bones[i] as number, bones[i + 1] as number, bones[i + 2] as number, d);
      for (let c = 0; c < 3; c++) bones[i + c] = (bones[i + c] as number) + (d[c] as number);
    }
    /* 表情移到的地方也照一樣的變形，換了體型眼皮才閉得起來 */
    const expressionMove = this.expressionMove.slice();
    const e = new Float64Array(3);
    for (let i = 0; i < expressionPoint.length; i++) {
      const k = (expressionPoint[i] as number) * 3;
      const [x, y, z] = [this.points[k], this.points[k + 1], this.points[k + 2]] as [
        number,
        number,
        number,
      ];
      const [a, b, c] = [
        expressionMove[i * 3],
        expressionMove[i * 3 + 1],
        expressionMove[i * 3 + 2],
      ] as [number, number, number];
      change.at(x, y, z, d);
      change.at(x + a, y + b, z + c, e);
      expressionMove[i * 3] = a + (e[0] as number) - (d[0] as number);
      expressionMove[i * 3 + 1] = b + (e[1] as number) - (d[1] as number);
      expressionMove[i * 3 + 2] = c + (e[2] as number) - (d[2] as number);
    }
    return { points, normals, tangents, bones, expressionMove };
  }
}
