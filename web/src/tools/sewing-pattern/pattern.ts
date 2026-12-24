/**
 * 紙型的資料：一片布（Piece）是一圈有名字的邊，兩片縫在一起的地方是 Seam。
 * 只畫穿的人自己的左半邊（x ＞ 0），右半邊左右相反。單位公分，y 往上。純計算。
 */
import { chain, dist, flipX, type Line, lengthOf, type P2, reversed, slice } from './geom';

/** 這條邊怎麼處理：縫起來、摺雙（不留縫份）、下襬那種往內摺的 */
export type EdgeKind = 'seam' | 'fold' | 'hem';
export interface Zone {
  /** 從邊的哪裡到哪裡（公分，沿著邊） */
  from: number;
  to: number;
  /** 縫好以後剩多長：抽皺、打褶（0＝整段捏掉） */
  finish: number;
}
export interface Edge {
  name: string;
  pts: Line;
  kind: EdgeKind;
  zones?: readonly Zone[];
}
export const PARTS = [
  'collar',
  'open',
  'chest',
  'body',
  'sleeve',
  'cuff',
  'skirt',
  'waist',
  'pants',
  'cape',
] as const;
export type PartId = (typeof PARTS)[number];

/** 要捏掉的褶：直的菱形（或開口在邊上的三角形） */
export interface Tuck {
  x: number;
  /** 最寬的地方多寬、在哪個高度 */
  w: number;
  at: number;
  top: number;
  low: number;
}
/** 立體預覽用的一片：沒有縫份、門襟，照身體的位置畫 */
export interface Core {
  id: string;
  part: PartId;
  /** 逆時針一圈；摺雙的邊放最後 */
  edges: readonly Edge[];
  /** 中心摺雙，展開是左右對稱的一整片；沒有的話左右各一片 */
  fold: boolean;
  /** 紙型上的點 → 沒有加寬以前，貼著身體的位置 */
  base?: (u: number, v: number) => P2;
  tucks?: readonly Tuck[];
  /** 熨出來的摺線（u） */
  creases?: readonly number[];
}
export interface Ref {
  core: string;
  edge: string;
  /** 走的方向和這條邊相反 */
  back?: boolean;
}
export interface Seam {
  id: string;
  a: readonly Ref[];
  b: readonly Ref[];
  /** 左邊的 a 和右邊的 b 縫在一起（中心線、褲襠） */
  cross?: boolean;
}

export const outlineOf = (edges: readonly Edge[]): P2[] => {
  const l = chain(...edges.map((e) => e.pts));
  if (l.length > 1 && dist(l[0]!, l.at(-1)!) < 1e-6) l.pop();
  return l;
};
export const edgeOf = (p: { id: string; edges: readonly Edge[] }, name: string): Edge => {
  const e = p.edges.find((v) => v.name === name);
  if (!e) throw new Error(`${p.id} 沒有這條邊：${name}`);
  return e;
};
/** 縫好以後，走到 d 公分的地方剩多長 */
export function finished(e: Edge, d = lengthOf(e.pts)): number {
  let out = d;
  for (const z of e.zones ?? []) {
    const k = z.to > z.from ? Math.min(1, Math.max(0, (d - z.from) / (z.to - z.from))) : 0;
    out -= k * (z.to - z.from - z.finish);
  }
  return out;
}
export const finishedChain = (find: (id: string) => Core, refs: readonly Ref[]): number =>
  refs.reduce((s, r) => s + finished(edgeOf(find(r.core), r.edge)), 0);

/** 整片一圈左右相反（還是逆時針） */
export const mirrorEdges = (edges: readonly Edge[]): Edge[] =>
  [...edges].reverse().map((e) => {
    const len = lengthOf(e.pts);
    return {
      ...e,
      pts: reversed(flipX(e.pts)),
      zones: e.zones?.map((z) => ({ from: len - z.to, to: len - z.from, finish: z.finish })),
    };
  });

/** 一條邊在這幾個地方切開，名字後面加編號 */
export function cutEdge(e: Edge, at: readonly number[]): Edge[] {
  const len = lengthOf(e.pts);
  const cuts = [0, ...at, len];
  return cuts.slice(1).map((to, i) => ({
    ...e,
    name: `${e.name}${i}`,
    pts: slice(e.pts, cuts[i]!, to),
    zones: undefined,
  }));
}

/* ---------- 要剪的紙型 ---------- */

export type MarkKind =
  /** 往內摺的線 */
  | 'fold'
  /** 打褶：褶的兩邊 */
  | 'dart'
  /** 對齊用的線：中心、鬆緊帶、車縫 */
  | 'guide'
  /** 剪開 */
  | 'slit';
export interface Mark {
  kind: MarkKind;
  pts: Line;
  note?: string;
}
export type Cloth = 'main' | 'trim';
export interface Piece {
  id: string;
  part: PartId;
  name: string;
  /** 逆時針一圈，net（還沒加縫份） */
  edges: readonly Edge[];
  /** 剪幾片；pair＝左右各一（紙型翻面再剪一次） */
  count: number;
  pair: boolean;
  cloth: Cloth;
  /** 要貼布襯 */
  stiff?: boolean;
  /** 斜布紋 */
  bias?: boolean;
  marks: readonly Mark[];
  /** 釦子、釦眼、止點 */
  dots: readonly { kind: 'button' | 'dot'; at: P2; note?: string }[];
  /** 合印：哪一條邊、多遠；兩個一組的是後面 */
  notches: readonly { edge: string; at: number; twin?: boolean }[];
  /** 這條邊是哪一片的哪一條（檢查長度、畫步驟的圖用） */
  from: Readonly<Record<string, string>>;
  /** 特別指定縫份（公分） */
  allow?: Readonly<Record<string, number>>;
}
export const isFold = (p: Pick<Piece, 'edges'>): boolean => p.edges.some((e) => e.kind === 'fold');
