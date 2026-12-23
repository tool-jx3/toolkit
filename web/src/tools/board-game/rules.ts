/** 四種棋的盤面、讀寫、記譜（純計算；不檢查走法合不合規則） */
export const KINDS = ['chess', 'xiangqi', 'go', 'shogi'] as const;
export type Kind = (typeof KINDS)[number];
export const GO_SIZES = ['9', '13', '19'] as const;
export type GoSize = (typeof GO_SIZES)[number];
export interface Grid {
  w: number;
  h: number;
}
export const gridOf = (kind: Kind, go: GoSize): Grid =>
  kind === 'chess'
    ? { w: 8, h: 8 }
    : kind === 'xiangqi'
      ? { w: 9, h: 10 }
      : kind === 'shogi'
        ? { w: 9, h: 9 }
        : { w: Number(go), h: Number(go) };
/** 每一格的棋子；空的是 ''。大寫是先手（白、紅、先手），小寫是後手；圍棋是 B、W；將棋升變的前面加 + */
export type Cells = string[];
/** from -1：打入（圍棋、將棋的持駒）；as：走完之後變成哪個棋子（升變、打入） */
export interface Move {
  from: number;
  to: number;
  as?: string;
}
export const PIECES: Record<Kind, readonly string[]> = {
  chess: ['K', 'Q', 'R', 'B', 'N', 'P', 'k', 'q', 'r', 'b', 'n', 'p'],
  xiangqi: ['K', 'A', 'B', 'N', 'R', 'C', 'P', 'k', 'a', 'b', 'n', 'r', 'c', 'p'],
  go: ['B', 'W'],
  shogi: ['K', 'R', 'B', 'G', 'S', 'N', 'L', 'P', '+R', '+B', '+S', '+N', '+L', '+P'].flatMap(
    (p) => [p, p.toLowerCase()],
  ),
};
export const NAMES: Record<Kind, Record<string, string>> = {
  chess: { K: '王', Q: '后', R: '車', B: '象', N: '馬', P: '兵' },
  xiangqi: {
    K: '帥',
    A: '仕',
    B: '相',
    N: '傌',
    R: '俥',
    C: '炮',
    P: '兵',
    k: '將',
    a: '士',
    b: '象',
    n: '馬',
    r: '車',
    c: '包',
    p: '卒',
  },
  go: { B: '黑', W: '白' },
  shogi: {
    K: '玉',
    R: '飛',
    B: '角',
    G: '金',
    S: '銀',
    N: '桂',
    L: '香',
    P: '歩',
    '+R': '龍',
    '+B': '馬',
    '+S': '全',
    '+N': '圭',
    '+L': '杏',
    '+P': 'と',
  },
};
/** 先手、後手叫什麼 */
export const SIDES: Record<Kind, readonly [string, string]> = {
  chess: ['白', '黑'],
  xiangqi: ['紅', '黑'],
  go: ['黑', '白'],
  shogi: ['先手', '後手'],
};
export const sideOf = (kind: Kind, p: string): 0 | 1 =>
  kind === 'go' ? (p === 'W' ? 1 : 0) : p === p.toUpperCase() ? 0 : 1;
export const pieceName = (kind: Kind, p: string): string =>
  NAMES[kind][p] ?? NAMES[kind][p.toUpperCase()] ?? p;
export const fullName = (kind: Kind, p: string): string =>
  kind === 'go'
    ? `${pieceName(kind, p)}子`
    : `${SIDES[kind][sideOf(kind, p)]}${pieceName(kind, p)}`;

/** FEN（西洋棋、象棋）或 SFEN（將棋）的盤面部分；讀不懂回傳 null */
export function parseFen(kind: Kind, text: string, g: Grid): Cells | null {
  const rows = (text.trim().split(/\s+/)[0] ?? '').split('/');
  if (kind === 'go' || rows.length !== g.h) return null;
  const known = new Set(PIECES[kind]);
  const out: Cells = [];
  for (const row of rows) {
    const line: string[] = [];
    for (const m of row.matchAll(/\d+|\+?[A-Za-z]|./g)) {
      const t = m[0];
      if (/^\d+$/.test(t)) line.push(...Array<string>(Math.min(20, Number(t))).fill(''));
      else {
        /* 象棋常見的別名：E（象）、H（馬） */
        const p =
          kind === 'xiangqi'
            ? t.replace('E', 'B').replace('e', 'b').replace('H', 'N').replace('h', 'n')
            : t;
        if (!known.has(p)) return null;
        line.push(p);
      }
    }
    if (line.length !== g.w) return null;
    out.push(...line);
  }
  return out;
}
export function toFen(cells: Cells, g: Grid): string {
  return Array.from({ length: g.h }, (_, y) => {
    let s = '';
    let gap = 0;
    for (const p of cells.slice(y * g.w, (y + 1) * g.w)) {
      if (!p) {
        gap++;
        continue;
      }
      s += (gap || '') + p;
      gap = 0;
    }
    return s + (gap || '');
  }).join('/');
}
/**
 * 走一步之後的盤面；圍棋會提掉沒有氣的子。自給自足：會用 `toString()` 放進玩家的 HTML。
 */
export function applyMove(
  cells: string[],
  m: { from: number; to: number; as?: string },
  w: number,
  go: boolean,
): string[] {
  const out = [...cells];
  const p = m.as || (m.from >= 0 ? out[m.from]! : '');
  if (m.from >= 0) out[m.from] = '';
  out[m.to] = p;
  if (!go) return out;
  const near = (i: number) =>
    [i % w ? i - 1 : -1, i % w < w - 1 ? i + 1 : -1, i - w, i + w].filter(
      (j) => j >= 0 && j < out.length,
    );
  const group = (start: number) => {
    const list = [start];
    const seen = new Set(list);
    let free = false;
    for (let k = 0; k < list.length; k++)
      for (const j of near(list[k]!)) {
        if (!out[j]) free = true;
        else if (out[j] === out[start] && !seen.has(j)) {
          seen.add(j);
          list.push(j);
        }
      }
    return free ? [] : list;
  };
  for (const j of near(m.to)) if (out[j] && out[j] !== p) for (const i of group(j)) out[i] = '';
  for (const i of group(m.to)) out[i] = '';
  return out;
}
export const afterMoves = (cells: Cells, moves: readonly Move[], kind: Kind, g: Grid): Cells =>
  moves.reduce<Cells>((c, m) => applyMove(c, m, g.w, kind === 'go'), cells);

const HAN = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];
/** 直的、橫的座標（圍棋跳過 I） */
export function axis(
  kind: Kind,
  g: Grid,
): { top: string[]; bottom: string[]; left: string[]; right: string[] } {
  const n = (k: number, f: (i: number) => string) => Array.from({ length: k }, (_, i) => f(i));
  if (kind === 'chess') {
    const f = n(8, (i) => 'abcdefgh'[i]!);
    const r = n(8, (i) => String(8 - i));
    return { top: f, bottom: f, left: r, right: r };
  }
  if (kind === 'xiangqi')
    return {
      top: n(9, (i) => String(i + 1)),
      bottom: n(9, (i) => HAN[8 - i]!),
      left: [],
      right: [],
    };
  if (kind === 'shogi')
    return { top: n(9, (i) => String(9 - i)), bottom: [], left: [], right: n(9, (i) => HAN[i]!) };
  const f = n(g.w, (i) => 'ABCDEFGHJKLMNOPQRST'[i]!);
  const r = n(g.h, (i) => String(g.h - i));
  return { top: f, bottom: f, left: r, right: r };
}
/** 一步的記法：西洋棋 后 e2→e8、象棋 俥九進二、將棋 5二金打、圍棋 黑 B9 */
export function moveText(kind: Kind, before: Cells, m: Move, g: Grid): string {
  const at = (i: number) => [i % g.w, Math.floor(i / g.w)] as const;
  const [x, y] = at(m.to);
  const a = axis(kind, g);
  const p = m.from >= 0 ? (before[m.from] ?? '') : (m.as ?? '');
  if (kind === 'go') return `${pieceName(kind, p)} ${a.bottom[x]}${a.left[y]}`;
  if (kind === 'shogi') {
    const up = m.as && m.from >= 0 && m.as !== p;
    return `${sideOf(kind, p) ? '△' : '▲'}${a.top[x]}${a.right[y]}${pieceName(kind, p)}${m.from < 0 ? '打' : up ? '成' : ''}`;
  }
  const [fx, fy] = at(Math.max(0, m.from));
  if (kind === 'chess') {
    const up = m.as && m.as !== p ? `＝${pieceName(kind, m.as)}` : '';
    return `${fullName(kind, p)} ${a.bottom[fx]}${a.left[fy]}→${a.bottom[x]}${a.left[y]}${up}`;
  }
  const red = sideOf(kind, p) === 0;
  const col = (v: number) => (red ? HAN[8 - v]! : String(v + 1));
  const steps = Math.abs(y - fy);
  if (!steps) return `${pieceName(kind, p)}${col(fx)}平${col(x)}`;
  const way = y < fy === red ? '進' : '退';
  const far = 'ABN'.includes(p.toUpperCase()) ? col(x) : red ? HAN[steps - 1]! : String(steps);
  return `${pieceName(kind, p)}${col(fx)}${way}${far}`;
}
/** 走到底線的西洋棋兵升變成后 */
export const promoted = (kind: Kind, p: string, to: number, g: Grid): string | undefined => {
  const y = Math.floor(to / g.w);
  if (kind !== 'chess') return undefined;
  return p === 'P' && y === 0 ? 'Q' : p === 'p' && y === g.h - 1 ? 'q' : undefined;
};

export interface Setup {
  fen?: string;
  stones?: { B: [number, number][]; W: [number, number][] };
  moves: Move[];
  note: string;
}
/** 開局 */
export const START: Record<Exclude<Kind, 'go'>, string> = {
  chess: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR',
  xiangqi: 'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR',
  shogi: 'lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL',
};
/** 附的殘局（自己擺的） */
export const PUZZLE: Record<Kind, Setup> = {
  chess: {
    fen: '3r2k1/5ppp/8/8/8/8/4QPPP/4R1K1',
    moves: [
      { from: 52, to: 4 },
      { from: 3, to: 4 },
      { from: 60, to: 4 },
    ],
    note: '白先，兩步將死。',
  },
  xiangqi: {
    fen: '9/4k4/9/R8/8R/9/9/9/9/3K5',
    moves: [
      { from: 27, to: 9 },
      { from: 13, to: 4 },
      { from: 44, to: 8 },
    ],
    note: '紅先，兩步將死。',
  },
  go: {
    stones: {
      B: [
        [0, 2],
        [1, 2],
        [2, 2],
        [3, 2],
        [4, 1],
        [4, 0],
      ],
      W: [
        [0, 1],
        [1, 1],
        [2, 1],
        [3, 1],
        [3, 0],
      ],
    },
    moves: [{ from: -1, to: 1, as: 'B' }],
    note: '黑先，一手取走整塊白棋的命。',
  },
  shogi: {
    fen: '4k4/9/4P4/9/9/9/9/9/9',
    moves: [{ from: -1, to: 13, as: 'G' }],
    note: '先手持有金，一手詰。',
  },
};
export function setupOf(
  kind: Kind,
  go: GoSize,
  what: 'start' | 'puzzle' | 'empty',
): { cells: Cells; moves: Move[]; note: string } {
  const g = gridOf(kind, go);
  const empty = Array<string>(g.w * g.h).fill('');
  if (what === 'puzzle') {
    const p = PUZZLE[kind];
    if (p.fen) return { cells: parseFen(kind, p.fen, g)!, moves: p.moves, note: p.note };
    for (const c of ['B', 'W'] as const) for (const [x, y] of p.stones![c]) empty[y * g.w + x] = c;
    return { cells: empty, moves: p.moves, note: p.note };
  }
  if (what === 'start' && kind !== 'go')
    return { cells: parseFen(kind, START[kind], g)!, moves: [], note: '' };
  return { cells: empty, moves: [], note: '' };
}
