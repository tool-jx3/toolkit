/** 從 core（立體預覽的一片）變成要剪的紙型：摺雙、門襟疊份、貼邊、雙層的長條、記號。 */
import {
  add,
  along,
  chain,
  crossAt,
  dist,
  type Line,
  lengthOf,
  lerp,
  type P2,
  reversed,
  slice,
} from '../geom';
import type { Cloth, Core, Edge, Mark, Piece } from '../pattern';
import { edgeOf } from '../pattern';
import { isToy } from '../sizes';
import { PIECES } from '../strings';
import { type Block, type Ctx, facingEdge } from './bodice';

/** 中心怎麼處理：摺雙、中間縫起來、裝拉鍊、左右重疊（釦子、魔鬼氈） */
export type Centre = 'fold' | 'seam' | 'zip' | 'lap';
export interface Lap {
  /** 疊份多寬、貼邊蓋到中心過去多寬 */
  ext: number;
  face: number;
}
type Bare = Omit<Piece, 'edges' | 'from' | 'count' | 'pair' | 'marks' | 'dots' | 'notches'>;
export interface More {
  count?: number;
  marks?: readonly Mark[];
  dots?: Piece['dots'];
}
const upright = (x: number, y0: number, y1: number): Line => [
  [x, y0],
  [x, y1],
];
const fromOf = (core: Core, edges: readonly Edge[]): Record<string, string> =>
  Object.fromEntries(
    edges
      .filter((e) => core.edges.some((v) => v.name === e.name))
      .map((e) => [e.name, `${core.id}.${e.name}`]),
  );
/** 褶子的兩條線 */
export const tuckMarks = (core: Core): Mark[] =>
  (core.tucks ?? []).flatMap((t) => {
    const mark = (pts: Line, note?: string): Mark => ({ kind: 'dart', pts, note });
    const [a, b]: P2[] = [
      [t.x - t.w / 2, t.at],
      [t.x + t.w / 2, t.at],
    ];
    const tri = (y: number, open: number): [Line, Line] => {
      /* 開口在邊上：褶的兩條線照比例切到那個高度 */
      const k = t.at === y ? 0 : Math.max(0, open);
      return [
        [a!, [t.x - (t.w / 2) * k, y]],
        [b!, [t.x + (t.w / 2) * k, y]],
      ];
    };
    const out: Mark[] = [];
    if (t.top > t.at + 1e-6) for (const l of tri(t.top, 0)) out.push(mark(l));
    if (t.low < t.at - 1e-6) for (const l of tri(t.low, 0)) out.push(mark(l));
    return out;
  });

export function pieceOf(
  core: Core,
  centre: Centre,
  o: Omit<Bare, 'id' | 'part' | 'cloth'> & { cloth?: Cloth; id?: string },
  lap: Lap = { ext: 0, face: 0 },
  more: More = {},
): Piece {
  const n = more.count ?? 1;
  const marks = [...tuckMarks(core), ...(more.marks ?? [])];
  const base = {
    id: o.id ?? core.id,
    part: core.part,
    cloth: 'main' as Cloth,
    ...o,
    marks,
    dots: more.dots ?? [],
    notches: [],
    from: fromOf(core, core.edges),
  };
  const edges = [...core.edges];
  if (!core.fold) return { ...base, edges, count: 2 * n, pair: true };
  const top = edges.at(-1)!.pts.at(-1)!;
  const low = edges[0]!.pts[0]!;
  if (centre === 'fold')
    return {
      ...base,
      count: n,
      pair: false,
      edges: [...edges, { name: 'centre', kind: 'fold', pts: [top, low] }],
    };
  if (centre !== 'lap')
    return {
      ...base,
      count: 2 * n,
      pair: true,
      allow: centre === 'zip' ? { ...o.allow, centre: 1.5 } : o.allow,
      edges: [...edges, { name: 'centre', kind: 'seam', pts: [top, low] }],
    };
  /* 門襟：中心往外多一條疊份，再連著一條往裡面摺的貼邊，形狀和裡面左右相反 */
  const { ext, face } = lap;
  const mirror = (l: Line): P2[] => l.map(([x, y]) => [-2 * ext - x, y] as const);
  const part = (l: Line): P2[] => {
    /* 從中心走到 x＝face */
    const at = crossAt(l, [face, 0], [0, 1]);
    return at === null ? [...l] : slice(l, 0, at);
  };
  const up = part(reversed(edges.at(-1)!.pts));
  const down = part(edges[0]!.pts);
  const upper = chain([top, [-ext, top[1]], [-2 * ext, top[1]]], mirror(up));
  const lower = chain(reversed(mirror(down)), [[-2 * ext, low[1]], [-ext, low[1]], low]);
  return {
    ...base,
    count: 2 * n,
    pair: true,
    edges: [
      ...edges,
      { name: 'topExt', kind: edges.at(-1)!.kind, pts: upper },
      { name: 'openEdge', kind: 'hem', pts: [upper.at(-1)!, lower[0]!] },
      { name: 'lowExt', kind: edges[0]!.kind, pts: lower },
    ],
    marks: [
      ...marks,
      { kind: 'fold', pts: upright(-ext, top[1], low[1]), note: '往內摺' },
      { kind: 'guide', pts: upright(0, top[1], low[1]), note: '中心' },
    ],
  };
}

/** 長條（袖口布、腰頭）：對摺成兩層，所以高度是兩倍 */
export function doubled(
  o: Omit<Bare, 'cloth'> & { cloth?: Cloth },
  w: number,
  h: number,
  from: Piece['from'],
  p: {
    ext?: number;
    count: number;
    pair?: boolean;
    fold?: boolean;
    dots?: Piece['dots'];
    one?: boolean;
  },
): Piece {
  const e = p.ext ?? 0;
  const tall = p.one ? h : h * 2;
  const edges: Edge[] = [
    {
      name: 'low',
      kind: 'seam',
      pts: [
        [0, 0],
        [w, 0],
      ],
    },
    ...(e
      ? [
          {
            name: 'lowExt',
            kind: 'seam',
            pts: [
              [w, 0],
              [w + e, 0],
            ],
          } as Edge,
        ]
      : []),
    {
      name: 'end',
      kind: 'seam',
      pts: [
        [w + e, 0],
        [w + e, tall],
      ],
    },
    {
      name: 'top',
      kind: p.one ? 'hem' : 'seam',
      pts: [
        [w + e, tall],
        [0, tall],
      ],
    },
    {
      name: 'start',
      kind: p.fold ? 'fold' : 'seam',
      pts: [
        [0, tall],
        [0, 0],
      ],
    },
  ];
  return {
    cloth: 'main',
    ...o,
    edges,
    count: p.count,
    pair: !!p.pair,
    marks: [
      ...(p.one
        ? []
        : [
            {
              kind: 'fold',
              pts: [
                [0, h],
                [w + e, h],
              ],
              note: '對摺',
            } as Mark,
          ]),
      ...(e ? [{ kind: 'guide', pts: upright(w, 0, tall), note: '疊份' } as Mark] : []),
    ],
    dots: p.dots ?? [],
    notches: [],
    from,
  };
}

/** 前端往外多一條疊份（立領、領台） */
export function extended(core: Core, ext: number): Edge[] {
  const out: Edge[] = [];
  for (const e of core.edges) {
    if (e.name === 'front') {
      const [a, b] = [e.pts[0]!, e.pts.at(-1)!];
      const { dir } = along(edgeOf(core, 'neck').pts, Infinity);
      const [p, q] = [add(a, dir, ext), add(b, dir, ext)];
      out.push(
        { name: 'neckExt', kind: 'seam', pts: [a, p] },
        { name: 'front', kind: 'seam', pts: [p, q] },
        { name: 'topExt', kind: 'seam', pts: [q, b] },
      );
    } else out.push(e);
  }
  return out;
}

/** 沒有領子的領口：往裡面摺的貼邊 */
export function facings(
  c: Ctx,
  b: Block,
  find: (id: string) => Core,
  front: Centre,
  back: Centre,
  face: number,
): Piece[] {
  const { s, who } = c;
  const w = (isToy(who) ? 2.6 : 4) * s;
  const line = (which: 'front' | 'back'): P2[] => {
    const refs = b.neck.filter((r) => (which === 'back' ? r.back : !r.back));
    return chain(
      ...refs.map((r) => {
        const core = find(r.core);
        const pts = edgeOf(core, r.edge).pts;
        return core.base ? pts.map(([x, y]) => core.base!(x, y)) : [...pts];
      }),
    );
  };
  return (['front', 'back'] as const).map((k) => {
    const mode = k === 'front' ? front : back;
    let neck: P2[] = line(k);
    /* 門襟已經有連著的貼邊：這一片接在它旁邊 */
    if (mode === 'lap') {
      const at = crossAt(neck, [face, 0], [0, 1]);
      if (at !== null && at > w) neck = slice(neck, 0, at);
    }
    const outer = facingEdge(neck, w);
    const end = neck.at(-1)!;
    const last =
      mode === 'lap' && end[0] > 1e-6 ? ([end[0], outer.at(-1)![1]] as const) : outer.at(-1)!;
    const low =
      mode === 'lap'
        ? chain(
            outer.filter(([x]) => x > end[0] + 1e-6),
            [last],
          )
        : outer;
    const edges: Edge[] = [
      { name: 'low', kind: 'hem', pts: reversed(low) },
      { name: 'shoulder', kind: 'seam', pts: [low[0]!, neck[0]!] },
      { name: 'neck', kind: 'seam', pts: neck },
      { name: 'centre', kind: mode === 'fold' ? 'fold' : 'seam', pts: [end, low.at(-1)!] },
    ];
    return {
      id: `${k}Facing`,
      part: 'collar',
      name: PIECES[`${k}Facing`],
      cloth: 'main',
      stiff: true,
      edges,
      count: mode === 'fold' ? 1 : 2,
      pair: mode !== 'fold',
      marks: [],
      dots: [],
      notches: [],
      from: {},
      allow: { low: 0 },
    } satisfies Piece;
  });
}

/** 釦子：最上面一顆離頂端 first，最下面一顆不超過 low */
export function buttons(top: number, low: number, first: number, gap: number): number[] {
  const len = top - first - low;
  const n = Math.max(1, Math.round(len / gap));
  return Array.from({ length: n + 1 }, (_, i) => top - first - (len * i) / n);
}
export { dist, lengthOf, lerp };
