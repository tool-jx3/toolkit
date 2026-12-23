import type { Picture, Shape } from '@/core/vector';
import { PICTURE_SERIF } from '@/core/vector';
import { circle, line, linear, mix, path, polygon, radial, rect, text } from '@/core/vector/kit';
import type { BoardDoc, Look, Mark } from './model';
import {
  afterMoves,
  axis,
  type Grid,
  gridOf,
  type Kind,
  moveText,
  pieceName,
  sideOf,
} from './rules';

export const LOOK: Record<
  Look,
  { bg: string; ink: string; board: string; dark: string; line: string; grain: boolean }
> = {
  wood: {
    bg: '#3b2a1c',
    ink: '#f4e8d2',
    board: '#dcb47a',
    dark: '#a8733f',
    line: '#4c3116',
    grain: true,
  },
  paper: {
    bg: '#f5f1e6',
    ink: '#26231d',
    board: '#fffdf6',
    dark: '#c9c3b2',
    line: '#2b2822',
    grain: false,
  },
  night: {
    bg: '#15171d',
    ink: '#e8e6df',
    board: '#4a5366',
    dark: '#2c3342',
    line: '#aab4c8',
    grain: false,
  },
};
const U = 80;
/** 棋盤的尺寸（不含座標）：線棋在交叉點上、格棋在格子裡 */
export function layout(kind: Kind, g: Grid) {
  const cross = kind === 'xiangqi' || kind === 'go';
  const cw = U;
  const ch = kind === 'shogi' ? 88 : U;
  return {
    cross,
    cw,
    ch,
    width: g.w * cw,
    height: g.h * ch,
    /** 中心點（棋盤座標） */
    at: (i: number, flip = false): [number, number] => {
      const x = i % g.w;
      const y = Math.floor(i / g.w);
      return [((flip ? g.w - 1 - x : x) + 0.5) * cw, ((flip ? g.h - 1 - y : y) + 0.5) * ch];
    },
  };
}
const CHESS: Record<string, string[]> = {
  P: ['M42 41H58L57 46C58 58 62 66 68 72H32C38 66 42 58 43 46Z', 'M50 16A13 13 0 1 1 49.9 16Z'],
  R: ['M29 18H38V26H45V18H55V26H62V18H71V37L63 44V63L69 72H31L37 63V44L29 37Z'],
  B: [
    'M50 17C63 27 67 38 62 48C60 52 57 54 57 57C58 64 62 68 68 72H32C38 68 42 64 43 57C43 54 40 52 38 48C33 38 37 27 50 17Z',
    'M50 8A5 5 0 1 1 49.9 8Z',
  ],
  N: [
    'M33 72C33 60 44 55 46 46C40 50 34 53 28 52C23 51 20 47 23 43C28 37 32 32 36 26L34 13L44 19C61 19 73 31 73 52C73 60 71 66 70 72Z',
  ],
  Q: [
    'M24 27L37 47L39 21L50 44L61 21L63 47L76 27L68 58C67 63 67 68 69 72H31C33 68 33 63 32 58Z',
    'M24 18A5 5 0 1 1 23.9 18Z',
    'M39 11A5 5 0 1 1 38.9 11Z',
    'M61 11A5 5 0 1 1 60.9 11Z',
    'M76 18A5 5 0 1 1 75.9 18Z',
  ],
  K: [
    'M50 47C46 32 28 30 25 42C24 53 33 58 33 72H67C67 58 76 53 75 42C72 30 54 32 50 47Z',
    'M46.5 7H53.5V14H60V21H53.5V33H46.5V21H40V14H46.5Z',
  ],
};
const DETAIL: Record<string, string> = {
  P: '',
  R: 'M38 44H62M38 63H62',
  B: 'M50 26V40M44 33H56M42 57H58',
  N: 'M41 30L44 31M58 26C64 34 66 44 65 56',
  Q: 'M33 58Q50 53 67 58',
  K: 'M33 62Q50 56 67 62M50 47V56',
};
/** 一枚棋子，中心在 (0, 0)，大小照一格（80） */
export function pieceShapes(kind: Kind, p: string, flip = false): Shape[] {
  const second = sideOf(kind, p) === 1;
  if (kind === 'chess') {
    const id = p.toUpperCase();
    const fill = second ? '#2b2825' : '#fbf6ea';
    const edge = second ? '#0d0c0b' : '#33291c';
    const inner = second ? '#d9d2c2' : '#33291c';
    const pen = { stroke: edge, width: 3, join: 'round' } as const;
    const s = 0.8;
    return [
      {
        type: 'group',
        x: 0,
        y: 1,
        scale: s,
        items: [
          {
            type: 'group',
            x: -50,
            y: -50,
            items: [
              path('M23 90V84C23 78 28 74 33 72H67C72 74 77 78 77 84V90Z', { fill, ...pen }),
              ...CHESS[id]!.map((d) => path(d, { fill, ...pen })),
              ...(DETAIL[id]
                ? [path(DETAIL[id]!, { stroke: inner, width: 2.6, cap: 'round' })]
                : []),
              path('M27 82H73', { stroke: inner, width: 2.4, cap: 'round' }),
            ],
          },
        ],
      },
    ];
  }
  if (kind === 'go')
    return [
      circle(1.5, 3, 37, { fill: '#000000', opacity: 0.25 }),
      circle(0, 0, 37, {
        fill: second
          ? radial(-11, -13, 52, [0, '#ffffff'], [0.55, '#f2f0ea'], [1, '#bdb9ae'])
          : radial(-11, -13, 50, [0, '#6b6b70'], [0.45, '#2b2b2f'], [1, '#0d0d10']),
      }),
    ];
  if (kind === 'xiangqi') {
    const ink = second ? '#1d1a16' : '#b3261c';
    return [
      circle(1.5, 3.5, 36, { fill: '#000000', opacity: 0.3 }),
      circle(0, 0, 36, {
        fill: radial(-9, -11, 48, [0, '#fbe9c4'], [1, '#dcb479']),
        stroke: '#6d4a22',
        width: 1.6,
      }),
      circle(0, 0, 29.5, { stroke: ink, width: 2.4 }),
      text(pieceName(kind, p), 0, 1, 38, {
        anchor: 'middle',
        weight: 700,
        fill: ink,
        family: PICTURE_SERIF,
      }),
    ];
  }
  const up = p.startsWith('+');
  const k =
    { K: 1, R: 0.97, B: 0.97, G: 0.93, S: 0.93, N: 0.88, L: 0.86, P: 0.82 }[
      p.replace('+', '').toUpperCase()
    ] ?? 0.9;
  return [
    {
      type: 'group',
      x: 0,
      y: 0,
      rotate: second !== flip ? 180 : 0,
      scale: k,
      items: [
        path(
          polygon([
            [0, -38],
            [25, -27],
            [32, 38],
            [-32, 38],
            [-25, -27],
          ]),
          {
            fill: linear(-20, -30, 20, 36, [0, '#f7dfae'], [1, '#d9ab68']),
            stroke: '#6d4a22',
            width: 1.8,
            join: 'round',
          },
        ),
        text(pieceName(kind, p), 0, 6, 42, {
          anchor: 'middle',
          weight: 700,
          fill: up ? '#b3261c' : '#1f1a13',
          family: PICTURE_SERIF,
        }),
      ],
    },
  ];
}
/** 棋盤（不含棋子） */
export function boardShapes(d: Pick<BoardDoc, 'kind' | 'go' | 'look' | 'flip'>): Shape[] {
  const g = gridOf(d.kind, d.go);
  const { cw, ch, width, height, cross } = layout(d.kind, g);
  const L = LOOK[d.look];
  const pen = { stroke: L.line, width: 2 } as const;
  const out: Shape[] = [
    rect(0, 0, width, height, {
      fill:
        d.kind === 'chess' || !L.grain
          ? L.board
          : linear(
              0,
              0,
              width,
              height,
              [0, mix(L.board, '#ffffff', 0.12)],
              [0.5, L.board],
              [1, mix(L.board, '#7a4d1e', 0.16)],
            ),
    }),
  ];
  if (L.grain && d.kind !== 'chess')
    for (let i = 0; i < 26; i++) {
      const y = ((i + 0.5) * height) / 26;
      const wob = ((i * 37) % 17) - 8;
      out.push(
        path(
          `M0 ${y}C${width * 0.3} ${y + wob} ${width * 0.6} ${y - wob} ${width} ${y + wob / 2}`,
          { stroke: L.dark, width: 1 + (i % 3), opacity: 0.16 },
        ),
      );
    }
  if (d.kind === 'chess') {
    for (let i = 0; i < 64; i++)
      if ((i + Math.floor(i / 8)) % 2)
        out.push(rect((i % 8) * cw, Math.floor(i / 8) * ch, cw, ch, { fill: L.dark }));
  } else if (cross) {
    const [x0, y0, x1, y1] = [cw / 2, ch / 2, width - cw / 2, height - ch / 2];
    for (let y = 0; y < g.h; y++) out.push(line(x0, y0 + y * ch, x1, y0 + y * ch, pen));
    for (let x = 0; x < g.w; x++) {
      const px = x0 + x * cw;
      if (d.kind === 'xiangqi' && x > 0 && x < g.w - 1)
        out.push(line(px, y0, px, y0 + 4 * ch, pen), line(px, y0 + 5 * ch, px, y1, pen));
      else out.push(line(px, y0, px, y1, pen));
    }
    if (d.kind === 'xiangqi') {
      const at = (x: number, y: number) => [x0 + x * cw, y0 + y * ch] as const;
      for (const y of [0, 7])
        out.push(line(...at(3, y), ...at(5, y + 2), pen), line(...at(5, y), ...at(3, y + 2), pen));
      const river = { anchor: 'middle', fill: L.line, family: PICTURE_SERIF, weight: 700 } as const;
      const names = d.flip ? ['漢界', '楚河'] : ['楚河', '漢界'];
      out.push(
        text(names[0]!, x0 + 2 * cw, y0 + 4.5 * ch, 42, river),
        text(names[1]!, x0 + 6 * cw, y0 + 4.5 * ch, 42, river),
      );
      for (const [x, y] of [
        [1, 2],
        [7, 2],
        [1, 7],
        [7, 7],
        ...[0, 2, 4, 6, 8].flatMap((v) => [
          [v, 3],
          [v, 6],
        ]),
      ] as [number, number][])
        for (const sx of [-1, 1])
          for (const sy of [-1, 1]) {
            if ((x === 0 && sx < 0) || (x === 8 && sx > 0)) continue;
            const [px, py] = at(x, y);
            out.push(path(`M${px + sx * 6} ${py + sy * 18}V${py + sy * 6}H${px + sx * 18}`, pen));
          }
    } else {
      const s = g.w === 19 ? [3, 9, 15] : g.w === 13 ? [3, 6, 9] : [2, 4, 6];
      for (const x of s)
        for (const y of s)
          if (g.w === 19 || (x === s[1]) === (y === s[1]))
            out.push(circle(x0 + x * cw, y0 + y * ch, 6, { fill: L.line }));
    }
  } else {
    for (let i = 1; i < g.w; i++) out.push(line(i * cw, 0, i * cw, height, pen));
    for (let i = 1; i < g.h; i++) out.push(line(0, i * ch, width, i * ch, pen));
    for (const x of [3, 6])
      for (const y of [3, 6]) out.push(circle(x * cw, y * ch, 5, { fill: L.line }));
  }
  out.push(rect(0, 0, width, height, { stroke: L.line, width: 4 }));
  return out;
}
const markShapes = (kind: Mark, x: number, y: number, cw: number, ch: number): Shape[] =>
  kind === 'spot'
    ? [rect(x - cw / 2 + 2, y - ch / 2 + 2, cw - 4, ch - 4, { fill: '#ffd23d', opacity: 0.5 })]
    : kind === 'ring'
      ? [circle(x, y, 35, { stroke: '#e0382b', width: 6 })]
      : [
          path(`M${x - 24} ${y - 24}L${x + 24} ${y + 24}M${x + 24} ${y - 24}L${x - 24} ${y + 24}`, {
            stroke: '#e0382b',
            width: 7,
            cap: 'round',
          }),
        ];
/** 一步的箭頭 */
function arrow(
  a: readonly [number, number],
  b: readonly [number, number],
  n: number,
  color: string,
): Shape[] {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const [ux, uy] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  const tip = [b[0] - ux * 14, b[1] - uy * 14] as const;
  const neck = [tip[0] - ux * 26, tip[1] - uy * 26] as const;
  const [cx, cy] = [a[0] + ux * 26, a[1] + uy * 26];
  const [nx, ny] = [a[0] - 25, a[1] - 25];
  return [
    line(cx, cy, neck[0], neck[1], { stroke: color, width: 9, opacity: 0.85, cap: 'round' }),
    path(
      polygon([
        tip,
        [neck[0] - uy * 17, neck[1] + ux * 17],
        [neck[0] + uy * 17, neck[1] - ux * 17],
      ]),
      { fill: color, opacity: 0.95 },
    ),
    circle(nx, ny, 15, { fill: color }),
    text(String(n), nx, ny + 1, 19, { anchor: 'middle', weight: 700, fill: '#ffffff' }),
  ];
}
/** 盤面在圖裡的位置（給點格子用） */
export const boardAt = (d: BoardDoc): { x: number; y: number } => {
  const pad = d.coords ? 70 : 44;
  return { x: pad, y: (d.title.trim() ? 100 : 30) + (d.coords ? 34 : 10) };
};
export function boardPicture(
  d: BoardDoc,
  mode: 'plain' | 'answer' | 'recording' = 'plain',
): Picture {
  const g = gridOf(d.kind, d.go);
  const { width: w, height: h, cw, ch, at } = layout(d.kind, g);
  const L = LOOK[d.look];
  const { x, y } = boardAt(d);
  const note = d.note.trim();
  const answer = mode === 'answer';
  const cells = mode === 'recording' ? afterMoves(d.cells, d.moves, d.kind, g) : d.cells;
  const a = axis(d.kind, g);
  const tag = { anchor: 'middle', fill: L.ink, weight: 700 } as const;
  const turn = <T>(l: T[]) => (d.flip ? [...l].reverse() : l);
  const lines: string[] = [];
  if (answer) {
    let now = d.cells;
    for (const m of d.moves) {
      lines.push(moveText(d.kind, now, m, g));
      now = afterMoves(now, [m], d.kind, g);
    }
  }
  const side = answer && lines.length ? 330 : 0;
  const items: Shape[] = [
    ...(d.title.trim()
      ? [text(d.title.trim(), x + w / 2, 58, 40, { ...tag, family: PICTURE_SERIF })]
      : []),
    ...(L.grain
      ? [rect(x - 16, y - 16, w + 32, h + 32, { fill: mix(L.dark, '#2a1708', 0.35), radius: 6 })]
      : []),
    { type: 'group', x, y, items: boardShapes(d) },
  ];
  if (d.coords) {
    const [t, b] = d.flip ? [a.bottom, a.top] : [a.top, a.bottom];
    const [l, r] = d.flip ? [a.right, a.left] : [a.left, a.right];
    const row = (list: string[], at: (i: number) => [number, number]) => {
      for (const [i, v] of turn(list).entries()) items.push(text(v, ...at(i), 21, tag));
    };
    row(t, (i) => [x + (i + 0.5) * cw, y - 30]);
    row(b, (i) => [x + (i + 0.5) * cw, y + h + 32]);
    row(l, (i) => [x - 36, y + (i + 0.5) * ch]);
    row(r, (i) => [x + w + 36, y + (i + 0.5) * ch]);
  }
  const put = (i: number): [number, number] => {
    const [px, py] = at(i, d.flip);
    return [x + px, y + py];
  };
  for (const m of d.marks)
    if (m.kind === 'spot') items.push(...markShapes(m.kind, ...put(m.at), cw, ch));
  if (mode === 'recording' && d.moves.length) {
    const m = d.moves.at(-1)!;
    for (const i of [m.from, m.to])
      if (i >= 0) items.push(...markShapes('spot', ...put(i), cw, ch));
  }
  cells.forEach((p, i) => {
    if (!p) return;
    const [px, py] = put(i);
    items.push({ type: 'group', x: px, y: py, items: pieceShapes(d.kind, p, d.flip) });
  });
  for (const m of d.marks)
    if (m.kind !== 'spot') items.push(...markShapes(m.kind, ...put(m.at), cw, ch));
  if (answer)
    d.moves.forEach((m, i) => {
      const color = i % 2 ? '#2f6fd0' : '#d0342c';
      const b = put(m.to);
      if (m.from >= 0) items.push(...arrow(put(m.from), b, i + 1, color));
      else
        items.push(
          {
            type: 'group',
            x: b[0],
            y: b[1],
            opacity: 0.75,
            items: pieceShapes(d.kind, m.as ?? '', d.flip),
          },
          circle(b[0], b[1], 38, { stroke: color, width: 5 }),
          circle(b[0] + 26, b[1] - 26, 15, { fill: color }),
          text(String(i + 1), b[0] + 26, b[1] - 25, 19, {
            anchor: 'middle',
            weight: 700,
            fill: '#ffffff',
          }),
        );
    });
  const bottom = y + h + (d.coords ? 62 : 36);
  if (note)
    items.push(
      text(note, x + w / 2, bottom + 14, 26, {
        anchor: 'middle',
        fill: L.ink,
        family: PICTURE_SERIF,
      }),
    );
  if (side) {
    const lx = x * 2 + w + 6;
    items.push(text('解答', lx, y + 14, 30, { fill: L.ink, weight: 700 }));
    const step = Math.min(42, (h - 60) / lines.length);
    for (const [i, v] of lines.entries())
      items.push(text(`${i + 1}. ${v}`, lx, y + 62 + i * step, 25, { fill: L.ink }));
  }
  return { width: x * 2 + w + side, height: bottom + (note ? 48 : 0), background: L.bg, items };
}
