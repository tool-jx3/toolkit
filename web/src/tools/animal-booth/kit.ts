/**
 * 捏玩偶的共用工具：一塊一塊的形狀（SDF）→ 網格。
 *
 * - 單位：玩偶從腳底到頭頂大約 19。每一塊寫在自己的骨頭的座標裡，擺姿勢只要轉骨頭，不用重做形狀。
 * - 一塊有一個主色，另外最多兩個「記號」（花紋、領子、鈕釦的顏色）：記號也是距離，存在頂點上，
 *   在著色器裡才判斷裡外，所以邊緣是平滑的，換顏色也不用重做。
 * - arm、leg、ear 只做一份，左右兩邊共用（+x 是外側，右邊把 x 反過來）。
 */
import {
  blend,
  type Field,
  meshSolids,
  mirrored,
  type P3,
  type Shape,
  type Solid,
  union,
} from '@/core/sdf';

export type Bone =
  | 'body'
  | 'head'
  | 'arm'
  | 'armL'
  | 'armR'
  | 'leg'
  | 'legL'
  | 'legR'
  | 'ear'
  | 'tail'
  | 'skirt'
  | 'wing'
  | 'hand'
  | 'hold';
/** 表面的質感 */
export const MATS = [
  'fur',
  'cloth',
  'knit',
  'denim',
  'leather',
  'satin',
  'metal',
  'plastic',
  'glass',
  'film',
  'glow',
  'paper',
] as const;
export type Mat = (typeof MATS)[number];
/** a、b、c：這一件的三個顏色；其他寫色碼 */
export type Ink = 'a' | 'b' | 'c' | (string & {});

export interface Piece {
  bone: Bone;
  mat: Mat;
  ink: Ink;
  ink1: Ink;
  ink2: Ink;
  solids: Solid[];
  m1: Field | null;
  m2: Field | null;
  cell: number;
  /** 主色的地方要不要印布料的花樣 */
  print: boolean;
  /** 臉要不要畫在這一塊上 */
  face: boolean;
  /** 告示牌的字畫在這一塊上 */
  sign: boolean;
}
export interface PieceOptions {
  mat?: Mat;
  /** 融邊 */
  k?: number;
  cut?: readonly Shape[];
  cutK?: number;
  /** 記號 1、2：負的地方換成 ink1、ink2 */
  m1?: Field;
  ink1?: Ink;
  m2?: Field;
  ink2?: Ink;
  cell?: number;
  print?: boolean;
  face?: boolean;
  sign?: boolean;
}

export class Maker {
  readonly pieces: Piece[] = [];
  put(bone: Bone, ink: Ink, shape: Shape | readonly Shape[], o: PieceOptions = {}): void {
    const list = Array.isArray(shape) ? (shape as readonly Shape[]) : [shape as Shape];
    const mat = o.mat ?? 'cloth';
    this.pieces.push({
      bone,
      mat,
      ink,
      ink1: o.ink1 ?? 'b',
      ink2: o.ink2 ?? 'c',
      solids: [
        ...list.map((s) => ({ ...s, tone: 0, group: 0, k: o.k ?? 0 })),
        ...(o.cut ?? []).map((s) => ({
          ...s,
          tone: 0,
          group: 0,
          k: o.cutK ?? 0,
          mode: 'cut' as const,
        })),
      ],
      m1: o.m1 ?? null,
      m2: o.m2 ?? null,
      cell: o.cell ?? 0.17,
      print: o.print ?? (ink === 'a' && mat !== 'fur'),
      face: !!o.face,
      sign: !!o.sign,
    });
  }
}

export interface Made {
  bone: Bone;
  mat: Mat;
  ink: Ink;
  ink1: Ink;
  ink2: Ink;
  print: boolean;
  face: boolean;
  sign: boolean;
  position: Float32Array;
  normal: Float32Array;
  index: Uint32Array;
  /** 每個點 3 個：記號 1 的距離、記號 2 的距離、縫隙的明暗 */
  extra: Float32Array;
}
const FAR = 9;
/** fine：格子大小的倍率（1＝平常） */
export function makePiece(p: Piece, fine = 1): Made {
  const soft = Math.max(0, ...p.solids.map((s) => s.k));
  const { mesh } = meshSolids(p.solids, { cell: p.cell * fine, crumb: 0.002, soft });
  const n = mesh.position.length / 3;
  const extra = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const [x, y, z] = mesh.position.subarray(i * 3, i * 3 + 3) as unknown as [
      number,
      number,
      number,
    ];
    extra[i * 3] = p.m1 ? Math.max(-FAR, Math.min(FAR, p.m1(x, y, z))) : FAR;
    extra[i * 3 + 1] = p.m2 ? Math.max(-FAR, Math.min(FAR, p.m2(x, y, z))) : FAR;
    extra[i * 3 + 2] = (mesh.shade[i] as number) / 255;
  }
  const { bone, mat, ink, ink1, ink2, print, face, sign } = p;
  const { position, normal, index } = mesh;
  return { bone, mat, ink, ink1, ink2, print, face, sign, position, normal, index, extra };
}

/* ---------- 形狀與記號 ---------- */

const { abs, max, min, sqrt } = Math;
/** 方一點的橢圓球：n＝2 是橢圓，越大越方 */
export function puff([a, b, c]: P3, [rx, ry, rz]: P3, n = 2.4): Shape {
  const small = min(rx, ry, rz) / 3 ** (0.5 - 1 / n);
  return {
    f: (x, y, z) => {
      const k =
        (abs((x - a) / rx) ** n + abs((y - b) / ry) ** n + abs((z - c) / rz) ** n) ** (1 / n);
      return (k - 1) * small;
    },
    at: [a, b, c],
    r: max(rx, ry, rz) * 3 ** (0.5 - 1 / n),
  };
}
/** 左右各一個 */
export const pair = (s: Shape, k = 0): Shape => union([s, mirrored(s)], k);
/** 記號：好幾個聯集 */
export const any =
  (...list: Field[]): Field =>
  (x, y, z) =>
    min(...list.map((f) => f(x, y, z)));
/** 記號：交集 */
export const all =
  (...list: Field[]): Field =>
  (x, y, z) =>
    max(...list.map((f) => f(x, y, z)));
export const not =
  (a: Field): Field =>
  (x, y, z) =>
    -a(x, y, z);
/** 左右對稱 */
export const even =
  (f: Field): Field =>
  (x, y, z) =>
    f(abs(x), y, z);
/** 左右相反 */
export const mirrorField =
  (f: Field): Field =>
  (x, y, z) =>
    f(-x, y, z);
/** 從前面看是橢圓的一塊（z 要在 back 前面） */
export const oval =
  (cx: number, cy: number, rx: number, ry: number, back = 0): Field =>
  (x, y, z) => {
    const k = sqrt(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2);
    return max((k - 1) * min(rx, ry), (back - z) * 1.2);
  };
/** 高度在 low 到 high 之間 */
export const band =
  (low: number, high: number): Field =>
  (_x, y) =>
    max(low - y, y - high);
/** 橫條紋：每 step 一條，寬 wide */
export const stripes =
  (step: number, wide: number, from = 0): Field =>
  (_x, y) =>
    abs(((((y - from) % step) + step * 1.5) % step) - step / 2) - wide / 2;
/** 從前面看的一條線（折線），半寬 r；z 要在 back 前面 */
export const line =
  (points: readonly (readonly [number, number])[], r: number, back = 0): Field =>
  (x, y, z) => {
    let d = 1e9;
    for (let i = 1; i < points.length; i++) {
      const [ax, ay] = points[i - 1] as readonly [number, number];
      const [bx, by] = points[i] as readonly [number, number];
      const [ex, ey] = [bx - ax, by - ay];
      const t = max(0, min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1)));
      d = min(d, sqrt((x - ax - ex * t) ** 2 + (y - ay - ey * t) ** 2));
    }
    return max(d - r, (back - z) * 1.2);
  };
/** 一排鈕釦（正面） */
export const buttons =
  (ys: readonly number[], r = 0.26, x0 = 0): Field =>
  (x, y, z) =>
    z < 0 ? 5 : min(...ys.map((v) => sqrt((x - x0) ** 2 + (y - v) ** 2) - r));
export { blend };
/** 照編號產生的亂數（同一件每次都一樣） */
export function dice(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
